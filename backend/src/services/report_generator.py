import base64
from datetime import datetime
from html import escape as xml_escape
import io
import os
from PIL import Image

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Image as RLImage,
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Mm, Pt, RGBColor


BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PROJECT_ROOT = os.path.dirname(BASE_DIR)
LOGO_CANDIDATES = [
    os.path.join(BASE_DIR, "src", "assets", "retinacore_logo.png"),
    os.path.join(PROJECT_ROOT, "frontend", "src", "assets", "retinacore_logo.png"),
    os.path.join(PROJECT_ROOT, "frontend", "public", "retinacore-eye.png"),
]

# Palette constants shared across PDF & DOCX renderers
ROYAL_BLUE_HEX = "#0041CA"
NAVY_INK_HEX = "#0F172A"
SLATE_MUTED_HEX = "#475569"
LIGHT_BG_HEX = "#F4F8FF"
BORDER_HEX = "#CBD5E1"
PASS_BG_HEX = "#ECFDF5"
PASS_ACCENT_HEX = "#059669"
WARN_BG_HEX = "#FEF2F2"
WARN_ACCENT_HEX = "#DC2626"


CLINICAL_TEMPLATES = {
    "No_DR": {
        "doctor": {
            "condition": "No Apparent Diabetic Retinopathy",
            "markers": "No microaneurysms, intraretinal hemorrhages, or exudates identified within the examined fundus field.",
            "note": "AI-assisted screening outcome; correlate clinically during scheduled dilated ophthalmoscopy.",
            "actions": [
                "Maintain baseline digital fundus photograph for longitudinal comparison.",
                "Review systemic metabolic parameters (HbA1c, blood pressure, lipid profile).",
                "Perform routine intraocular pressure (IOP) screening per annual schedule.",
                "Reinforce importance of yearly dilated diabetic eye exams.",
            ],
            "treatment": [
                "No acute ophthalmic laser, surgical, or intravitreal intervention indicated.",
                "Continue optimal glycemic and cardiovascular risk-factor control.",
            ],
            "follow_up": "Suggested follow-up interval: 12 months for routine diabetic retinal screening.",
        },
        "patient": {
            "meaning": (
                "Good news: your AI retinal screening shows no visible signs of Diabetic Retinopathy. "
                "Diabetes has not caused detectable damage to the fine blood vessels inside your retina at this time."
            ),
            "actions": [
                "Continue scheduling your routine dilated eye examination once every 12 months.",
                "Keep a copy of this report for your primary care physician or endocrinologist.",
                "Stay consistent with prescribed diabetes medications and blood sugar targets.",
            ],
            "lifestyle": [
                "Blood Glucose: Keep HbA1c and daily glucose within your physician's target range.",
                "Blood Pressure & Diet: Follow a balanced, low-sodium meal plan rich in leafy greens.",
                "Physical Activity & Smoking: Regular walking helps retinal circulation; avoid all tobacco.",
            ],
            "eye_care": [
                "Do not skip annual exams even when vision feels completely clear.",
                "Report sudden floaters, blurry spots, or glare promptly.",
            ],
            "reassurance": "Maintain your current care routine — consistent preventive checkups are the strongest protection for lifelong vision.",
        },
    },
    "Mild_DR": {
        "doctor": {
            "condition": "Mild Non-Proliferative Diabetic Retinopathy (NPDR — ICDR Grade 1)",
            "markers": "Isolated microaneurysms detected; early microvascular permeability changes suspected.",
            "note": "Early stage non-proliferative retinal changes identified. Clinical evaluation advised.",
            "actions": [
                "Confirm with dilated stereoscopic slit-lamp biomicroscopy or high-res 45-degree fundus imaging.",
                "Order macular OCT if central retinal thickening or visual distortion is reported.",
                "Audit systemic control: HbA1c, ambulatory blood pressure, serum creatinine, and lipids.",
            ],
            "treatment": [
                "Optimize metabolic regulation (target HbA1c < 7.0% as clinically appropriate).",
                "Control arterial hypertension according to ADA / AAO clinical practice guidelines.",
                "Counsel patient on modifiable risk factors to prevent progression to moderate NPDR.",
            ],
            "follow_up": "Suggested follow-up interval: 6 to 9 months for serial retinal monitoring.",
        },
        "patient": {
            "meaning": (
                "Your AI eye scan detected mild, early changes in the tiny blood vessels of the retina (Mild NPDR). "
                "At this initial stage, vision is typically unaffected, making early follow-up very effective."
            ),
            "actions": [
                "Schedule a follow-up visit with your ophthalmologist or optometrist for confirmation.",
                "Share this report with your primary doctor so blood sugar and blood pressure plans can be reviewed.",
                "Monitor vision closely and keep scheduled follow-up exams every 6–9 months.",
            ],
            "lifestyle": [
                "Blood Sugar Stability: Small sustained improvements in glucose strongly slow retinal changes.",
                "Blood Pressure Care: Managing hypertension reduces leakage in delicate retinal capillaries.",
                "Nutrition & Habits: Prioritize fiber, green vegetables, hydration, and avoid tobacco.",
            ],
            "eye_care": [
                "Attend follow-ups consistently even without visual symptoms.",
                "Inform your eye doctor promptly if you notice new floaters, blurriness, or dark spots.",
            ],
            "reassurance": "These early changes are manageable — timely follow-up and steady metabolic care protect your sight effectively.",
        },
    },
    "Moderate_DR": {
        "doctor": {
            "condition": "Moderate Non-Proliferative Diabetic Retinopathy (NPDR — ICDR Grade 2)",
            "markers": "Multiple microaneurysms, dot-blot intraretinal hemorrhages, and early exudative changes across quadrants.",
            "note": "Elevated risk of progression toward vision-threatening DR / DME. Close specialist observation warranted.",
            "actions": [
                "Refer for specialist ophthalmology evaluation within 2–4 weeks.",
                "Perform Spectral-Domain OCT to screen for Diabetic Macular Edema (DME).",
                "Consider wide-field fundus photography or Fluorescein Angiography (FA) for capillary non-perfusion assessment.",
            ],
            "treatment": [
                "Intensify systemic diabetes, hypertension, and lipid management alongside endocrinology.",
                "Evaluate eligibility for intravitreal Anti-VEGF therapy if center-involving DME is detected.",
                "Monitor closely for venous beading or intraretinal microvascular abnormalities (IRMA).",
            ],
            "follow_up": "Suggested follow-up interval: 3 to 4 months (or sooner per retina specialist guidance).",
        },
        "patient": {
            "meaning": (
                "Your AI scan shows Moderate Diabetic Retinopathy. Diabetes is affecting retinal blood vessels "
                "more noticeably, so prompt consultation with an eye specialist is important."
            ),
            "actions": [
                "Book an appointment with an ophthalmologist within the next few weeks.",
                "Review this report promptly with your diabetes care doctor.",
                "Ask your eye specialist whether a detailed OCT retinal thickness scan is needed.",
            ],
            "lifestyle": [
                "Medical Coordination: Follow prescribed blood sugar, blood pressure, and cholesterol adjustments closely.",
                "Daily Monitoring: Track blood glucose and pressure regularly; reduce excess salt and refined sugars.",
            ],
            "eye_care": [
                "Never delay follow-up appointments.",
                "Seek prompt care if straight lines appear wavy or central reading vision blurs.",
            ],
            "reassurance": "Modern retinal monitoring and treatments work very well when started on time — scheduling your specialist exam is the right step.",
        },
    },
    "Severe_DR": {
        "doctor": {
            "condition": "Severe NPDR / Proliferative Diabetic Retinopathy (High-Risk DR — ICDR Grade 3–4)",
            "markers": "Extensive multi-quadrant hemorrhages, hard exudates, cotton-wool spots, and/or neovascularization patterns.",
            "note": "HIGH PRIORITY CLINICAL ALERT: Critical risk of Diabetic Macular Edema, vitreous hemorrhage, or tractional detachment.",
            "actions": [
                "Immediate / urgent referral to a Vitreoretinal Specialist.",
                "High-resolution Macular OCT and OCT-Angiography (OCT-A) upon presentation.",
                "Wide-field Fluorescein Angiography as clinically indicated to quantify retinal ischemia.",
            ],
            "treatment": [
                "Evaluate promptly for Panretinal Photocoagulation (PRP) laser photocoagulation.",
                "Assess immediate initiation of intravitreal Anti-VEGF therapy.",
                "Coordinate urgent systemic optimization of glycemic, hypertensive, and renal status.",
            ],
            "follow_up": "Suggested follow-up interval: Immediate / within 1–2 weeks via Vitreoretinal Clinic.",
        },
        "patient": {
            "meaning": (
                "URGENT NOTICE: The AI scan detected severe changes in the blood vessels of your retina. "
                "Prompt care from a Retina Specialist is essential to protect your eyesight."
            ),
            "actions": [
                "Contact an Ophthalmologist / Retina Specialist as soon as possible (priority appointment).",
                "Bring this report and your current medication list directly to your clinic visit.",
                "Avoid strenuous heavy lifting or high-strain activities until evaluated by your specialist.",
            ],
            "lifestyle": [
                "Immediate Coordination: Work closely with your medical team to stabilize blood pressure and blood sugar.",
                "Support: Consider having a family member accompany you to your specialist examination.",
            ],
            "eye_care": [
                "Seek urgent care without delay, even if your central eyesight currently feels acceptable.",
                "Be prepared for a comprehensive dilated retinal examination and OCT scan.",
            ],
            "reassurance": "Effective specialist treatments such as laser therapy and targeted eye medications are available — taking prompt action now makes all the difference.",
        },
    },
}


