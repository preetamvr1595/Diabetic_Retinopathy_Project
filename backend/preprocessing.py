import cv2
import numpy as np


def crop_fundus_margins(img_bgr, tol=7):
    """Trim dark black camera margins around circular retinal fundus photos."""
    if img_bgr is None or img_bgr.size == 0:
        return img_bgr
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    mask = gray > tol
    if not np.any(mask):
        return img_bgr
    coords = np.argwhere(mask)
    y0, x0 = coords.min(axis=0)
    y1, x1 = coords.max(axis=0) + 1
    cropped = img_bgr[y0:y1, x0:x1]
    if cropped.shape[0] < 32 or cropped.shape[1] < 32:
        return img_bgr
    return cropped


def preprocess_fundus_rgb(image_path, target_size=(224, 224)):
    """
    Load a retinal image in full RGB, trim dark margins, enhance local contrast
    via LAB CLAHE (preserving red/yellow lesion colors), and resize to target_size.
    Returns float32 array in [0, 255] with shape (H, W, 3).
    """
    img_bgr = cv2.imread(image_path)
    if img_bgr is None:
        return None

    cropped = crop_fundus_margins(img_bgr)
    resized_bgr = cv2.resize(cropped, target_size, interpolation=cv2.INTER_AREA)

    # Apply CLAHE on Lightness channel only so vascular & lesion hues stay accurate
    lab = cv2.cvtColor(resized_bgr, cv2.COLOR_BGR2LAB)
    l_chan, a_chan, b_chan = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l_enhanced = clahe.apply(l_chan)
    lab_enhanced = cv2.merge((l_enhanced, a_chan, b_chan))
    bgr_enhanced = cv2.cvtColor(lab_enhanced, cv2.COLOR_LAB2BGR)
    rgb = cv2.cvtColor(bgr_enhanced, cv2.COLOR_BGR2RGB)
    return rgb.astype(np.float32)
