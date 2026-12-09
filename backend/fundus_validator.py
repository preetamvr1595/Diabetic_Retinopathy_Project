import cv2
import numpy as np


def validate_fundus_image(image_path):
    """
    Validate whether an uploaded image resembles a retinal fundus photograph
    and compute basic image quality metrics (resolution, brightness, sharpness).
    """
    img = cv2.imread(image_path)
    if img is None:
        return {
            "is_readable": False,
            "is_valid_fundus": False,
            "quality_score": 0.0,
            "warnings": ["File could not be decoded as a valid image."],
            "metrics": {},
        }

    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    b, g, r = cv2.split(img)

    mean_brightness = float(np.mean(gray))
    contrast_std = float(np.std(gray))
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    # Check border darkness / circular FOV characteristic of fundus cameras
    border = np.concatenate([
        gray[0:max(1, h // 16), :].ravel(),
        gray[-max(1, h // 16):, :].ravel(),
        gray[:, 0:max(1, w // 16)].ravel(),
        gray[:, -max(1, w // 16):].ravel(),
    ])
    center = gray[h // 4 : 3 * h // 4, w // 4 : 3 * w // 4]
    border_mean = float(np.mean(border))
    center_mean = float(np.mean(center)) if center.size > 0 else mean_brightness

    # Check color profile on non-grayscale fundus photos (retina typically has R >= G >= B)
    is_color = not (np.array_equal(b, g) and np.array_equal(g, r))
    mean_r = float(np.mean(r))
    mean_g = float(np.mean(g))
    mean_b = float(np.mean(b))

    warnings = []
    score = 100.0

    if min(h, w) < 128:
        warnings.append(f"Low image resolution ({w}x{h}px). Minimum 224x224px recommended.")
        score -= 30.0

    if mean_brightness < 15.0:
        warnings.append("Image is extremely dark / underexposed.")
        score -= 35.0
    elif mean_brightness > 235.0:
        warnings.append("Image is severely overexposed / washed out.")
        score -= 30.0

    if contrast_std < 12.0:
        warnings.append("Very low image contrast; retinal structures may not be visible.")
        score -= 25.0

    if sharpness < 15.0:
        warnings.append("Image appears blurry or out of focus.")
        score -= 20.0

    # Non-fundus heuristic: natural non-retinal photos often have high blue > red or bright borders
    has_retinal_tone = True
    if is_color:
        if mean_b > mean_r + 15.0 and mean_r < 80.0:
            has_retinal_tone = False
            warnings.append("Color profile does not match typical retinal fundus photography (blue-dominant).")
            score -= 35.0
    if center_mean < 12.0 and border_mean < 12.0:
        has_retinal_tone = False

    has_dark_margins = border_mean < center_mean * 0.85 or border_mean < 45.0
    if not has_dark_margins and is_color and mean_b > mean_r:
        warnings.append("Missing typical fundus camera field-of-view margins.")
        score -= 15.0

    score = float(np.clip(score, 0.0, 100.0))
    is_valid_fundus = bool(
        score >= 45.0
        and has_retinal_tone
        and min(h, w) >= 64
        and contrast_std >= 8.0
    )

    return {
        "is_readable": True,
        "is_valid_fundus": is_valid_fundus,
        "quality_score": round(score, 1),
        "warnings": warnings,
        "metrics": {
            "width": int(w),
            "height": int(h),
            "brightness": round(mean_brightness, 1),
            "contrast": round(contrast_std, 1),
            "sharpness": round(sharpness, 1),
            "is_color": bool(is_color),
        },
    }