STAGE_KEY_MAP = {
    "No_DR": "No_DR",
    "0": "No_DR",
    "Mild": "Mild_DR",
    "Mild_DR": "Mild_DR",
    "1": "Mild_DR",
    "Moderate": "Moderate_DR",
    "Moderate_DR": "Moderate_DR",
    "2": "Moderate_DR",
    "Severe": "Severe_DR",
    "Severe_DR": "Severe_DR",
    "3": "Severe_DR",
    "Proliferative_DR": "Severe_DR",
    "PDR": "Severe_DR",
    "4": "Severe_DR",
}


def _find_logo_bytes():
    """Return official RetinaCore logo PNG flattened onto clean white RGB background."""
    for candidate in LOGO_CANDIDATES:
        if os.path.exists(candidate):
            try:
                with Image.open(candidate) as im:
                    if im.mode in ("RGBA", "LA", "P"):
                        rgba = im.convert("RGBA")
                        bg = Image.new("RGB", rgba.size, (255, 255, 255))
                        bg.paste(rgba, mask=rgba.split()[3])
                        bg.thumbnail((680, 260))
                        out = io.BytesIO()
                        bg.save(out, format="PNG")
                        return out.getvalue()
                    rgb_logo = im.convert("RGB")
                    rgb_logo.thumbnail((680, 260))
                    out = io.BytesIO()
                    rgb_logo.save(out, format="PNG")
                    return out.getvalue()
            except Exception:
                pass
    return None


