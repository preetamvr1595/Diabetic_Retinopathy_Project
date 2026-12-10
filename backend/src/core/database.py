import os
import json
import uuid
from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

from src.core.config import DB_PATH, LEGACY_USERS_JSON

db = SQLAlchemy()


def _normalize_database_url(url):
    """Normalize Render's postgres:// URL to postgresql:// for SQLAlchemy 2.x."""
    if url and url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql://", 1)
    return url


def init_db(app, base_dir=None):
    default_sqlite = f"sqlite:///{DB_PATH}"
    db_url = _normalize_database_url(os.environ.get("DATABASE_URL")) or default_sqlite
    app.config["SQLALCHEMY_DATABASE_URI"] = db_url
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    db.init_app(app)

    with app.app_context():
        db.create_all()
        _migrate_legacy_users(LEGACY_USERS_JSON)


def _migrate_legacy_users(users_json_path):
    """One-time migration from legacy users.json into SQL database."""
    if not os.path.exists(users_json_path):
        return
    try:
        with open(users_json_path, "r") as f:
            data = json.load(f)
        if not isinstance(data, dict):
            return
        for email, info in data.items():
            norm_email = email.strip().lower()
            if not norm_email or User.query.filter_by(email=norm_email).first():
                continue
            pwd_hash = info.get("password") or generate_password_hash("changeme123")
            db.session.add(User(
                email=norm_email,
                name=info.get("name") or "Clinical User",
                password_hash=pwd_hash,
            ))
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Legacy user migration skipped: {e}")


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    name = db.Column(db.String(255), nullable=False, default="Clinical User")
    password_hash = db.Column(db.String(512), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def set_password(self, raw_password):
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password):
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "name": self.name,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class PatientCase(db.Model):
    __tablename__ = "patient_cases"
    id = db.Column(db.Integer, primary_key=True)
    case_code = db.Column(db.String(32), unique=True, nullable=False, index=True)
    patient_name = db.Column(db.String(255), nullable=False, default="Anonymous Patient")
    patient_id = db.Column(db.String(100), nullable=False, default="N/A")
    patient_age = db.Column(db.String(20), nullable=True)
    eye_side = db.Column(db.String(20), nullable=False, default="OD")  # OD (Right), OS (Left), OU (Both)
    clinician_email = db.Column(db.String(255), nullable=True)
    clinician_name = db.Column(db.String(255), nullable=True)
    image_id = db.Column(db.String(255), nullable=True)
    quality_score = db.Column(db.Float, nullable=True)
    vessel_density_pct = db.Column(db.Float, nullable=True)
    seg_engine = db.Column(db.String(100), nullable=True)
    verdict = db.Column(db.String(100), nullable=False)
    label = db.Column(db.String(64), nullable=False)
    confidence = db.Column(db.Float, nullable=False, default=0.0)
    consensus = db.Column(db.String(64), nullable=True)
    models_json = db.Column(db.Text, nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    @staticmethod
    def generate_case_code():
        return f"RC-{uuid.uuid4().hex[:8].upper()}"

    def to_dict(self):
        try:
            models = json.loads(self.models_json) if self.models_json else []
        except Exception:
            models = []
        return {
            "id": self.id,
            "case_code": self.case_code,
            "patient_name": self.patient_name,
            "patient_id": self.patient_id,
            "patient_age": self.patient_age,
            "eye_side": self.eye_side,
            "clinician_email": self.clinician_email,
            "clinician_name": self.clinician_name,
            "image_id": self.image_id,
            "quality_score": self.quality_score,
            "vessel_density_pct": self.vessel_density_pct,
            "seg_engine": self.seg_engine,
            "verdict": self.verdict,
            "label": self.label,
            "confidence": self.confidence,
            "consensus": self.consensus,
            "models": models,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
