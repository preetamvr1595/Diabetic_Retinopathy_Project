import os
import json
import base64
import threading
from collections import OrderedDict
import cv2
import numpy as np

from src.core.runtime import configure_tf_env, configure_tf_runtime, is_low_ram_environment

configure_tf_env()

import tensorflow as tf

configure_tf_runtime(tf)

from src.core.config import MODELS_DIR
from src.ml.preprocessing import preprocess_fundus_rgb

CLASSES = ["No_DR", "Mild_DR", "Severe_DR"]

_models_lock = threading.Lock()
_loaded_models = None
_gradcam_models = {}
_benchmark_metrics = None
_result_cache = OrderedDict()
_MAX_CACHE_ENTRIES = 8


def _load_benchmark_metrics():
    global _benchmark_metrics
    if _benchmark_metrics is not None:
        return _benchmark_metrics
    metrics_path = os.path.join(MODELS_DIR, "model_metrics.json")
    if os.path.exists(metrics_path):
        try:
            with open(metrics_path, "r") as f:
                _benchmark_metrics = json.load(f)
        except Exception as e:
            print(f"Warning: Could not read model_metrics.json: {e}")
            _benchmark_metrics = {}
    else:
        _benchmark_metrics = {}
    return _benchmark_metrics


def get_models(force_reload=False):
    """Load all available DR classification models into memory safely."""
    global _loaded_models, _gradcam_models
    with _models_lock:
        if _loaded_models is not None and not force_reload:
            return _loaded_models

        models = {}
        _gradcam_models = {}

        low_ram = is_low_ram_environment()
        if low_ram:
            print("Low-RAM mode active. Loading lightweight EfficientNetB0-RGB classifier only.")

        # 1. Primary RGB Transfer-Learning Model: EfficientNetB0
        eff_path = os.path.join(MODELS_DIR, "dr_efficientnet_rgb.keras")
        if os.path.exists(eff_path):
            try:
                models["EfficientNetB0-RGB"] = {
                    "model": tf.keras.models.load_model(eff_path, compile=False),
                    "type": "rgb",
                    "weight": 0.45,
                    "gradcam_layer": "top_conv",
                }
                print("Loaded EfficientNetB0-RGB classifier.")
            except Exception as e:
                print(f"Error loading EfficientNetB0-RGB: {e}")

        # 2. Secondary RGB Transfer-Learning Model: DenseNet121
        if not low_ram:
            dense_path = os.path.join(MODELS_DIR, "dr_densenet_rgb.keras")
            if os.path.exists(dense_path):
                try:
                    models["DenseNet121-RGB"] = {
                        "model": tf.keras.models.load_model(dense_path, compile=False),
                        "type": "rgb",
                        "weight": 0.45,
                        "gradcam_layer": "conv5_block16_concat",
                    }
                    print("Loaded DenseNet121-RGB classifier.")
                except Exception as e:
                    print(f"Error loading DenseNet121-RGB: {e}")

        # 3. Legacy Grayscale CNN Model: dr_classifier.h5
        if (
            not low_ram
            and os.environ.get("DISABLE_LEGACY_CNN", "false").lower() != "true"
        ):
            legacy_path = os.path.join(MODELS_DIR, "dr_classifier.h5")
            if os.path.exists(legacy_path):
                try:
                    models["Legacy-CNN-Gray"] = {
                        "model": tf.keras.models.load_model(legacy_path, compile=False),
                        "type": "gray",
                        "weight": 0.10 if models else 1.0,
                        "gradcam_layer": None,
                    }
                    print("Loaded Legacy-CNN-Gray classifier.")
                except Exception as e:
                    print(f"Error loading Legacy-CNN-Gray: {e}")

        total_w = sum(info["weight"] for info in models.values())
        if total_w > 0:
            for info in models.values():
                info["weight"] = round(info["weight"] / total_w, 4)

        _loaded_models = models
        return _loaded_models


def get_model():
    """Backward-compatible helper returning the primary classifier model."""
    models = get_models()
    for key in ("EfficientNetB0-RGB", "DenseNet121-RGB", "Legacy-CNN-Gray"):
        if key in models:
            return models[key]["model"]
    return None


def get_models_status():
    """Return status metadata for all classification models on disk/loaded."""
    models = get_models()
    metrics = _load_benchmark_metrics()
    status_list = []
    for name, info in models.items():
        m = info["model"]
        status_list.append({
            "name": name,
            "loaded": True,
            "input_type": info["type"],
            "ensemble_weight": info["weight"],
            "params": int(m.count_params()),
        })
    return {
        "models": status_list,
        "benchmark_metrics": metrics,
    }


