import os

# Canonical backend root directory (H:\DiabeticReferenceProject\backend or /app in Docker)
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)

MODELS_DIR = os.path.join(BACKEND_DIR, "models")
UPLOAD_FOLDER = os.path.join(BACKEND_DIR, "uploads")
DATASET_DIR = os.path.join(PROJECT_ROOT, "dataset")
DB_PATH = os.path.join(BACKEND_DIR, "retinacore.db")
LEGACY_USERS_JSON = os.path.join(BACKEND_DIR, "users.json")

os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
