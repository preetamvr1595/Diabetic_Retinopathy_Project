from flask import Flask, request, jsonify, send_from_directory, send_file
from flask_cors import CORS
import io
import os
import re
import sys
import cv2
import base64
import uuid
import json
from sqlalchemy import func

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from src.core.runtime import configure_tf_env, is_low_ram_environment, get_container_memory_limit_mb

configure_tf_env()

from src.core.config import UPLOAD_FOLDER
from src.core.database import db, init_db, User, PatientCase
from src.services.chat_service import generate_chat_reply
from src.services.report_generator import generate_docx_report, generate_pdf_report
from src.ml.filters import apply_all_filters
from src.ml.segmentation import segment_image_detailed, get_model as get_seg_model
from src.ml.classification import classify_image_detailed, get_models_status
from src.ml.fundus_validator import validate_fundus_image

app = Flask(__name__)
CORS(app, expose_headers=["Content-Disposition"])  # Enable CORS for React frontend
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024 * 1024  # 64MB limit for single & batch uploads

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

init_db(app, BASE_DIR)


# Auth Endpoints
@app.route("/api/auth/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    name = (data.get("name") or "").strip()

    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "User already exists"}), 400

    user = User(email=email, name=name or "Clinical User")
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    return jsonify({
        "message": "User created successfully",
        "user": {"email": user.email, "name": user.name},
    }), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400

    user = User.query.filter_by(email=email).first()
    if user and user.check_password(password):
        return jsonify({
            "message": "Login successful",
            "user": {
                "email": user.email,
                "name": user.name,
            },
        }), 200

    return jsonify({"error": "Invalid email or password"}), 401


# Helper to encode image to base64
def encode_image(img_path):
    if not img_path or not os.path.exists(img_path):
        return None
    with open(img_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def encode_cv2_image(img_array):
    _, buffer = cv2.imencode(".jpg", img_array)
    return base64.b64encode(buffer).decode("utf-8")


def _guard_valid_fundus(filepath):
    """Ensure uploaded image passes retinal fundus validation before entering any round."""
    quality = validate_fundus_image(filepath)
    if not quality["is_readable"] or not quality["is_valid_fundus"]:
        msg = quality.get("rejection_reason") or "Uploaded image is not a valid retinal fundus photograph."
        return quality, (jsonify({"error": msg, "quality": quality, "rejected": True}), 422)
    return quality, None


@app.route("/api/upload", methods=["POST"])
def upload_image():
    if "image" not in request.files:
        return jsonify({"error": "No image part"}), 400
    file = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400

    ext = os.path.splitext(file.filename)[1] or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)

    quality = validate_fundus_image(filepath)
    if not quality["is_readable"] or not quality["is_valid_fundus"]:
        preview_b64 = encode_image(filepath) if quality["is_readable"] else None
        try:
            os.remove(filepath)
        except OSError:
            pass
        reason = quality.get("rejection_reason") or "Uploaded image is not a valid retinal fundus photograph."
        status_code = 400 if not quality["is_readable"] else 422
        return jsonify({
            "error": reason,
            "rejected": True,
            "quality": quality,
            "preview_base64": preview_b64,
        }), status_code

    return jsonify({
        "message": "Image uploaded successfully",
        "id": filename,
        "url": f"/uploads/{filename}",
        "base64": encode_image(filepath),
        "quality": quality,
    })


@app.route("/api/session/restore", methods=["POST"])
def restore_session_image():
    """Re-hydrate an ephemeral upload on disk from client base64 after container restarts."""
    data = request.get_json(silent=True) or {}
    raw_id = str(data.get("image_id") or "").strip()
    b64 = str(data.get("image_base64") or "").strip()

    if (
        not raw_id
        or "/" in raw_id
        or "\\" in raw_id
        or ".." in raw_id
        or not re.fullmatch(r"[A-Za-z0-9._-]{1,128}", raw_id)
    ):
        return jsonify({"error": "Invalid image identifier"}), 400
    safe_id = raw_id
    if not b64:
        return jsonify({"error": "Image payload is required"}), 400

    if "," in b64 and b64.startswith("data:"):
        b64 = b64.split(",", 1)[1]

    filepath = os.path.join(UPLOAD_FOLDER, safe_id)
    if not os.path.exists(filepath):
        try:
            raw_bytes = base64.b64decode(b64, validate=True)
        except Exception:
            return jsonify({"error": "Corrupt base64 image payload"}), 400
        with open(filepath, "wb") as f:
            f.write(raw_bytes)

    _, reject_resp = _guard_valid_fundus(filepath)
    if reject_resp is not None:
        try:
            os.remove(filepath)
        except OSError:
            pass
        return reject_resp

    return jsonify({"restored": True, "id": safe_id}), 200


