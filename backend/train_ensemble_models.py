import os
import json
import time
import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score, cohen_kappa_score

from preprocessing import preprocess_fundus_rgb

SEED = 42
tf.random.set_seed(SEED)
np.random.seed(SEED)

CURR_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(CURR_DIR)
DATASET_DIR = os.path.join(ROOT_DIR, "dataset")
MODELS_DIR = os.path.join(CURR_DIR, "models")
os.makedirs(MODELS_DIR, exist_ok=True)

CLASSES = ["No_DR", "Mild_DR", "Severe_DR"]
IMG_SIZE = (224, 224)
BATCH_SIZE = 32


class LiveLogCallback(tf.keras.callbacks.Callback):
    def on_epoch_begin(self, epoch, logs=None):
        self.t0 = time.time()
        print(f"  -> Starting Epoch {epoch + 1}...", flush=True)

    def on_epoch_end(self, epoch, logs=None):
        dt = time.time() - self.t0
        logs = logs or {}
        print(
            f"  <- Epoch {epoch + 1} done in {dt:.1f}s | "
            f"acc={logs.get('accuracy', 0):.4f}, loss={logs.get('loss', 0):.4f}, "
            f"val_acc={logs.get('val_accuracy', 0):.4f}, val_loss={logs.get('val_loss', 0):.4f}",
            flush=True,
        )


class FundusSequence(tf.keras.utils.Sequence):
    """Memory-efficient batch generator with lightweight NumPy augmentation."""

    def __init__(self, X_uint8, y, batch_size=32, augment=True, seed=SEED):
        super().__init__()
        self.X = X_uint8
        self.y = y
        self.batch_size = batch_size
        self.augment = augment
        self.rng = np.random.default_rng(seed)
        self.indices = np.arange(len(X_uint8))
        if self.augment:
            self.rng.shuffle(self.indices)

    def __len__(self):
        return int(np.ceil(len(self.X) / self.batch_size))

    def on_epoch_end(self):
        if self.augment:
            self.rng.shuffle(self.indices)

    def __getitem__(self, idx):
        batch_idx = self.indices[idx * self.batch_size : (idx + 1) * self.batch_size]
        bx = self.X[batch_idx].astype(np.float32)
        by = self.y[batch_idx]
        if self.augment:
            if self.rng.random() < 0.5:
                bx = np.flip(bx, axis=2)
            if self.rng.random() < 0.5:
                bx = np.flip(bx, axis=1)
            scale = float(self.rng.uniform(0.92, 1.08))
            shift = float(self.rng.uniform(-10.0, 10.0))
            bx = np.clip(bx * scale + shift, 0.0, 255.0)
        return bx, by


def load_dataset():
    X, y = [], []
    for idx, cls in enumerate(CLASSES):
        folder = os.path.join(DATASET_DIR, cls)
        if not os.path.exists(folder):
            raise FileNotFoundError(f"Missing dataset class folder: {folder}")
        files = sorted([f for f in os.listdir(folder) if f.lower().endswith((".png", ".jpg", ".jpeg"))])
        for f in files:
            rgb = preprocess_fundus_rgb(os.path.join(folder, f), target_size=IMG_SIZE)
            if rgb is not None:
                X.append(np.clip(rgb, 0, 255).astype(np.uint8))
                y.append(idx)
    return np.array(X, dtype=np.uint8), np.array(y, dtype=np.int32)


def build_classifier(backbone_name):
    inputs = tf.keras.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3), name="rgb_input")

    if backbone_name == "efficientnet":
        base = tf.keras.applications.EfficientNetB0(
            include_top=False, weights="imagenet", input_tensor=inputs
        )
        conv_target_layer = "top_conv"
    elif backbone_name == "densenet":
        x = tf.keras.layers.Rescaling(1.0 / 255.0, name="densenet_rescale")(inputs)
        x = tf.keras.layers.Normalization(
            mean=[0.485, 0.456, 0.406],
            variance=[0.229 ** 2, 0.224 ** 2, 0.225 ** 2],
            name="densenet_norm",
        )(x)
        base = tf.keras.applications.DenseNet121(
            include_top=False, weights="imagenet", input_tensor=x
        )
        conv_target_layer = "conv5_block16_concat"
    else:
        raise ValueError(f"Unknown backbone: {backbone_name}")

    for layer in base.layers:
        layer.trainable = False

    pool = tf.keras.layers.GlobalAveragePooling2D(name="gap")(base.output)
    drop1 = tf.keras.layers.Dropout(0.35, name="head_drop1")(pool)
    dense = tf.keras.layers.Dense(128, activation="relu", name="head_dense")(drop1)
    drop2 = tf.keras.layers.Dropout(0.25, name="head_drop2")(dense)
    outputs = tf.keras.layers.Dense(len(CLASSES), activation="softmax", name="predictions")(drop2)

    model = tf.keras.Model(inputs=inputs, outputs=outputs, name=f"dr_{backbone_name}_rgb")
    return model, base, conv_target_layer


