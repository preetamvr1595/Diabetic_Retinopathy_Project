import os
import threading
import cv2
import numpy as np

from src.core.runtime import is_low_ram_environment, configure_tf_runtime


# ==============================
# MODEL DEFINITION (Must match training)
# ==============================
def Attention_UNet(input_shape=(256, 256, 1)):
    import tensorflow as tf
    from tensorflow.keras.layers import (
        Conv2D, MaxPooling2D, UpSampling2D,
        Input, BatchNormalization, Activation,
        concatenate, Multiply
    )
    from tensorflow.keras.models import Model

    def conv_block(x, filters):
        x = Conv2D(filters, 3, padding='same')(x)
        x = BatchNormalization()(x)
        x = Activation('relu')(x)

        x = Conv2D(filters, 3, padding='same')(x)
        x = BatchNormalization()(x)
        x = Activation('relu')(x)
        return x

    def attention_gate(x, g, filters):
        theta_x = Conv2D(filters, 1, padding='same')(x)
        phi_g = Conv2D(filters, 1, padding='same')(g)
        add = Activation('relu')(theta_x + phi_g)
        psi = Conv2D(1, 1, padding='same')(add)
        psi = Activation('sigmoid')(psi)
        return Multiply()([x, psi])

    inputs = Input(input_shape)

    c1 = conv_block(inputs, 64)
    p1 = MaxPooling2D()(c1)

    c2 = conv_block(p1, 128)
    p2 = MaxPooling2D()(c2)

    c3 = conv_block(p2, 256)
    p3 = MaxPooling2D()(c3)

    c4 = conv_block(p3, 512)
    p4 = MaxPooling2D()(c4)

    bn = conv_block(p4, 1024)

    u4 = UpSampling2D()(bn)
    a4 = attention_gate(c4, u4, 512)
    d4 = conv_block(concatenate([u4, a4]), 512)

    u3 = UpSampling2D()(d4)
    a3 = attention_gate(c3, u3, 256)
    d3 = conv_block(concatenate([u3, a3]), 256)

    u2 = UpSampling2D()(d3)
    a2 = attention_gate(c2, u2, 128)
    d2 = conv_block(concatenate([u2, a2]), 128)

    u1 = UpSampling2D()(d2)
    a1 = attention_gate(c1, u1, 64)
    d1 = conv_block(concatenate([u1, a1]), 64)

    outputs = Conv2D(1, 1, activation='sigmoid')(d1)
    return Model(inputs, outputs)


def dice_loss(y_true, y_pred):
    import tensorflow as tf
    smooth = 1e-6
    intersection = tf.reduce_sum(y_true * y_pred)
    return 1 - (2. * intersection + smooth) / (
        tf.reduce_sum(y_true) + tf.reduce_sum(y_pred) + smooth
    )


def combined_loss(y_true, y_pred):
    import tensorflow as tf
    bce = tf.keras.losses.BinaryCrossentropy()(y_true, y_pred)
    return bce + dice_loss(y_true, y_pred)


# ==============================
# LAZY LOAD MODEL
# ==============================
_seg_model = None
_seg_lock = threading.Lock()


def get_model():
    global _seg_model

    with _seg_lock:
        if _seg_model is not None:
            return _seg_model

        # Skip loading 371MB Attention U-Net (~755MB RSS) in <=1.5GB containers to prevent OOM kill
        if is_low_ram_environment():
            print("Low-RAM environment detected. Skipping Attention U-Net; using OpenCV vascular filter.")
            return None

        from src.core.config import MODELS_DIR
        model_path = os.path.join(MODELS_DIR, "attention_unet.h5")

        if not os.path.exists(model_path):
            print(f"Warning: Segmentation model not found at {model_path}")
            return None

        print(f"Attempting to load Segmentation Model ({os.path.basename(model_path)})...")
        try:
            import tensorflow as tf
            configure_tf_runtime(tf)
            from tensorflow.keras.models import load_model
            _seg_model = load_model(
                model_path,
                custom_objects={
                    'dice_loss': dice_loss,
                    'combined_loss': combined_loss
                },
                compile=False,
            )
            print("Segmentation Model Loaded Successfully via load_model.")
        except Exception as e:
            print(f"load_model failed ({e}); trying Attention_UNet().load_weights()...")
            try:
                model = Attention_UNet(input_shape=(256, 256, 1))
                model.load_weights(model_path)
                _seg_model = model
                print("Segmentation Model Loaded Successfully via load_weights.")
            except Exception as e2:
                print(f"Could not load AI model (likely RAM limit). Error: {e2}")
                _seg_model = None

        return _seg_model


