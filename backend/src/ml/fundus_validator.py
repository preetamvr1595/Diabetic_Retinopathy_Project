import os
import threading
import cv2
import numpy as np

from src.core.config import MODELS_DIR
from src.core.runtime import is_low_ram_environment, configure_tf_runtime

CENTROID_PATH = os.path.join(MODELS_DIR, "fundus_centroid.npz")

_gate_lock = threading.Lock()
_extractor = None
_centroid = None
_sim_threshold = 0.42


def _get_gatekeeper():
    """Lazy-load ImageNet EfficientNetB0 feature extractor and retinal centroid."""
    global _extractor, _centroid, _sim_threshold
    with _gate_lock:
        if _extractor is not None and _centroid is not None:
            return _extractor, _centroid, _sim_threshold

        if is_low_ram_environment():
            return None, None, _sim_threshold

        if not os.path.exists(CENTROID_PATH):
            return None, None, _sim_threshold

        try:
            import tensorflow as tf
            configure_tf_runtime(tf)
            data = np.load(CENTROID_PATH)
            _centroid = data["centroid"].astype(np.float32)
            _sim_threshold = float(max(0.42, float(data["threshold"][0])))
            _extractor = tf.keras.applications.EfficientNetB0(
                include_top=False, weights="imagenet", pooling="avg", input_shape=(224, 224, 3)
            )
            print(f"Fundus Gatekeeper loaded (threshold={_sim_threshold:.3f}).")
        except Exception as e:
            print(f"Fundus Gatekeeper fallback to CV-only ({e})")
            _extractor = None
            _centroid = None

        return _extractor, _centroid, _sim_threshold


def _compute_fundus_similarity(img_bgr):
    extractor, centroid, threshold = _get_gatekeeper()
    if extractor is None or centroid is None:
        return None, threshold
    try:
        import tensorflow as tf
        resized = cv2.resize(img_bgr, (224, 224), interpolation=cv2.INTER_AREA)
        rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB).astype(np.float32)
        batch = tf.constant(np.expand_dims(rgb, axis=0), dtype=tf.float32)
        with _gate_lock:
            feat = extractor(batch, training=False).numpy()[0]
        feat_norm = feat / (np.linalg.norm(feat) + 1e-8)
        sim = float(np.dot(feat_norm, centroid))
        return sim, threshold
    except Exception as e:
        print(f"Fundus similarity computation error: {e}")
        return None, threshold


def validate_fundus_image(image_path):
    """
    Strictly validate whether an uploaded image is a real retinal fundus photograph
    and reject paper/document photos, external eye photos, or non-retinal images.
    """
    img = cv2.imread(image_path)
    if img is None:
        return {
            "is_readable": False,
            "is_valid_fundus": False,
            "quality_score": 0.0,
            "fundus_similarity": None,
            "warnings": ["File could not be decoded as a valid image."],
            "rejection_reason": "File could not be decoded as a valid image.",
            "metrics": {},
        }

    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    b, g, r = cv2.split(img)

    mean_brightness = float(np.mean(gray))
    contrast_std = float(np.std(gray))
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_sat = float(np.mean(hsv[:, :, 1]))

    # Bright white/paper pixel fraction
    bright_ratio = float(np.mean(gray > 185))
    # Corner darkness vs center brightness check
    ch, cw = max(1, h // 10), max(1, w // 10)
    corners = np.concatenate([
        gray[:ch, :cw].ravel(),
        gray[:ch, -cw:].ravel(),
        gray[-ch:, :cw].ravel(),
        gray[-ch:, -cw:].ravel(),
    ])
    corner_mean = float(np.mean(corners))
    center = gray[h // 4 : 3 * h // 4, w // 4 : 3 * w // 4]
    center_mean = float(np.mean(center)) if center.size > 0 else mean_brightness

    is_color = not (np.array_equal(b, g) and np.array_equal(g, r))
    mean_r = float(np.mean(r))
    mean_g = float(np.mean(g))
    mean_b = float(np.mean(b))

    # 1. Deep Learning Embedding Gatekeeper (trained across 1,906 retinal fundus scans)
    fundus_sim, sim_threshold = _compute_fundus_similarity(img)

    warnings = []
    rejection_reasons = []
    score = 100.0

    if min(h, w) < 128:
        msg = f"Low image resolution ({w}x{h}px). Minimum 128x128px required."
        warnings.append(msg)
        score -= 30.0
        if min(h, w) < 64:
            rejection_reasons.append(msg)

    if mean_brightness < 12.0:
        msg = "Image is completely dark / unreadable."
        warnings.append(msg)
        rejection_reasons.append(msg)
        score -= 45.0
    elif mean_brightness > 215.0:
        msg = "Image is overwhelmingly bright / washed out (typical of blank paper or overexposure)."
        warnings.append(msg)
        rejection_reasons.append(msg)
        score -= 45.0

    if contrast_std < 10.0:
        msg = "Very low image contrast; retinal structures are absent."
        warnings.append(msg)
        rejection_reasons.append(msg)
        score -= 35.0

    if sharpness < 12.0:
        warnings.append("Image appears severely blurry or out of focus.")
        score -= 20.0

    # Paper / Document / Non-Fundus CV Checks
    if bright_ratio > 0.55 and corner_mean > 140.0:
        msg = "Bright background and corners detected (looks like paper, document, or non-retinal photo)."
        warnings.append(msg)
        rejection_reasons.append(msg)
        score -= 45.0

    if is_color:
        if mean_b > mean_r + 10.0:
            msg = "Color profile is blue-dominant and does not match retinal fundus photography."
            warnings.append(msg)
            rejection_reasons.append(msg)
            score -= 40.0
        elif mean_g > mean_r + 15.0:
            msg = "Color profile is green-dominant and does not match retinal fundus photography."
            warnings.append(msg)
            rejection_reasons.append(msg)
            score -= 40.0
        elif mean_sat < 18.0 and mean_brightness > 110.0:
            msg = "Image lacks retinal warm color saturation (resembles grayscale/paper/document)."
            warnings.append(msg)
            rejection_reasons.append(msg)
            score -= 40.0

    # Deep ML Gatekeeper check (primary detector for paper, selfies, external eyes, objects)
    if fundus_sim is not None:
        if fundus_sim < sim_threshold:
            msg = (
                f"Non-retinal image detected (retinal similarity {fundus_sim:.2f} < {sim_threshold:.2f}). "
                "Please upload a valid retinal fundus photograph, not a paper/document or external photo."
            )
            warnings.append(msg)
            rejection_reasons.append(msg)
            score = min(score, max(5.0, fundus_sim * 100.0))

    score = float(np.clip(score, 0.0, 100.0))
    is_valid_fundus = bool(len(rejection_reasons) == 0 and score >= 45.0)

    return {
        "is_readable": True,
        "is_valid_fundus": is_valid_fundus,
        "quality_score": round(score, 1),
        "fundus_similarity": round(fundus_sim, 4) if fundus_sim is not None else None,
        "warnings": warnings,
        "rejection_reason": rejection_reasons[0] if rejection_reasons else None,
        "metrics": {
            "width": int(w),
            "height": int(h),
            "brightness": round(mean_brightness, 1),
            "contrast": round(contrast_std, 1),
            "sharpness": round(sharpness, 1),
            "saturation": round(mean_sat, 1),
            "center_mean": round(center_mean, 1),
            "corner_mean": round(corner_mean, 1),
            "is_color": bool(is_color),
        },
    }
