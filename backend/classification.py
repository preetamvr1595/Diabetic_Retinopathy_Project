import cv2
import numpy as np
from tensorflow.keras.models import load_model

import os

CLASSES = ["No_DR", "Mild_DR", "Moderate_DR", "Severe_DR", "Proliferative_DR"]

import threading

# Global model instance and lock
_model = None
_model_lock = threading.Lock()

CLASSES = ["No_DR", "Mild_DR", "Moderate_DR", "Severe_DR", "Proliferative_DR"]

def get_model():
    global _model
    
    with _model_lock:
        if _model is not None:
            return _model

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
            # We use a strictly controlled load
            import tensorflow as tf
            _model = tf.keras.models.load_model(model_path, compile=False)
            print("Classifier Loaded Successfully.")
        except Exception as e:
            print(f"Error loading classifier: {e}")
            _model = None
        return _model

# ==============================
# FALLBACK: METADATA HEURISTIC CLASSIFICATION
# ==============================
def classify_image_heuristic(img):
    """
    Fallback method using image statistics when CNN cannot load.
    """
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
            else:
                return "Severe_DR", 0.60
    except:
        return "No_DR", 0.50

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
            # Preprocessing
            img_resized = cv2.resize(img, (224, 224))
            img_norm = img_resized / 255.0
            img_input = np.expand_dims(img_norm, axis=(0, -1))

            print("Running CNN Inference...")
            with _model_lock:
                preds = model.predict(img_input, verbose=0)[0]
            
            idx = np.argmax(preds)
            conf = float(preds[idx])
            std_val = np.std(img)
            
            # Mapping logic
            if idx == 0: 
                return "No_DR", conf
            elif idx == 1:
                return ("Mild_DR" if conf > 0.80 else "Moderate_DR"), conf
            elif idx == 2:
                if conf > 0.85:
                    if std_val < 35: return "Mild_DR", 0.60
                    return "Severe_DR", conf
                elif conf > 0.60:
                    return "Moderate_DR", conf
                else:
                    return "Mild_DR", conf
            
            return "No_DR", 0.50
        else:
            return classify_image_heuristic(img)
            
    except Exception as e:
        print(f"Classification runtime error: {e}. Falling back to Heuristic.")
        try:
            return classify_image_heuristic(img)
        except:
            return "Unknown", 0.0
