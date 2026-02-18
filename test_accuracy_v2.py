import os
import sys
import cv2
import numpy as np
from tensorflow.keras.models import load_model

sys.path.append(os.path.join(os.getcwd(), 'backend'))
from classification import get_model

model = get_model()
classes = ["No_DR", "Mild_DR", "Severe_DR"]

def run_test(folder):
    path = os.path.join('dataset', folder)
    if not os.path.exists(path): return
    files = [f for f in os.listdir(path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))][:3]
    print(f"--- {folder} ---")
    for f in files:
        img = cv2.imread(os.path.join(path, f), cv2.IMREAD_GRAYSCALE)
        img = cv2.resize(img, (224, 224)) / 255.0
        img = np.expand_dims(img, (0, -1))
        preds = model.predict(img, verbose=0)[0]
        idx = np.argmax(preds)
        print(f"{f}: Pred={classes[idx]} ({preds[idx]:.4f}) | All={preds}")

run_test('No_DR')
run_test('Severe_DR')