def train_one_model(backbone_name, X_train, y_train, X_val, y_val, class_weight_dict):
    print(f"\n================ TRAINING {backbone_name.upper()} ================", flush=True)
    model, base, conv_target_layer = build_classifier(backbone_name)
    train_seq = FundusSequence(X_train, y_train, batch_size=BATCH_SIZE, augment=True)
    val_seq = FundusSequence(X_val, y_val, batch_size=BATCH_SIZE, augment=False)

    # Phase 1: Train classification head (base frozen)
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    cb1 = [
        LiveLogCallback(),
        tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2, min_lr=1e-5),
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=3, restore_best_weights=True),
    ]
    model.fit(
        train_seq,
        validation_data=val_seq,
        epochs=10,
        class_weight=class_weight_dict,
        callbacks=cb1,
        verbose=0,
    )

    # Phase 2: Light fine-tuning of top 10 non-BN layers
    for layer in base.layers[-10:]:
        if not isinstance(layer, tf.keras.layers.BatchNormalization):
            layer.trainable = True

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    cb2 = [
        LiveLogCallback(),
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=2, restore_best_weights=True),
    ]
    model.fit(
        train_seq,
        validation_data=val_seq,
        epochs=4,
        class_weight=class_weight_dict,
        callbacks=cb2,
        verbose=0,
    )
    return model, conv_target_layer


def evaluate_probs(probs, y_true, label):
    y_pred = np.argmax(probs, axis=1)
    acc = float(np.mean(y_pred == y_true))
    kappa = float(cohen_kappa_score(y_true, y_pred, weights="quadratic"))
    try:
        auc = float(roc_auc_score(y_true, probs, multi_class="ovr"))
    except Exception:
        auc = 0.0
    cm = confusion_matrix(y_true, y_pred).tolist()
    report = classification_report(y_true, y_pred, target_names=CLASSES, output_dict=True, zero_division=0)
    print(f"\n--- {label} (Unseen Test Set n={len(y_true)}) ---", flush=True)
    print(f"Accuracy: {acc*100:.2f}% | Quadratic Kappa: {kappa:.4f} | Macro AUC: {auc:.4f}", flush=True)
    print("Confusion Matrix:", cm, flush=True)
    return {
        "accuracy": round(acc, 4),
        "quadratic_kappa": round(kappa, 4),
        "macro_auc": round(auc, 4),
        "confusion_matrix": cm,
        "per_class": {
            c: {
                "precision": round(report[c]["precision"], 4),
                "recall": round(report[c]["recall"], 4),
                "f1": round(report[c]["f1-score"], 4),
                "support": int(report[c]["support"]),
            }
            for c in CLASSES
        },
    }


def main():
    print("Loading & preprocessing RGB dataset...", flush=True)
    X, y = load_dataset()
    print(f"Loaded {len(X)} RGB images: shape={X.shape}, dtype={X.dtype}", flush=True)

    X_train, X_temp, y_train, y_temp = train_test_split(
        X, y, test_size=0.30, stratify=y, random_state=SEED
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, stratify=y_temp, random_state=SEED
    )
    print(f"Split -> Train: {len(X_train)}, Val: {len(X_val)}, Unseen Test: {len(X_test)}", flush=True)

    weights = compute_class_weight(class_weight="balanced", classes=np.unique(y_train), y=y_train)
    class_weight_dict = {i: float(w) for i, w in enumerate(weights)}
    print("Class weights:", class_weight_dict, flush=True)

    eff_model, eff_conv = train_one_model("efficientnet", X_train, y_train, X_val, y_val, class_weight_dict)
    eff_path = os.path.join(MODELS_DIR, "dr_efficientnet_rgb.keras")
    eff_model.save(eff_path, include_optimizer=False)
    print("Saved:", eff_path, flush=True)

    dense_model, dense_conv = train_one_model("densenet", X_train, y_train, X_val, y_val, class_weight_dict)
    dense_path = os.path.join(MODELS_DIR, "dr_densenet_rgb.keras")
    dense_model.save(dense_path, include_optimizer=False)
    print("Saved:", dense_path, flush=True)

    # Evaluate individually + ensemble on unseen test set
    test_seq = FundusSequence(X_test, y_test, batch_size=BATCH_SIZE, augment=False)
    p_eff = eff_model.predict(test_seq, verbose=0)
    p_dense = dense_model.predict(test_seq, verbose=0)
    p_ens = 0.5 * p_eff + 0.5 * p_dense

    metrics = {
        "test_samples": int(len(X_test)),
        "classes": CLASSES,
        "gradcam_layers": {
            "efficientnet": eff_conv,
            "densenet": dense_conv,
        },
        "efficientnet_b0_rgb": evaluate_probs(p_eff, y_test, "EfficientNetB0 RGB"),
        "densenet121_rgb": evaluate_probs(p_dense, y_test, "DenseNet121 RGB"),
        "ensemble_rgb": evaluate_probs(p_ens, y_test, "Ensemble (EfficientNetB0 + DenseNet121)"),
    }

    metrics_path = os.path.join(MODELS_DIR, "model_metrics.json")
    with open(metrics_path, "w") as f:
        json.dump(metrics, f, indent=2)
    print("\nSaved test metrics to:", metrics_path, flush=True)


if __name__ == "__main__":
    main()
