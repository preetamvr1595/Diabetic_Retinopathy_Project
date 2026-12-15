# RetinaCore — Multi-Model Diabetic Retinopathy Screening Platform

RetinaCore is a full-stack AI clinical decision support system for automated **Diabetic Retinopathy (DR)** screening, retinal blood-vessel segmentation, multi-model consensus grading with Grad-CAM explainability, batch screening, and clinical reporting.


---

## Project Structure

```text
DiabeticReferenceProject/
├── backend/
│   ├── app.py                        # Flask WSGI entry point (Render / Docker / Local)
│   ├── Dockerfile                    # Backend container configuration
│   ├── requirements.txt              # Python dependencies
│   ├── models/                       # Saved weights, fundus centroid & test metrics
│   │   ├── attention_unet.h5         # 32.4M-param Attention U-Net vessel segmentation
│   │   ├── dr_efficientnet_rgb.keras # RGB EfficientNetB0 classifier (0.45 weight)
│   │   ├── dr_densenet_rgb.keras     # RGB DenseNet121 classifier (0.45 weight)
│   │   ├── dr_classifier.h5          # Legacy grayscale CNN classifier (0.10 weight)
│   │   ├── fundus_centroid.npz       # Retinal fundus embedding gatekeeper centroid
│   │   └── model_metrics.json        # Unseen held-out test set evaluation report
│   ├── src/
│   │   ├── core/
│   │   │   ├── config.py             # Canonical path configuration
│   │   │   └── database.py           # SQLAlchemy User & PatientCase models (SQLite / PostgreSQL)
│   │   ├── ml/
│   │   │   ├── fundus_validator.py   # Retinal vs. non-retinal/paper gatekeeper & quality check
│   │   │   ├── preprocessing.py      # Border cropping + LAB-CLAHE RGB preprocessing
│   │   │   ├── filter_engine.py      # 16 spatial/frequency/hybrid filters + ACE-ME Novel
│   │   │   ├── filters.py            # Enhancement pipeline runner
│   │   │   ├── segmentation.py       # Attention U-Net loader, CV fallback, overlay & density
│   │   │   └── classification.py     # Multi-model ensemble, Grad-CAM & DR YES/NO grading
│   │   └── services/
│   │       └── chat_service.py       # Gemini / OpenAI / local case-grounded assistant
│   ├── training/                     # Offline model training & calibration scripts
│   │   ├── train_ensemble_models.py
│   │   ├── build_fundus_gatekeeper.py
│   │   ├── train_dr_classifier.py
│   │   ├── train_segmentation_model.py
│   │   └── mask_generation.py
│   └── uploads/                      # Runtime scan upload storage (.gitkeep)
├── frontend/
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── api/axiosConfig.js
│       ├── assets/chatbot_avatar.png
│       ├── layouts/TopBar.jsx
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── BatchScreening.jsx
│       │   └── ClinicAnalytics.jsx
│       └── components/
│           ├── pipeline/
│           │   ├── UploadStep.jsx
│           │   ├── FilterStep.jsx
│           │   ├── SegmentationStep.jsx
│           │   ├── DiagnosisStep.jsx
│           │   └── ClassificationStep.jsx
│           ├── report/PrescriptionSection.jsx
│           └── chat/Chatbot.jsx
├── docs/
│   └── deployment_guide.md
├── render.yaml                       # Render Blueprint (API + Dashboard)
├── Dockerfile                        # Root frontend container
├── railway.toml
└── run_project.bat                   # Local Windows launcher
```

---

## Local Development

### 1. Backend
```powershell
cd backend
pip install -r requirements.txt
python app.py
```
Runs on `http://127.0.0.1:5000`.

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:3000` (with `/api` and `/uploads` proxied to `http://127.0.0.1:5000`).

---

## Environment Variables (Optional / Production)
- `DATABASE_URL`: PostgreSQL connection string for Render/production (defaults to local `backend/retinacore.db`).
- `GEMINI_API_KEY` or `OPENAI_API_KEY`: Optional LLM keys for generative clinical Q&A (falls back cleanly to `local-clinical-engine`).
- `VITE_API_URL`: Backend base URL for production frontend builds.
- `DISABLE_LEGACY_CNN`: Set `true` on memory-constrained servers to skip loading the legacy 273 MB `.h5` classifier.