# ==============================
# FALLBACK: TRADITIONAL CV SEGMENTATION
# ==============================
def vessel_segmentation_cv(img, source_bgr=None):
    """
    Fast, zero-TF retinal vessel extraction using green-channel CLAHE,
    morphological blackhat filtering, and fundus aperture masking.
    """
    # Green channel provides the highest hemoglobin contrast for retinal vessels
    work_gray = source_bgr[:, :, 1] if (source_bgr is not None and source_bgr.ndim == 3) else img

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    en_img = clahe.apply(work_gray)

    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    blackhat = cv2.morphologyEx(en_img, cv2.MORPH_BLACKHAT, kernel)

    # Mask out outer black aperture rim so borders are never miscounted as vessels
    fov = (img > 10).astype(np.uint8)
    if np.mean(fov) < 0.98 and np.mean(fov) > 0.15:
        erode_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
        fov_eroded = cv2.erode(fov, erode_k, iterations=1)
        blackhat = cv2.bitwise_and(blackhat, blackhat, mask=fov_eroded)

    _, thresh = cv2.threshold(blackhat, 14, 255, cv2.THRESH_BINARY)
    kernel_small = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    clean = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel_small)
    return clean


# ==============================
# INFERENCE FUNCTION
# ==============================
def segment_image_detailed(image_path):
    """Run vessel segmentation and return mask path, overlay path, and real biomarkers."""
    img_bgr = cv2.imread(image_path)
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None or img_bgr is None:
        print(f"Error: Could not read image at {image_path}")
        return None

    original_shape = img.shape[:2]  # (H, W)
    engine = "OpenCV CLAHE-Blackhat"
    confidence = 0.78

    try:
        model = get_model()
        if model is not None:
            import tensorflow as tf
            print("Running U-Net Segmentation...")
            img_resized = cv2.resize(img, (256, 256))
            img_norm = (img_resized / 255.0).astype(np.float32)
            img_input = tf.constant(np.expand_dims(img_norm, axis=(0, -1)), dtype=tf.float32)

            with _seg_lock:
                pred = model(img_input, training=False).numpy()[0]  # (256, 256, 1)

            vessel_probs = pred[pred > 0.5]
            confidence = float(np.mean(vessel_probs)) if vessel_probs.size > 0 else float(1.0 - np.mean(pred))
            mask = (pred > 0.5).astype(np.uint8) * 255
            mask_resized = cv2.resize(mask, (original_shape[1], original_shape[0]), interpolation=cv2.INTER_NEAREST)
            engine = "Attention U-Net"
            print("U-Net Segmentation Success.")
        else:
            mask_resized = vessel_segmentation_cv(img, source_bgr=img_bgr)
            fg_ratio = float(np.mean(mask_resized > 0))
            confidence = float(np.clip(0.74 + min(fg_ratio, 0.20) * 0.6, 0.74, 0.88))

    except Exception as e:
        print(f"Segmentation error: {e}. Falling back to CV segmentation...")
        try:
            mask_resized = vessel_segmentation_cv(img, source_bgr=img_bgr)
        except Exception:
            return None

    vessel_density_pct = float(np.mean(mask_resized > 0) * 100.0)

    # Save binary mask and color vascular overlay
    dir_name = os.path.dirname(image_path)
    base_name = os.path.basename(image_path)
    mask_path = os.path.join(dir_name, f"mask_{base_name}")
    overlay_path = os.path.join(dir_name, f"overlay_{base_name}")

    cv2.imwrite(mask_path, mask_resized)

    overlay = img_bgr.copy()
    vessel_pixels = mask_resized > 0
    highlight = np.zeros_like(overlay)
    highlight[:, :] = (180, 255, 60)
    overlay[vessel_pixels] = cv2.addWeighted(overlay, 0.35, highlight, 0.65, 0)[vessel_pixels]
    cv2.imwrite(overlay_path, overlay)

    return {
        "mask_path": mask_path,
        "overlay_path": overlay_path,
        "metrics": {
            "engine": engine,
            "confidence": round(confidence, 4),
            "vessel_density_pct": round(vessel_density_pct, 2),
        },
    }


def segment_image(image_path):
    res = segment_image_detailed(image_path)
    return res["mask_path"] if res else None
