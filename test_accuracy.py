import os
import sys
import cv2
import numpy as np
from tensorflow.keras.models import load_model

# Add the backend directory to the path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from classification import get_model

def test_on_folder(folder_path, expected_label):
    model = get_model()
    if model is None:
        print("Model not loaded")
        return

    files = [f for f in os.listdir(folder_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))][:5]
    print(f"\nTesting {len(files)} images from {folder_path} (Expected: {expected_label})")
    
    for f in files:
        img_path = os.path.join(folder_path, f)
        img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
        if img is None: continue
        
        img_resized = cv2.resize(img, (224, 224))
        img_norm = img_resized / 255.0
        img_input = np.expand_dims(img_norm, axis=(0, -1))
        
        preds = model.predict(img_input, verbose=0)[0]
        idx = np.argmax(preds)
        conf = preds[idx]
        
        classes = ["No_DR", "Mild_DR", "Severe_DR"]
        pred_label = classes[idx]
        
        print(f"File: {f} | Pred: {pred_label} ({conf:.2f}) | Raw: {preds}")

dataset_path = os.path.join(os.getcwd(), 'dataset')
if os.path.exists(os.path.join(dataset_path, 'No_DR')):
    test_on_folder(os.path.join(dataset_path, 'No_DR'), 'No_DR')
if os.path.exists(os.path.join(dataset_path, 'Severe_DR')):
    test_on_folder(os.path.join(dataset_path, 'Severe_DR'), 'Severe_DR')