def _generate_gradcam_base64(model_name, model_obj, conv_layer_name, rgb_batch, class_idx):
    """Compute a Grad-CAM heatmap overlay on the preprocessed 224x224 RGB image."""
    if not conv_layer_name:
        return None
    try:
        if model_name not in _gradcam_models:
            conv_layer = model_obj.get_layer(conv_layer_name)
            pred_layer = model_obj.get_layer("predictions")
            _gradcam_models[model_name] = tf.keras.Model(
                inputs=model_obj.inputs,
                outputs=[conv_layer.output, pred_layer.output],
            )
        grad_model = _gradcam_models[model_name]

        img_tensor = tf.cast(rgb_batch, tf.float32)
        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(img_tensor, training=False)
            loss = predictions[:, class_idx]

        grads = tape.gradient(loss, conv_outputs)
        if grads is None:
            return None
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
        conv_outputs = conv_outputs[0]
        heatmap = tf.reduce_sum(tf.multiply(conv_outputs, pooled_grads), axis=-1)
        heatmap = tf.maximum(heatmap, 0)
        max_val = tf.reduce_max(heatmap)
        if max_val > 0:
            heatmap = heatmap / max_val
        heatmap_np = heatmap.numpy()

        heatmap_resized = cv2.resize(heatmap_np, (224, 224))
        heatmap_uint8 = np.uint8(255 * heatmap_resized)
        heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)

        base_bgr = cv2.cvtColor(np.clip(rgb_batch[0], 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
        superimposed = cv2.addWeighted(base_bgr, 0.60, heatmap_color, 0.40, 0)
        _, buffer = cv2.imencode(".jpg", superimposed)
        return base64.b64encode(buffer).decode("utf-8")
    except Exception as e:
        print(f"Grad-CAM generation skipped ({model_name}): {e}")
        return None


def classify_image_heuristic(img):
    """Fallback method using image statistics only when no neural models can load."""
    try:
        mean_val = np.mean(img)
        std_val = np.std(img)

        if std_val < 40:
            return "No_DR", 0.85
        elif std_val < 55:
            return "Mild_DR", 0.75
        elif std_val < 70:
            return "Moderate_DR", 0.65
        else:
            if mean_val > 150:
                return "Proliferative_DR", 0.60
            return "Severe_DR", 0.60
    except Exception:
        return "No_DR", 0.50


def _map_probs_to_clinical_stage(probs):
    """Map 3-class probabilities [No_DR, Mild_DR, Severe_DR] into 5 clinical stages."""
    idx = int(np.argmax(probs))
    conf = float(probs[idx])

    if idx == 0:
        return "No_DR", conf
    if idx == 1:
        if conf >= 0.72:
            return "Mild_DR", conf
        if float(probs[2]) > float(probs[0]):
            return "Moderate_DR", float(probs[1] + probs[2])
        return "Mild_DR", conf
    # idx == 2 (Severe spectrum)
    if conf >= 0.88:
        return "Proliferative_DR", conf
    if conf >= 0.60:
        return "Severe_DR", conf
    return "Moderate_DR", float(probs[1] + probs[2])


def classify_image_detailed(image_path, include_gradcam=True):
    """Run all loaded models on the retinal image and return ensemble + per-model breakdown."""
    try:
        cache_key = (os.path.abspath(image_path), os.stat(image_path).st_mtime_ns, bool(include_gradcam))
    except OSError:
        cache_key = None

    if cache_key and cache_key in _result_cache:
        return dict(_result_cache[cache_key])

    gray_img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    rgb_img = preprocess_fundus_rgb(image_path, target_size=(224, 224))
    if gray_img is None or rgb_img is None:
        return {
            "label": "Unknown",
            "verdict": "Unreadable Image",
            "is_diabetic_retinopathy": False,
            "dr_binary": "UNKNOWN",
            "dr_binary_summary": "Unable to evaluate unreadable image",
            "confidence": 0.0,
            "consensus": "None",
            "probabilities": {c: 0.0 for c in CLASSES},
            "models": [],
            "gradcam_base64": None,
            "benchmark_metrics": _load_benchmark_metrics(),
        }

    models = get_models()
    if not models:
        label, conf = classify_image_heuristic(gray_img)
        is_dr = bool(label != "No_DR")
        verdict = "No DR Detected" if not is_dr else label.replace("_", " ")
        return {
            "label": label,
            "verdict": verdict,
            "is_diabetic_retinopathy": is_dr,
            "dr_binary": "NO" if not is_dr else "YES",
            "dr_binary_summary": (
                "NO — No Diabetic Retinopathy Detected (Healthy Retina)"
                if not is_dr
                else f"YES — Diabetic Retinopathy Detected ({verdict})"
            ),
            "confidence": float(conf),
            "consensus": "Heuristic Fallback",
            "probabilities": {c: 0.0 for c in CLASSES},
            "models": [{
                "name": "Statistical-Heuristic-Fallback",
                "predicted_class": label,
                "confidence": round(float(conf), 4),
                "weight": 1.0,
                "probabilities": {},
            }],
            "gradcam_base64": None,
            "benchmark_metrics": _load_benchmark_metrics(),
        }

    rgb_batch = np.expand_dims(rgb_img, axis=0)
    gray_resized = cv2.resize(gray_img, (224, 224)) / 255.0
    gray_batch = np.expand_dims(gray_resized, axis=(0, -1)).astype(np.float32)

    weighted_sum = np.zeros(len(CLASSES), dtype=np.float64)
    total_weight = 0.0
    per_model_results = []
    gradcam_b64 = None

    with _models_lock:
        for name, info in models.items():
            model_obj = info["model"]
            inp = rgb_batch if info["type"] == "rgb" else gray_batch
            inp_tensor = tf.constant(inp, dtype=tf.float32)
            preds = model_obj(inp_tensor, training=False).numpy()[0].astype(np.float64)
            # Normalize defensively
            s = float(np.sum(preds))
            if s > 0:
                preds = preds / s

            w = float(info["weight"])
            weighted_sum += w * preds
            total_weight += w

            m_idx = int(np.argmax(preds))
            m_conf = float(preds[m_idx])
            per_model_results.append({
                "name": name,
                "predicted_class": CLASSES[m_idx],
                "confidence": round(m_conf, 4),
                "weight": w,
                "probabilities": {CLASSES[i]: round(float(preds[i]), 4) for i in range(len(CLASSES))},
            })

    ensemble_probs = weighted_sum / total_weight if total_weight > 0 else weighted_sum
    ens_idx = int(np.argmax(ensemble_probs))

    if include_gradcam:
        for name in ("EfficientNetB0-RGB", "DenseNet121-RGB"):
            if name in models:
                gradcam_b64 = _generate_gradcam_base64(
                    name,
                    models[name]["model"],
                    models[name]["gradcam_layer"],
                    rgb_batch,
                    ens_idx,
                )
                if gradcam_b64:
                    break

    label, final_conf = _map_probs_to_clinical_stage(ensemble_probs)
    is_dr = bool(label != "No_DR")
    verdict = "No DR Detected" if not is_dr else label.replace("_", " ")
    dr_binary = "NO" if not is_dr else "YES"
    dr_binary_summary = (
        "NO — No Diabetic Retinopathy Detected (Healthy Retina)"
        if not is_dr
        else f"YES — Diabetic Retinopathy Detected ({verdict})"
    )

    votes = [m["predicted_class"] for m in per_model_results]
    unique_votes = set(votes)
    if len(unique_votes) == 1:
        consensus = "Unanimous"
    elif votes.count(CLASSES[ens_idx]) > len(votes) / 2:
        consensus = "Majority"
    else:
        consensus = "Split"

    result_payload = {
        "label": label,
        "verdict": verdict,
        "is_diabetic_retinopathy": is_dr,
        "dr_binary": dr_binary,
        "dr_binary_summary": dr_binary_summary,
        "confidence": round(float(final_conf), 4),
        "consensus": consensus,
        "probabilities": {CLASSES[i]: round(float(ensemble_probs[i]), 4) for i in range(len(CLASSES))},
        "models": per_model_results,
        "gradcam_base64": gradcam_b64,
        "benchmark_metrics": _load_benchmark_metrics(),
    }
    if cache_key is not None:
        _result_cache[cache_key] = result_payload
        if len(_result_cache) > _MAX_CACHE_ENTRIES:
            _result_cache.popitem(last=False)
    return dict(result_payload)


def classify_image(image_path):
    """Backward-compatible wrapper returning (label, confidence)."""
    res = classify_image_detailed(image_path, include_gradcam=False)
    return res["label"], float(res["confidence"])