def _decode_image_bytes(b64_str=None, disk_path=None):
    """Load and normalize an image (from base64 string or disk path) to clean RGB JPEG bytes."""
    raw = None
    if b64_str:
        clean = b64_str.split(",")[-1].strip()
        try:
            raw = base64.b64decode(clean)
        except Exception:
            raw = None
    if raw is None and disk_path and os.path.exists(disk_path):
        try:
            with open(disk_path, "rb") as f:
                raw = f.read()
        except OSError:
            raw = None
    if not raw:
        return None
    try:
        with Image.open(io.BytesIO(raw)) as im:
            rgb = im.convert("RGB")
            rgb.thumbnail((900, 900))
            out = io.BytesIO()
            rgb.save(out, format="JPEG", quality=92)
            return out.getvalue()
    except Exception:
        return None


def _normalize_payload(payload, upload_folder=None):
    """Extract standardized report fields from single-scan UI payload or saved database record."""
    patient = payload.get("patient") or {}
    user = payload.get("user") or {}
    classification = payload.get("classification") or {}
    segmentation = payload.get("segmentation") or {}
    diagnosis = payload.get("diagnosis") or {}
    quality = payload.get("quality") or {}
    saved_case = payload.get("savedCase") or {}

    label = classification.get("label") or payload.get("label") or "No_DR"
    verdict = classification.get("verdict") or payload.get("verdict") or label.replace("_", " ")
    is_dr = classification.get("is_diabetic_retinopathy")
    if is_dr is None:
        is_dr = label != "No_DR"
    dr_binary = classification.get("dr_binary") or ("YES" if is_dr else "NO")
    dr_summary = classification.get("dr_binary_summary") or (
        f"YES — Diabetic Retinopathy Detected ({verdict})"
        if is_dr
        else "NO — No Diabetic Retinopathy Detected (Healthy Retina)"
    )

    confidence_raw = float(classification.get("confidence") or payload.get("confidence") or 0.0)
    confidence_pct = round(confidence_raw * 100.0, 1) if confidence_raw <= 1.0 else round(confidence_raw, 1)
    consensus = classification.get("consensus") or payload.get("consensus") or "Dual-RGB Ensemble"
    models = classification.get("models") or payload.get("models") or []
    probabilities = classification.get("probabilities") or {}

    seg_metrics = segmentation.get("metrics") or {}
    vessel_density = seg_metrics.get("vessel_density_pct")
    if vessel_density is None:
        vessel_density = payload.get("vessel_density_pct")
    seg_engine = seg_metrics.get("engine") or payload.get("seg_engine") or "Attention-UNet"

    q_score = quality.get("quality_score")
    if q_score is None:
        q_score = payload.get("quality_score")

    image_id = payload.get("image_id") or payload.get("imageId")
    orig_disk = os.path.join(upload_folder, image_id) if (upload_folder and image_id) else None
    ovl_disk = os.path.join(upload_folder, f"overlay_{image_id}") if (upload_folder and image_id) else None

    orig_bytes = _decode_image_bytes(segmentation.get("original") or payload.get("image_base64"), orig_disk)
    seg_bytes = _decode_image_bytes(
        segmentation.get("overlay") or segmentation.get("mask") or payload.get("overlay_base64"),
        ovl_disk,
    )
    gradcam_bytes = _decode_image_bytes(classification.get("gradcam") or diagnosis.get("gradcam"))

    template_key = STAGE_KEY_MAP.get(label, "No_DR")
    template = CLINICAL_TEMPLATES[template_key]

    report_type = (payload.get("report_type") or "doctor").strip().lower()
    if report_type not in ("doctor", "patient", "combined"):
        report_type = "doctor"

    return {
        "report_type": report_type,
        "case_code": saved_case.get("case_code") or payload.get("case_code") or f"RC-{datetime.now().strftime('%y%m%d%H%M')}",
        "generated_at": payload.get("generated_at") or datetime.now().strftime("%d %b %Y, %I:%M %p"),
        "clinician_name": user.get("name") or payload.get("clinician_name") or "Demo Clinician",
        "clinician_email": user.get("email") or payload.get("clinician_email") or "clinician@retinacore.clinical",
        "patient_name": patient.get("patient_name") or payload.get("patient_name") or "Clinical Patient",
        "patient_id": patient.get("patient_id") or payload.get("patient_id") or "N/A",
        "patient_age": str(patient.get("patient_age") or payload.get("patient_age") or "—"),
        "eye_side": patient.get("eye_side") or payload.get("eye_side") or "OD",
        "label": label,
        "verdict": verdict,
        "is_dr": is_dr,
        "dr_binary": dr_binary,
        "dr_summary": dr_summary,
        "confidence_pct": confidence_pct,
        "consensus": consensus,
        "models": models,
        "probabilities": probabilities,
        "vessel_density": vessel_density,
        "seg_engine": seg_engine,
        "quality_score": q_score,
        "notes": (payload.get("notes") or "").strip(),
        "images": [
            ("Fig 1. Source Retinal Fundus", orig_bytes),
            (f"Fig 2. Vessel Map ({seg_engine})", seg_bytes),
            ("Fig 3. Grad-CAM Lesion Heatmap", gradcam_bytes),
        ],
        "doctor": template["doctor"],
        "patient_guide": template["patient"],
    }


def _fit_dims_mm(img_bytes, max_w_mm, max_h_mm):
    """Compute fitted (width_mm, height_mm) preserving image aspect ratio."""
    with Image.open(io.BytesIO(img_bytes)) as im:
        iw, ih = im.size
    ratio = min(max_w_mm / float(iw), max_h_mm / float(ih))
    return iw * ratio, ih * ratio


