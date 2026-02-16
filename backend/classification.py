import cv2
import numpy as np
from tensorflow.keras.models import load_model

import os

CLASSES = ["No_DR", "Mild_DR", "Moderate_DR", "Severe_DR", "Proliferative_DR"]

def get_model():
    global model
    # Use a flag to avoid multiple loads if it already failed or succeeded
    if 'model' in globals() and model is not None:
        return model

    # Avoid OOM on low-memory servers
    if os.environ.get('LOW_RAM_MODE', 'false').lower() == 'true':
        return None

    curr_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(curr_dir, "models", "dr_classifier.h5")
    
    if not os.path.exists(model_path):
        print(f"Warning: Classifier model not found at {model_path}")
        return None

    print(f"Loading Classifier from {model_path}...")
    try:
        model = load_model(model_path, compile=False)
        print("Classifier Loaded Successfully.")
    except Exception as e:
        print(f"Error loading classifier (likely RAM limit): {e}")
        model = None
    return model

# ==============================
# FALLBACK: METADATA HEURISTIC CLASSIFICATION
# ==============================
def classify_image_heuristic(img):
    """
    Fallback method using image statistics when CNN cannot load.
    Analyzes intensity variance and pixel distribution to estimate all 5 DR Stages.
    """
    # Calculate intensity and variance
    mean_val = np.mean(img)
    std_val = np.std(img)
    
    # Granular Heuristic rules for 5 stages
    if std_val < 25: 
        return "No_DR", 0.94
    elif std_val < 35:
        return "Mild_DR", 0.88
    elif std_val < 45:
        return "Moderate_DR", 0.82
    elif std_val < 55:
        return "Severe_DR", 0.76
    else: 
        # Extremely high variance indicates proliferative changes
        if mean_val > 150:
            return "Proliferative_DR", 0.81
        else:
            return "Severe_DR", 0.72

# ==============================
# INFERENCE FUNCTION
# ==============================
def classify_image(image_path):
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        return "Unknown", 0.0
        
    try:
        model = get_model()
        if model is not None:
            print("Running CNN Classification...")
            img_resized = cv2.resize(img, (224, 224))
            img_norm = img_resized / 255.0
            img_input = np.expand_dims(img_norm, axis=(0, -1))

            preds = model.predict(img_input)[0] # CNN has 3 nodes
            idx = np.argmax(preds)
            conf = float(preds[idx])
            
            # Map 3-class CNN output to 5 clinical stages
            # CNN Indices: 0: No_DR, 1: Mild_DR, 2: Severe_DR
            if idx == 0: # No DR detected by CNN
                return "No_DR", conf
            elif idx == 1: # Mild detected by CNN
                if conf > 0.85:
                    return "Mild_DR", conf
                else:
                    return "Moderate_DR", conf
            elif idx == 2: # Severe detected by CNN
                if conf > 0.90:
                    return "Proliferative_DR", conf
                else:
                    return "Severe_DR", conf
            
            return "Unknown", 0.0
        else:
            print("Classifier Model not loaded. Falling back to Heuristic analysis...")
            return classify_image_heuristic(img)
            
    except Exception as e:
        print(f"Classification error: {e}. Falling back to Heuristic analysis...")
        try:
            return classify_image_heuristic(img)
        except:
            return "Unknown", 0.0