@app.route("/api/filters/<image_id>", methods=["GET"])
def get_filters(image_id):
    filepath = os.path.join(UPLOAD_FOLDER, image_id)
    if not os.path.exists(filepath):
        return jsonify({"error": "Image not found"}), 404

    _, reject_resp = _guard_valid_fundus(filepath)
    if reject_resp is not None:
        return reject_resp

    try:
        results = apply_all_filters(filepath)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

    response_data = []
    for name, data in results.items():
        response_data.append({
            "name": name,
            "metrics": data["metrics"],
            "image": encode_cv2_image(data["image"]),
        })

    return jsonify(response_data)


@app.route("/api/segment/<image_id>", methods=["GET"])
def get_segmentation(image_id):
    filepath = os.path.join(UPLOAD_FOLDER, image_id)
    if not os.path.exists(filepath):
        return jsonify({"error": "Image not found"}), 404

    _, reject_resp = _guard_valid_fundus(filepath)
    if reject_resp is not None:
        return reject_resp

    try:
        seg_res = segment_image_detailed(filepath)
        if seg_res is None:
            return jsonify({"error": "Segmentation failed"}), 500

        return jsonify({
            "original": encode_image(filepath),
            "mask": encode_image(seg_res["mask_path"]),
            "overlay": encode_image(seg_res["overlay_path"]),
            "metrics": seg_res["metrics"],
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/classify/<image_id>", methods=["GET"])
def get_classification(image_id):
    filepath = os.path.join(UPLOAD_FOLDER, image_id)
    if not os.path.exists(filepath):
        return jsonify({"error": "Image not found"}), 404

    _, reject_resp = _guard_valid_fundus(filepath)
    if reject_resp is not None:
        return reject_resp

    try:
        res = classify_image_detailed(filepath, include_gradcam=True)
        return jsonify({
            "label": res["label"],
            "verdict": res["verdict"],
            "is_diabetic_retinopathy": res["is_diabetic_retinopathy"],
            "dr_binary": res["dr_binary"],
            "dr_binary_summary": res["dr_binary_summary"],
            "confidence": float(res["confidence"]),
            "consensus": res["consensus"],
            "probabilities": res["probabilities"],
            "models": res["models"],
            "gradcam": res["gradcam_base64"],
            "benchmark_metrics": res["benchmark_metrics"],
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@app.route("/api/diagnose/<image_id>", methods=["GET"])
def get_diagnosis(image_id):
    filepath = os.path.join(UPLOAD_FOLDER, image_id)
    if not os.path.exists(filepath):
        return jsonify({"error": "Image not found"}), 404

    quality, reject_resp = _guard_valid_fundus(filepath)
    if reject_resp is not None:
        return reject_resp

    try:
        res = classify_image_detailed(filepath, include_gradcam=True)
        return jsonify({
            "verdict": res["verdict"],
            "label": res["label"],
            "is_diabetic_retinopathy": res["is_diabetic_retinopathy"],
            "dr_binary": res["dr_binary"],
            "dr_binary_summary": res["dr_binary_summary"],
            "confidence": float(res["confidence"]),
            "consensus": res["consensus"],
            "probabilities": res["probabilities"],
            "models": res["models"],
            "gradcam": res["gradcam_base64"],
            "quality": quality,
            "benchmark_metrics": res["benchmark_metrics"],
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# Batch Screening Endpoint
@app.route("/api/batch-screen", methods=["POST"])
def batch_screen():
    files = request.files.getlist("images")
    if not files:
        return jsonify({"error": "No images provided in 'images' field"}), 400

    save_to_db = (request.form.get("save_cases", "true").lower() == "true")
    clinician_email = request.form.get("clinician_email") or "batch@retinacore.clinical"
    clinician_name = request.form.get("clinician_name") or "Screening Camp"
    eye_side = request.form.get("eye_side") or "OU"

    results = []
    stage_counts = {}

    for idx, file in enumerate(files):
        if not file or file.filename == "":
            continue
        ext = os.path.splitext(file.filename)[1] or ".jpg"
        filename = f"batch_{uuid.uuid4()}{ext}"
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        file.save(filepath)

        quality = validate_fundus_image(filepath)
        if not quality["is_readable"] or not quality["is_valid_fundus"]:
            try:
                os.remove(filepath)
            except OSError:
                pass
            results.append({
                "filename": file.filename,
                "status": "rejected",
                "is_valid_fundus": False,
                "quality_score": quality["quality_score"],
                "fundus_similarity": quality.get("fundus_similarity"),
                "warnings": quality["warnings"],
                "error": quality.get("rejection_reason") or "Not a valid retinal fundus image",
            })
            continue

        cls_res = classify_image_detailed(filepath, include_gradcam=False)
        label = cls_res["label"]
        stage_counts[label] = stage_counts.get(label, 0) + 1

        case_code = None
        if save_to_db:
            case = PatientCase(
                case_code=PatientCase.generate_case_code(),
                patient_name=os.path.splitext(file.filename)[0][:80],
                patient_id=f"BATCH-{idx + 1:03d}",
                eye_side=eye_side,
                clinician_email=clinician_email,
                clinician_name=clinician_name,
                image_id=filename,
                quality_score=quality["quality_score"],
                verdict=cls_res["verdict"],
                label=label,
                confidence=float(cls_res["confidence"]),
                consensus=cls_res["consensus"],
                models_json=json.dumps(cls_res["models"]),
            )
            db.session.add(case)
            case_code = case.case_code

        results.append({
            "filename": file.filename,
            "image_id": filename,
            "case_code": case_code,
            "status": "completed",
            "quality_score": quality["quality_score"],
            "fundus_similarity": quality.get("fundus_similarity"),
            "is_valid_fundus": quality["is_valid_fundus"],
            "warnings": quality["warnings"],
            "label": label,
            "verdict": cls_res["verdict"],
            "is_diabetic_retinopathy": cls_res["is_diabetic_retinopathy"],
            "dr_binary": cls_res["dr_binary"],
            "dr_binary_summary": cls_res["dr_binary_summary"],
            "confidence": float(cls_res["confidence"]),
            "consensus": cls_res["consensus"],
            "models": cls_res["models"],
        })

    if save_to_db:
        db.session.commit()

    return jsonify({
        "total_processed": len(results),
        "stage_counts": stage_counts,
        "results": results,
    }), 200


# Patient Case History & Analytics Endpoints
@app.route("/api/cases", methods=["GET", "POST"])
def handle_cases():
    if request.method == "GET":
        query_str = (request.args.get("q") or "").strip().lower()
        stage_filter = (request.args.get("stage") or "").strip()

        q = PatientCase.query
        if stage_filter and stage_filter != "ALL":
            q = q.filter(PatientCase.label == stage_filter)
        if query_str:
            like = f"%{query_str}%"
            q = q.filter(
                db.or_(
                    PatientCase.patient_name.ilike(like),
                    PatientCase.patient_id.ilike(like),
                    PatientCase.case_code.ilike(like),
                )
            )
        cases = q.order_by(PatientCase.created_at.desc()).limit(200).all()
        return jsonify([c.to_dict() for c in cases]), 200

    # POST: save new patient case
    data = request.get_json(silent=True) or {}
    if not data.get("label") and not data.get("verdict"):
        return jsonify({"error": "Diagnostic classification is required to save case"}), 400

    case = PatientCase(
        case_code=PatientCase.generate_case_code(),
        patient_name=(data.get("patient_name") or "Anonymous Patient").strip(),
        patient_id=(data.get("patient_id") or "N/A").strip(),
        patient_age=str(data.get("patient_age") or "").strip() or None,
        eye_side=(data.get("eye_side") or "OD").strip(),
        clinician_email=data.get("clinician_email"),
        clinician_name=data.get("clinician_name"),
        image_id=data.get("image_id"),
        quality_score=data.get("quality_score"),
        vessel_density_pct=data.get("vessel_density_pct"),
        seg_engine=data.get("seg_engine"),
        verdict=data.get("verdict") or data.get("label"),
        label=data.get("label") or "No_DR",
        confidence=float(data.get("confidence") or 0.0),
        consensus=data.get("consensus"),
        models_json=json.dumps(data.get("models") or []),
        notes=data.get("notes"),
    )
    db.session.add(case)
    db.session.commit()
    return jsonify({"message": "Case saved successfully", "case": case.to_dict()}), 201


@app.route("/api/cases/<int:case_id>", methods=["GET", "DELETE"])
def handle_case_detail(case_id):
    case = db.session.get(PatientCase, case_id)
    if not case:
        return jsonify({"error": "Case not found"}), 404

    if request.method == "DELETE":
        db.session.delete(case)
        db.session.commit()
        return jsonify({"message": "Case deleted"}), 200

    payload = case.to_dict()
    if case.image_id:
        img_path = os.path.join(UPLOAD_FOLDER, case.image_id)
        overlay_path = os.path.join(UPLOAD_FOLDER, f"overlay_{case.image_id}")
        payload["image_base64"] = encode_image(img_path)
        payload["overlay_base64"] = encode_image(overlay_path)
    return jsonify(payload), 200


@app.route("/api/report/export", methods=["POST"])
def export_official_report():
    """Generate an official clinical PDF (.pdf) or Word (.docx) diagnostic report."""
    data = request.get_json(silent=True) or {}
    fmt = (data.get("format") or "pdf").strip().lower()
    if fmt not in ("pdf", "docx"):
        return jsonify({"error": "Unsupported report format. Use 'pdf' or 'docx'."}), 400

    try:
        saved_case = data.get("savedCase") or {}
        case_code = saved_case.get("case_code") or data.get("case_code") or "RetinaCore_Report"
        safe_code = "".join(ch if ch.isalnum() or ch in "-_" else "_" for ch in str(case_code))
        report_type = (data.get("report_type") or "doctor").strip().lower()

        if fmt == "docx":
            raw_bytes = generate_docx_report(data, upload_folder=UPLOAD_FOLDER)
            mimetype = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            ext = "docx"
        else:
            raw_bytes = generate_pdf_report(data, upload_folder=UPLOAD_FOLDER)
            mimetype = "application/pdf"
            ext = "pdf"

        return send_file(
            io.BytesIO(raw_bytes),
            mimetype=mimetype,
            as_attachment=True,
            download_name=f"RetinaCore_{safe_code}_{report_type}.{ext}",
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": f"Failed to generate report: {e}"}), 500


@app.route("/api/cases/<int:case_id>/report", methods=["GET"])
def export_saved_case_report(case_id):
    """Stream an official PDF or DOCX report directly for a stored patient case."""
    case = db.session.get(PatientCase, case_id)
    if not case:
        return jsonify({"error": "Case not found"}), 404

    fmt = (request.args.get("format") or "pdf").strip().lower()
    report_type = (request.args.get("report_type") or "doctor").strip().lower()
    if fmt not in ("pdf", "docx"):
        return jsonify({"error": "Unsupported report format. Use 'pdf' or 'docx'."}), 400

    case_dict = case.to_dict()
    case_dict["report_type"] = report_type
    case_dict["image_id"] = case.image_id

    raw_bytes = (
        generate_docx_report(case_dict, upload_folder=UPLOAD_FOLDER)
        if fmt == "docx"
        else generate_pdf_report(case_dict, upload_folder=UPLOAD_FOLDER)
    )
    mimetype = (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        if fmt == "docx"
        else "application/pdf"
    )
    safe_code = "".join(ch if ch.isalnum() or ch in "-_" else "_" for ch in str(case.case_code or f"CASE_{case_id}"))
    return send_file(
        io.BytesIO(raw_bytes),
        mimetype=mimetype,
        as_attachment=True,
        download_name=f"RetinaCore_{safe_code}_{report_type}.{fmt}",
    )


@app.route("/api/analytics", methods=["GET"])
def get_analytics():
    total = PatientCase.query.count()
    stage_rows = (
        db.session.query(PatientCase.label, func.count(PatientCase.id))
        .group_by(PatientCase.label)
        .all()
    )
    stage_distribution = {label: count for label, count in stage_rows}

    avg_conf = db.session.query(func.avg(PatientCase.confidence)).scalar() or 0.0
    avg_density = db.session.query(func.avg(PatientCase.vessel_density_pct)).scalar()
    high_risk = PatientCase.query.filter(
        PatientCase.label.in_(["Severe_DR", "Proliferative_DR"])
    ).count()

    recent = [
        c.to_dict()
        for c in PatientCase.query.order_by(PatientCase.created_at.desc()).limit(10).all()
    ]

    return jsonify({
        "total_cases": total,
        "high_risk_count": high_risk,
        "avg_confidence": round(float(avg_conf), 4),
        "avg_vessel_density": round(float(avg_density), 2) if avg_density is not None else None,
        "stage_distribution": stage_distribution,
        "recent_cases": recent,
    }), 200


# Clinical Chat Endpoint (Gemini / OpenAI / Local Grounded Engine)
@app.route("/api/chat", methods=["POST"])
def clinical_chat():
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify({"error": "Message is required"}), 400

    history = data.get("history") or []
    analysis_data = data.get("analysisData") or {}
    result = generate_chat_reply(message, history=history, analysis_data=analysis_data)
    return jsonify(result), 200


@app.route("/api/models/status", methods=["GET"])
def models_status():
    cls_status = get_models_status()
    seg_loaded = get_seg_model() is not None
    return jsonify({
        "low_ram_mode": is_low_ram_environment(),
        "memory_limit_mb": get_container_memory_limit_mb(),
        "classification": cls_status,
        "segmentation": {
            "name": "Attention-UNet" if seg_loaded else "OpenCV CLAHE-Blackhat",
            "loaded": seg_loaded,
            "fallback": "OpenCV CLAHE-Blackhat",
        },
        "chat_llm_configured": bool(os.environ.get("GEMINI_API_KEY") or os.environ.get("OPENAI_API_KEY")),
    }), 200


@app.route("/health", methods=["GET"])
def health_check():
    return jsonify({"status": "healthy", "service": "RetinaCore-API"}), 200


@app.route("/uploads/<path:filename>")
def serve_uploads(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"Starting Flask Server on port {port}...")
    app.run(host="0.0.0.0", debug=False, port=port)