def _rl_fit_image(img_bytes, max_w, max_h):
    """Return a ReportLab Image scaled cleanly to fit within (max_w, max_h) preserving aspect ratio."""
    w_pt, h_pt = _fit_dims_mm(img_bytes, max_w, max_h)
    return RLImage(io.BytesIO(img_bytes), width=w_pt, height=h_pt)


def _pdf_page_furniture(canvas_obj, doc, case_code, generated_at):
    """Draw official hospital footer & page numbering on every A4 PDF page."""
    canvas_obj.saveState()
    page_w, _ = A4
    canvas_obj.setStrokeColor(colors.HexColor(BORDER_HEX))
    canvas_obj.setLineWidth(0.75)
    canvas_obj.line(16 * mm, 13.5 * mm, page_w - 16 * mm, 13.5 * mm)

    canvas_obj.setFont("Helvetica", 8)
    canvas_obj.setFillColor(colors.HexColor(SLATE_MUTED_HEX))
    canvas_obj.drawString(16 * mm, 9.5 * mm, f"RetinaCore Clinical Systems  |  Ref: {case_code}  |  Generated: {generated_at}")
    canvas_obj.drawRightString(page_w - 16 * mm, 9.5 * mm, f"Page {canvas_obj.getPageNumber()}")
    canvas_obj.restoreState()


