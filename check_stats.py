import os
import cv2
import numpy as np

path = os.path.join('dataset', 'No_DR')
files = [f for f in os.listdir(path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))][:3]
for f in files:
    img = cv2.imread(os.path.join(path, f), cv2.IMREAD_GRAYSCALE)
    print(f"{f}: mean={np.mean(img):.2f}, std={np.std(img):.2f}")
