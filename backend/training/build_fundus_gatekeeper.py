import os
import sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import cv2
import numpy as np
import tensorflow as tf
from src.core.config import DATASET_DIR, MODELS_DIR

OUT_PATH = os.path.join(MODELS_DIR, "fundus_centroid.npz")


def main():
    print("Building ImageNet EfficientNetB0 Fundus Prototype across full dataset...", flush=True)
    extractor = tf.keras.applications.EfficientNetB0(
        include_top=False, weights="imagenet", pooling="avg", input_shape=(224, 224, 3)
    )

    imgs = []
    for cls in ("No_DR", "Mild_DR", "Severe_DR"):
        folder = os.path.join(DATASET_DIR, cls)
        if not os.path.exists(folder):
            continue
        for f in sorted(os.listdir(folder)):
            if not f.lower().endswith((".png", ".jpg", ".jpeg")):
                continue
            bgr = cv2.imread(os.path.join(folder, f))
            if bgr is None:
                continue
            resized = cv2.resize(bgr, (224, 224), interpolation=cv2.INTER_AREA)
            imgs.append(cv2.cvtColor(resized, cv2.COLOR_BGR2RGB).astype(np.float32))

    X = np.array(imgs, dtype=np.float32)
    print(f"Extracting embeddings for {len(X)} real fundus images...", flush=True)
    feats = extractor.predict(X, batch_size=32, verbose=0)
    norms = np.linalg.norm(feats, axis=1, keepdims=True) + 1e-8
    feats_norm = feats / norms
    centroid = np.mean(feats_norm, axis=0)
    centroid = (centroid / (np.linalg.norm(centroid) + 1e-8)).astype(np.float32)

    sims = feats_norm @ centroid
    threshold = float(max(0.42, min(0.48, np.percentile(sims, 0.5) - 0.10)))
    print(
        f"Full Dataset (n={len(sims)}) Cosine Sim -> "
        f"min={sims.min():.4f}, p1={np.percentile(sims, 1):.4f}, "
        f"p5={np.percentile(sims, 5):.4f}, mean={sims.mean():.4f}, max={sims.max():.4f}",
        flush=True,
    )
    print(f"Selected Fundus Gatekeeper Threshold: {threshold:.4f}", flush=True)

    np.savez(
        OUT_PATH,
        centroid=centroid,
        threshold=np.array([threshold], dtype=np.float32),
        min_sim=np.array([float(sims.min())], dtype=np.float32),
        mean_sim=np.array([float(sims.mean())], dtype=np.float32),
    )
    print("Saved:", OUT_PATH, flush=True)


if __name__ == "__main__":
    main()