def generate_pdf_report(payload, upload_folder=None):
    """Build an official A4 clinical ophthalmology diagnostic report as PDF bytes."""
    ctx = _normalize_payload(payload, upload_folder=upload_folder)
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=12 * mm,
        bottomMargin=17 * mm,
        title=f"RetinaCore Diagnostic Report - {ctx['case_code']}",
        author="RetinaCore Clinical Systems",
    )

    styles = getSampleStyleSheet()
    s_title = ParagraphStyle("RCTitle", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=12.5, leading=14.5, textColor=colors.HexColor(NAVY_INK_HEX), alignment=TA_RIGHT)
    s_sub = ParagraphStyle("RCSub", parent=styles["Normal"], fontName="Helvetica", fontSize=8, leading=10, textColor=colors.HexColor(SLATE_MUTED_HEX), alignment=TA_RIGHT)
    s_sec = ParagraphStyle("RCSec", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=9.4, leading=11.8, textColor=colors.HexColor(ROYAL_BLUE_HEX), spaceBefore=3, spaceAfter=1.5)
    s_body = ParagraphStyle("RCBody", parent=styles["Normal"], fontName="Helvetica", fontSize=8.4, leading=10.8, textColor=colors.HexColor(NAVY_INK_HEX))
    s_small = ParagraphStyle("RCSmall", parent=styles["Normal"], fontName="Helvetica", fontSize=7.6, leading=9.8, textColor=colors.HexColor(SLATE_MUTED_HEX))
    s_lbl = ParagraphStyle("RCLbl", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=7.4, leading=9.5, textColor=colors.HexColor(SLATE_MUTED_HEX))
    s_val = ParagraphStyle("RCVal", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=8.4, leading=10.5, textColor=colors.HexColor(NAVY_INK_HEX))
    s_cap = ParagraphStyle("RCCap", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=7.4, leading=9.2, textColor=colors.HexColor(SLATE_MUTED_HEX), alignment=TA_CENTER)
    s_bullet = ParagraphStyle("RCBul", parent=s_body, leftIndent=9, firstLineIndent=-7, spaceAfter=1)

    avail_w = A4[0] - 32 * mm
    story = []

    # 1. Official Hospital / Clinical Letterhead
    logo_bytes = _find_logo_bytes()
    left_cell = _rl_fit_image(logo_bytes, 52 * mm, 16 * mm) if logo_bytes else Paragraph("<b>RetinaCore Clinical</b>", s_sec)
    edition_label = {
        "doctor": "Physician Clinical Diagnostic Edition",
        "patient": "Patient Screening Guidance Edition",
        "combined": "Complete Clinical & Patient Summary Edition",
    }[ctx["report_type"]]
    right_cell = [
        Paragraph("OPHTHALMOLOGY RETINAL SCREENING REPORT", s_title),
        Paragraph(f"{edition_label}  |  ICDR Multi-Model AI Pipeline", s_sub),
        Paragraph(f"<b>Case Ref:</b> {xml_escape(ctx['case_code'])}   &nbsp;|&nbsp;   <b>Date:</b> {xml_escape(ctx['generated_at'])}", s_sub),
    ]
    hdr_table = Table([[left_cell, right_cell]], colWidths=[58 * mm, avail_w - 58 * mm])
    hdr_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(hdr_table)
    story.append(HRFlowable(width="100%", thickness=1.8, color=colors.HexColor(ROYAL_BLUE_HEX), spaceAfter=5))

    # 2. Structured Patient & Exam Demographics Table
    demo_rows = [
        [
            Paragraph("PATIENT NAME", s_lbl), Paragraph(xml_escape(ctx["patient_name"]), s_val),
            Paragraph("PATIENT ID / MRN", s_lbl), Paragraph(xml_escape(ctx["patient_id"]), s_val),
        ],
        [
            Paragraph("AGE / EYE SIDE", s_lbl), Paragraph(xml_escape(f"{ctx['patient_age']} yrs  /  {ctx['eye_side']}"), s_val),
            Paragraph("EXAMINING CLINICIAN", s_lbl), Paragraph(xml_escape(f"{ctx['clinician_name']} ({ctx['clinician_email']})"), s_val),
        ],
        [
            Paragraph("FUNDUS QUALITY", s_lbl),
            Paragraph(xml_escape(f"{ctx['quality_score']}/100 (Gatekeeper Verified)" if ctx["quality_score"] is not None else "Gatekeeper Verified"), s_val),
            Paragraph("SEGMENTATION ENGINE", s_lbl),
            Paragraph(xml_escape(f"{ctx['seg_engine']} (Density: {ctx['vessel_density']}%)" if ctx["vessel_density"] is not None else ctx["seg_engine"]), s_val),
        ],
    ]
    cw = [33 * mm, (avail_w / 2.0) - 33 * mm, 35 * mm, (avail_w / 2.0) - 35 * mm]
    demo_tbl = Table(demo_rows, colWidths=cw)
    demo_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor(LIGHT_BG_HEX)),
        ("BACKGROUND", (2, 0), (2, -1), colors.HexColor(LIGHT_BG_HEX)),
        ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor(BORDER_HEX)),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 3.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(demo_tbl)
    story.append(Spacer(1, 5))

    # 3. Formal Binary Screening Verdict Banner
    v_bg = colors.HexColor(WARN_BG_HEX if ctx["is_dr"] else PASS_BG_HEX)
    v_acc = colors.HexColor(WARN_ACCENT_HEX if ctx["is_dr"] else PASS_ACCENT_HEX)
    s_verdict = ParagraphStyle("RCVerd", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=11, leading=14, textColor=v_acc)
    s_vpill = ParagraphStyle("RCVPill", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=10, leading=13, textColor=colors.white, alignment=TA_CENTER)

    verdict_tbl = Table(
        [[
            [
                Paragraph("FINAL SCREENING VERDICT  (IS DIABETIC RETINOPATHY PRESENT?)", s_lbl),
                Paragraph(xml_escape(ctx["dr_summary"]), s_verdict),
            ],
            Paragraph(f"DR: {xml_escape(str(ctx['dr_binary']))}<br/>{ctx['confidence_pct']}% Conf.", s_vpill),
        ]],
        colWidths=[avail_w - 36 * mm, 36 * mm],
    )
    verdict_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, 0), v_bg),
        ("BACKGROUND", (1, 0), (1, 0), v_acc),
        ("BOX", (0, 0), (-1, -1), 1.0, v_acc),
        ("LINEBEFORE", (0, 0), (0, 0), 4.0, v_acc),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(verdict_tbl)
    story.append(Spacer(1, 3.5))

    # 4. Side-by-Side Retinal Evidence Figures
    valid_imgs = [(cap, b) for cap, b in ctx["images"] if b]
    if valid_imgs:
        story.append(Paragraph("RETINAL IMAGING &amp; EXPLAINABILITY EVIDENCE", s_sec))
        col_w = avail_w / len(valid_imgs)
        cells = []
        caps = []
        for cap, img_bytes in valid_imgs:
            cells.append(_rl_fit_image(img_bytes, col_w - 8 * mm, 27 * mm))
            caps.append(Paragraph(cap, s_cap))
        fig_tbl = Table([cells, caps], colWidths=[col_w] * len(valid_imgs))
        fig_tbl.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor(BORDER_HEX)),
            ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor(LIGHT_BG_HEX)),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ]))
        story.append(fig_tbl)
        story.append(Spacer(1, 3.5))

    # 5. Model Breakdown Table (Doctor or Combined)
    if ctx["report_type"] in ("doctor", "combined") and ctx["models"]:
        story.append(Paragraph("MULTI-MODEL ENSEMBLE TELEMETRY", s_sec))
        m_rows = [[
            Paragraph("AI BACKBONE", s_lbl),
            Paragraph("WEIGHT", s_lbl),
            Paragraph("PREDICTED STAGE", s_lbl),
            Paragraph("CONFIDENCE", s_lbl),
        ]]
        for m in ctx["models"]:
            m_conf = round(float(m.get("confidence", 0)) * 100.0, 1)
            m_rows.append([
                Paragraph(xml_escape(str(m.get("name", "Model"))), s_body),
                Paragraph(f"{int(round(float(m.get('weight', 0.5)) * 100))}%", s_body),
                Paragraph(xml_escape(str(m.get("predicted_class", "")).replace("_", " ")), s_body),
                Paragraph(f"{m_conf}%", s_val),
            ])
        m_tbl = Table(m_rows, colWidths=[62 * mm, 24 * mm, avail_w - 114 * mm, 28 * mm], repeatRows=1)
        m_tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(LIGHT_BG_HEX)),
            ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor(BORDER_HEX)),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(m_tbl)
        story.append(Spacer(1, 4))

    # 6. Clinical / Patient Recommendations
    def _add_bullets(heading, items):
        block = [Paragraph(heading, s_sec)]
        for it in items:
            if isinstance(it, tuple):
                b_lbl, rest = it
                p_txt = f"&bull;&nbsp; <b>{xml_escape(b_lbl)}</b> {xml_escape(rest)}"
            else:
                p_txt = f"&bull;&nbsp; {xml_escape(str(it))}"
            block.append(Paragraph(p_txt, s_bullet))
        block.append(Spacer(1, 2))
        story.append(KeepTogether(block))

    if ctx["report_type"] in ("doctor", "combined"):
        d = ctx["doctor"]
        _add_bullets(
            "1. CLINICAL ASSESSMENT SUMMARY",
            [
                ("Detected Classification:", d["condition"]),
                ("Retinal Findings:", d["markers"]),
                ("Specialist Note:", d["note"]),
            ],
        )
        _add_bullets("2. RECOMMENDED DIAGNOSTIC ACTIONS", d["actions"])
        _add_bullets("3. TREATMENT &amp; MANAGEMENT PLAN", d["treatment"])
        _add_bullets(
            "4. FOLLOW-UP SCHEDULE",
            [d["follow_up"], "Shorten review interval if glycemic, hypertensive, or renal control deteriorates."],
        )

    if ctx["report_type"] == "combined":
        story.append(PageBreak())

    if ctx["report_type"] in ("patient", "combined"):
        pg = ctx["patient_guide"]
        prefix = "PATIENT GUIDANCE: " if ctx["report_type"] == "combined" else ""
        _add_bullets(f"{prefix}1. WHAT YOUR SCREENING RESULT MEANS", [pg["meaning"]])
        _add_bullets(f"{prefix}2. RECOMMENDED NEXT STEPS", pg["actions"])
        _add_bullets(f"{prefix}3. DAILY HEALTH &amp; LIFESTYLE CARE", pg["lifestyle"])
        _add_bullets(f"{prefix}4. ONGOING EYE CARE TIPS", pg["eye_care"] + [pg["reassurance"]])

    if ctx["notes"]:
        _add_bullets("ATTENDING CLINICIAN REMARKS", [ctx["notes"]])

    # 7. Sign-Off & Mandatory Clinical Disclaimer
    story.append(Spacer(1, 4))
    sign_tbl = Table(
        [[
            Paragraph(
                f"<b>Automated Screening System:</b> RetinaCore Multi-Model AI<br/>"
                f"<b>Consensus:</b> {xml_escape(str(ctx['consensus']))}",
                s_small,
            ),
            Paragraph(
                f"<b>Clinician Verification / Signature:</b><br/>"
                f"_____________________________________<br/>"
                f"{xml_escape(ctx['clinician_name'])}  ({xml_escape(ctx['clinician_email'])})",
                s_small,
            ),
        ]],
        colWidths=[avail_w * 0.48, avail_w * 0.52],
    )
    sign_tbl.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.7, colors.HexColor(BORDER_HEX)),
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(LIGHT_BG_HEX)),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(KeepTogether([
        sign_tbl,
        Spacer(1, 4),
        Paragraph(
            "<b>CLINICAL DISCLAIMER:</b> This document is generated by an AI-assisted clinical decision support "
            "system and must be reviewed and signed by a qualified ophthalmologist before final medical diagnosis or treatment.",
            s_small,
        ),
    ]))

    doc.build(
        story,
        onFirstPage=lambda c, d_obj: _pdf_page_furniture(c, d_obj, ctx["case_code"], ctx["generated_at"]),
        onLaterPages=lambda c, d_obj: _pdf_page_furniture(c, d_obj, ctx["case_code"], ctx["generated_at"]),
    )
    return buf.getvalue()


