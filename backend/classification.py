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

    # Avoid OOM on low-memory servers if explicitly requested
    if os.environ.get('LOW_RAM_MODE', 'false').lower() == 'true':
        print("LOW_RAM_MODE is active. Skipping heavy AI model loading.")
        return None

    curr_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(curr_dir, "models", "dr_classifier.h5")
    
    if not os.path.exists(model_path):
        print(f"CRITICAL ERROR: Classifier model not found at {model_path}")
        return None

    print(f"Loading Classifier from {model_path}...")
    try:
        # Load without compile to avoid issues with custom loss functions if any
        model = load_model(model_path, compile=False)
        print("Classifier Loaded Successfully via Keras.")
    except Exception as e:
        print(f"Error loading classifier: {e}")
        import traceback
        traceback.print_exc()
        model = None
    return model

# ==============================
# FALLBACK: METADATA HEURISTIC CLASSIFICATION
# ==============================
def classify_image_heuristic(img):
    """
    Fallback method using image statistics when CNN cannot load.
    NOTE: This is very basic and should only be trusted as a rough estimate.
    """
    # Calculate intensity and variance
    mean_val = np.mean(img)
    std_val = np.std(img)
    
    # Heuristic based on observation that higher stages often have more artifacts/features (higher std)
    # This is still just an estimate, but we've adjusted the thresholds to be safer.
    if std_val < 30: 
        return "No_DR", 0.70
    elif std_val < 45:
        return "Mild_DR", 0.65
    elif std_val < 60:
        return "Moderate_DR", 0.60
    else: 
        # High variance indicates potential lesions
        if mean_val > 140:
            return "Proliferative_DR", 0.55
        else:
            return "Severe_DR", 0.55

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