def _set_cell_shading(cell, hex_color):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color.lstrip("#")}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def _set_cell_margins(cell, top=80, bottom=80, left=110, right=110):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = OxmlElement("w:tcMar")
    for side, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tc_mar.append(node)
    tc_pr.append(tc_mar)


def _set_table_borders(table, color="CBD5E1", sz="4"):
    tbl_pr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f"</w:tblBorders>"
    )
    tbl_pr.append(borders)


def _add_docx_heading(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(9)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    r.bold = True
    r.font.name = "Calibri"
    r.font.size = Pt(11)
    r.font.color.rgb = RGBColor(0x00, 0x41, 0xCA)


def generate_docx_report(payload, upload_folder=None):
    """Build an official editable A4 Word (.docx) clinical diagnostic report."""
    ctx = _normalize_payload(payload, upload_folder=upload_folder)
    doc = Document()

    for sec in doc.sections:
        sec.page_width = Mm(210)
        sec.page_height = Mm(297)
        sec.top_margin = Mm(15)
        sec.bottom_margin = Mm(18)
        sec.left_margin = Mm(18)
        sec.right_margin = Mm(18)
        ftr_p = sec.footer.paragraphs[0]
        ftr_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        ftr_r = ftr_p.add_run(f"RetinaCore Clinical Systems  |  Ref: {ctx['case_code']}  |  Generated: {ctx['generated_at']}")
        ftr_r.font.name = "Calibri"
        ftr_r.font.size = Pt(8.5)
        ftr_r.font.color.rgb = RGBColor(0x47, 0x55, 0x69)

    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Calibri"
    normal_style.font.size = Pt(10)
    normal_style.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)

    # 1. Official Letterhead Table
    hdr_tbl = doc.add_table(rows=1, cols=2)
    hdr_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr_tbl.autofit = False
    c_left, c_right = hdr_tbl.rows[0].cells
    c_left.width = Mm(58)
    c_right.width = Mm(116)
    c_left.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    c_right.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

    logo_bytes = _find_logo_bytes()
    p_logo = c_left.paragraphs[0]
    p_logo.paragraph_format.space_after = Pt(0)
    if logo_bytes:
        p_logo.add_run().add_picture(io.BytesIO(logo_bytes), width=Mm(48))
    else:
        r_l = p_logo.add_run("RetinaCore Clinical")
        r_l.bold = True
        r_l.font.size = Pt(14)

    edition_label = {
        "doctor": "Physician Clinical Diagnostic Edition",
        "patient": "Patient Screening Guidance Edition",
        "combined": "Complete Clinical & Patient Summary Edition",
    }[ctx["report_type"]]
    p_rt = c_right.paragraphs[0]
    p_rt.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_rt.paragraph_format.space_after = Pt(2)
    r1 = p_rt.add_run("OPHTHALMOLOGY RETINAL SCREENING REPORT\n")
    r1.bold = True
    r1.font.size = Pt(12.5)
    r1.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)
    r2 = p_rt.add_run(f"{edition_label}  |  Case Ref: {ctx['case_code']}\nDate: {ctx['generated_at']}")
    r2.font.size = Pt(8.5)
    r2.font.color.rgb = RGBColor(0x47, 0x55, 0x69)

    rule_p = doc.add_paragraph()
    rule_p.paragraph_format.space_before = Pt(2)
    rule_p.paragraph_format.space_after = Pt(6)
    pBdr = parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="16" w:space="1" w:color="0041CA"/></w:pBdr>')
    rule_p._p.get_or_add_pPr().append(pBdr)

    # 2. Structured Demographics Grid
    demo_tbl = doc.add_table(rows=3, cols=4)
    demo_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    demo_tbl.autofit = False
    _set_table_borders(demo_tbl, "CBD5E1", "4")
    demo_data = [
        ("PATIENT NAME", ctx["patient_name"], "PATIENT ID / MRN", ctx["patient_id"]),
        ("AGE / EYE SIDE", f"{ctx['patient_age']} yrs  /  {ctx['eye_side']}", "EXAMINING CLINICIAN", f"{ctx['clinician_name']} ({ctx['clinician_email']})"),
        (
            "FUNDUS QUALITY",
            f"{ctx['quality_score']}/100 (Gatekeeper Verified)" if ctx["quality_score"] is not None else "Gatekeeper Verified",
            "SEGMENTATION",
            f"{ctx['seg_engine']} (Density: {ctx['vessel_density']}%)" if ctx["vessel_density"] is not None else ctx["seg_engine"],
        ),
    ]
    col_widths = [Mm(33), Mm(54), Mm(35), Mm(52)]
    for r_idx, row_vals in enumerate(demo_data):
        for c_idx, val in enumerate(row_vals):
            cell = demo_tbl.rows[r_idx].cells[c_idx]
            cell.width = col_widths[c_idx]
            _set_cell_margins(cell, 70, 70, 100, 100)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            run = p.add_run(val)
            if c_idx in (0, 2):
                _set_cell_shading(cell, LIGHT_BG_HEX)
                run.bold = True
                run.font.size = Pt(8)
                run.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
            else:
                run.bold = True
                run.font.size = Pt(9.2)

    doc.add_paragraph().paragraph_format.space_after = Pt(2)

    # 3. Diagnostic Verdict Highlight Box
    v_tbl = doc.add_table(rows=1, cols=2)
    v_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    v_tbl.autofit = False
    v_accent_hex = WARN_ACCENT_HEX if ctx["is_dr"] else PASS_ACCENT_HEX
    v_bg_hex = WARN_BG_HEX if ctx["is_dr"] else PASS_BG_HEX
    _set_table_borders(v_tbl, v_accent_hex.lstrip("#"), "8")

    vc0, vc1 = v_tbl.rows[0].cells
    vc0.width = Mm(138)
    vc1.width = Mm(36)
    vc0.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    vc1.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    _set_cell_shading(vc0, v_bg_hex)
    _set_cell_shading(vc1, v_accent_hex)
    _set_cell_margins(vc0, 100, 100, 130, 110)
    _set_cell_margins(vc1, 100, 100, 90, 90)

    vp0 = vc0.paragraphs[0]
    vp0.paragraph_format.space_after = Pt(0)
    rlbl = vp0.add_run("FINAL SCREENING VERDICT (IS DIABETIC RETINOPATHY PRESENT?)\n")
    rlbl.bold = True
    rlbl.font.size = Pt(8)
    rlbl.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
    rver = vp0.add_run(ctx["dr_summary"])
    rver.bold = True
    rver.font.size = Pt(11.5)
    rver.font.color.rgb = RGBColor(0xDC, 0x26, 0x26) if ctx["is_dr"] else RGBColor(0x05, 0x96, 0x69)

    vp1 = vc1.paragraphs[0]
    vp1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    vp1.paragraph_format.space_after = Pt(0)
    rpill = vp1.add_run(f"DR: {ctx['dr_binary']}\n{ctx['confidence_pct']}% Conf.")
    rpill.bold = True
    rpill.font.size = Pt(10)
    rpill.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

    # 4. Visual Retinal Imaging Figures Strip
    valid_imgs = [(cap, b) for cap, b in ctx["images"] if b]
    if valid_imgs:
        _add_docx_heading(doc, "RETINAL IMAGING & EXPLAINABILITY EVIDENCE")
        ftbl = doc.add_table(rows=2, cols=len(valid_imgs))
        ftbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        ftbl.autofit = False
        _set_table_borders(ftbl, "CBD5E1", "4")
        col_mm = 174.0 / len(valid_imgs)
        for idx, (cap, img_bytes) in enumerate(valid_imgs):
            c_img = ftbl.rows[0].cells[idx]
            c_cap = ftbl.rows[1].cells[idx]
            c_img.width = Mm(col_mm)
            c_cap.width = Mm(col_mm)
            _set_cell_margins(c_img, 70, 70, 70, 70)
            _set_cell_margins(c_cap, 55, 55, 70, 70)
            _set_cell_shading(c_cap, LIGHT_BG_HEX)
            pi = c_img.paragraphs[0]
            pi.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pi.paragraph_format.space_after = Pt(0)
            w_mm, h_mm = _fit_dims_mm(img_bytes, col_mm - 8.0, 42.0)
            pi.add_run().add_picture(io.BytesIO(img_bytes), width=Mm(w_mm), height=Mm(h_mm))
            pc = c_cap.paragraphs[0]
            pc.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pc.paragraph_format.space_after = Pt(0)
            rc = pc.add_run(cap)
            rc.bold = True
            rc.font.size = Pt(8)
            rc.font.color.rgb = RGBColor(0x47, 0x55, 0x69)

    # 5. Model Votes Table (Doctor / Combined)
    if ctx["report_type"] in ("doctor", "combined") and ctx["models"]:
        _add_docx_heading(doc, "MULTI-MODEL ENSEMBLE TELEMETRY")
        mtbl = doc.add_table(rows=1 + len(ctx["models"]), cols=4)
        mtbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        mtbl.autofit = False
        _set_table_borders(mtbl, "CBD5E1", "4")
        m_widths = [Mm(58), Mm(24), Mm(62), Mm(30)]
        headers = ["AI BACKBONE", "WEIGHT", "PREDICTED STAGE", "CONFIDENCE"]
        for ci, title in enumerate(headers):
            hc = mtbl.rows[0].cells[ci]
            hc.width = m_widths[ci]
            _set_cell_shading(hc, LIGHT_BG_HEX)
            _set_cell_margins(hc, 60, 60, 90, 90)
            hp = hc.paragraphs[0]
            hp.paragraph_format.space_after = Pt(0)
            hr = hp.add_run(title)
            hr.bold = True
            hr.font.size = Pt(8)
            hr.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
        for ri, m in enumerate(ctx["models"], start=1):
            m_conf = round(float(m.get("confidence", 0)) * 100.0, 1)
            row_vals = [
                str(m.get("name", "Model")),
                f"{int(round(float(m.get('weight', 0.5)) * 100))}%",
                str(m.get("predicted_class", "")).replace("_", " "),
                f"{m_conf}%",
            ]
            for ci, val in enumerate(row_vals):
                dc = mtbl.rows[ri].cells[ci]
                dc.width = m_widths[ci]
                _set_cell_margins(dc, 60, 60, 90, 90)
                dp = dc.paragraphs[0]
                dp.paragraph_format.space_after = Pt(0)
                dr = dp.add_run(val)
                dr.font.size = Pt(9.5)
                if ci == 3:
                    dr.bold = True

    # 6. Clinical / Patient Recommendations Sections
    def _add_bullets_docx(heading, items):
        _add_docx_heading(doc, heading)
        for item in items:
            bp = doc.add_paragraph(style="List Bullet")
            bp.paragraph_format.space_after = Pt(2)
            r = bp.add_run(item)
            r.font.size = Pt(9.8)

    if ctx["report_type"] in ("doctor", "combined"):
        d = ctx["doctor"]
        _add_bullets_docx(
            "1. CLINICAL ASSESSMENT SUMMARY",
            [
                f"Detected Classification: {d['condition']}",
                f"Retinal Findings: {d['markers']}",
                f"Specialist Note: {d['note']}",
            ],
        )
        _add_bullets_docx("2. RECOMMENDED DIAGNOSTIC ACTIONS", d["actions"])
        _add_bullets_docx("3. TREATMENT & MANAGEMENT PLAN", d["treatment"])
        _add_bullets_docx("4. FOLLOW-UP SCHEDULE", [d["follow_up"], "Shorten review interval if systemic metabolic control deteriorates."])

    if ctx["report_type"] == "combined":
        doc.add_page_break()

    if ctx["report_type"] in ("patient", "combined"):
        pg = ctx["patient_guide"]
        prefix = "PATIENT GUIDANCE: " if ctx["report_type"] == "combined" else ""
        _add_bullets_docx(f"{prefix}1. WHAT YOUR SCREENING RESULT MEANS", [pg["meaning"]])
        _add_bullets_docx(f"{prefix}2. RECOMMENDED NEXT STEPS", pg["actions"])
        _add_bullets_docx(f"{prefix}3. DAILY HEALTH & LIFESTYLE CARE", pg["lifestyle"])
        _add_bullets_docx(f"{prefix}4. ONGOING EYE CARE TIPS", pg["eye_care"] + [pg["reassurance"]])

    if ctx["notes"]:
        _add_bullets_docx("ATTENDING CLINICIAN REMARKS", [ctx["notes"]])

    # 7. Sign-Off & Clinical Disclaimer
    doc.add_paragraph().paragraph_format.space_after = Pt(4)
    stbl = doc.add_table(rows=1, cols=2)
    stbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    stbl.autofit = False
    _set_table_borders(stbl, "CBD5E1", "4")
    sc0, sc1 = stbl.rows[0].cells
    sc0.width = Mm(84)
    sc1.width = Mm(90)
    for sc in (sc0, sc1):
        _set_cell_shading(sc, LIGHT_BG_HEX)
        _set_cell_margins(sc, 85, 85, 110, 110)

    sp0 = sc0.paragraphs[0]
    sp0.paragraph_format.space_after = Pt(0)
    sp0.add_run(f"Automated System: RetinaCore Multi-Model AI\nConsensus: {ctx['consensus']}").font.size = Pt(8.8)

    sp1 = sc1.paragraphs[0]
    sp1.paragraph_format.space_after = Pt(0)
    sp1.add_run(f"Verified By / Signature: ___________________________\n{ctx['clinician_name']} ({ctx['clinician_email']})").font.size = Pt(8.8)

    dp_disc = doc.add_paragraph()
    dp_disc.paragraph_format.space_before = Pt(6)
    dr_disc = dp_disc.add_run(
        "CLINICAL DISCLAIMER: This report is an AI-assisted clinical decision support document. "
        "It must be reviewed by a qualified ophthalmologist before final clinical diagnosis or treatment."
    )
    dr_disc.font.size = Pt(8.2)
    dr_disc.font.color.rgb = RGBColor(0x47, 0x55, 0x69)

    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()
