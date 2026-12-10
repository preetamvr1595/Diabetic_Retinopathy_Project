import os
import json
import requests


def _build_case_context(analysis_data):
    if not isinstance(analysis_data, dict):
        return "No active scan context provided."

    parts = []
    patient = analysis_data.get("patient") or {}
    if patient.get("patient_name") or patient.get("patient_id"):
        parts.append(
            f"Patient: {patient.get('patient_name', 'N/A')} (ID: {patient.get('patient_id', 'N/A')}, "
            f"Age: {patient.get('patient_age', 'N/A')}, Eye: {patient.get('eye_side', 'OD')})."
        )

    quality = analysis_data.get("quality") or {}
    if quality:
        parts.append(
            f"Image Quality Score: {quality.get('quality_score', 'N/A')}/100, "
            f"Valid Fundus: {quality.get('is_valid_fundus')}, Warnings: {quality.get('warnings', [])}."
        )

    seg = analysis_data.get("segmentation") or {}
    if seg.get("metrics"):
        m = seg["metrics"]
        parts.append(
            f"Vessel Segmentation ({m.get('engine')}): Density={m.get('vessel_density_pct')}%, "
            f"Confidence={round((m.get('confidence') or 0) * 100, 1)}%."
        )

    cls_data = analysis_data.get("classification") or analysis_data.get("diagnosis") or {}
    if cls_data:
        votes = cls_data.get("models") or []
        vote_str = ", ".join(
            f"{v.get('name')}: {v.get('predicted_class')} ({round((v.get('confidence') or 0)*100, 1)}%)"
            for v in votes
        )
        parts.append(
            f"DR Verdict: {cls_data.get('label') or cls_data.get('verdict')} "
            f"(Ensemble Confidence: {round((cls_data.get('confidence') or 0)*100, 1)}%, "
            f"Consensus: {cls_data.get('consensus')}). Model Votes: [{vote_str}]."
        )

    return " ".join(parts) if parts else "No active scan uploaded yet."


def _local_grounded_reply(message, analysis_data):
    lower = (message or "").lower()
    cls_data = analysis_data.get("classification") or analysis_data.get("diagnosis") or {}
    seg = analysis_data.get("segmentation") or {}
    quality = analysis_data.get("quality") or {}
    patient = analysis_data.get("patient") or {}

    if any(k in lower for k in ("status", "diagnosis", "result", "verdict", "report")):
        if not cls_data:
            return "No active scan has been classified yet. Upload a retinal image to run the multi-model pipeline."
        label = (cls_data.get("label") or cls_data.get("verdict") or "").replace("_", " ")
        conf = round((cls_data.get("confidence") or 0) * 100, 1)
        cons = cls_data.get("consensus", "Multi-Model")
        p_info = f" for {patient.get('patient_name')} ({patient.get('eye_side', 'OD')})" if patient.get("patient_name") else ""
        return (
            f"Current case summary{p_info}: {label} with {conf}% ensemble confidence ({cons} consensus). "
            f"Remember this is AI decision support requiring ophthalmologist confirmation."
        )

    if any(k in lower for k in ("model", "ensemble", "vote", "accuracy", "kappa")):
        models = cls_data.get("models") or []
        if not models:
            return "Classification models haven't run on this case yet. Proceed to Diagnosis or Classification first."
        summary = "; ".join(
            f"{m.get('name')}: {m.get('predicted_class', '').replace('_', ' ')} ({round((m.get('confidence') or 0)*100, 1)}%)"
            for m in models
        )
        bench = (cls_data.get("benchmark_metrics") or {}).get("ensemble_rgb") or {}
        bench_note = (
            f" Held-out test benchmark: {round(bench.get('accuracy', 0)*100, 1)}% accuracy, "
            f"Quadratic Kappa {bench.get('quadratic_kappa')}."
            if bench else ""
        )
        return f"Attached model breakdown: {summary}. Consensus: {cls_data.get('consensus')}.{bench_note}"

    if any(k in lower for k in ("vessel", "segment", "density", "unet")):
        if not seg.get("metrics"):
            return "Segmentation metrics aren't available yet. Complete the Segmentation step first."
        m = seg["metrics"]
        return (
            f"Segmentation executed via {m.get('engine')}. "
            f"Retinal vessel density is {m.get('vessel_density_pct')}% with "
            f"{round((m.get('confidence') or 0)*100, 1)}% mean confidence."
        )

    if any(k in lower for k in ("quality", "blur", "exposure", "valid")):
        if not quality:
            return "Upload a retinal image to compute fundus quality metrics."
        warns = quality.get("warnings") or []
        warn_text = f" Warnings: {' '.join(warns)}" if warns else " No quality warnings flagged."
        metrics = quality.get("metrics") or {}
        return (
            f"Fundus quality score: {quality.get('quality_score')}/100 "
            f"({metrics.get('width', '?')}x{metrics.get('height', '?')}px, sharpness {metrics.get('sharpness', '?')}).{warn_text}"
        )

    if "exudate" in lower or "hemorrhage" in lower or "microaneurysm" in lower:
        return (
            "Microaneurysms and dot-blot hemorrhages appear as small dark-red spots from capillary leakage, "
            "while hard exudates are yellowish lipid deposits. The Grad-CAM map in Diagnosis highlights regions driving the model's decision."
        )

    if any(k in lower for k in ("treatment", "follow", "next", "doctor", "refer")):
        return (
            "Clinical follow-up guidance: No DR -> 12-month routine screening; Mild NPDR -> 6-9 month monitoring & glycemic/BP optimization; "
            "Moderate NPDR -> 3-4 month follow-up + OCT evaluation; Severe/Proliferative DR -> urgent vitreoretinal specialist referral (OCT, anti-VEGF, or PRP laser)."
        )

    if "dr" in lower or "retinopathy" in lower or "stage" in lower:
        return (
            "Diabetic Retinopathy (DR) is microvascular retinal damage from diabetes, staged from Stage 0 (No DR) through Stage 4 (Proliferative DR)."
        )

    return (
        "Ask me about the case 'status', 'model' votes, 'vessel' density, image 'quality', 'exudates', or 'treatment' next steps. "
        "(Tip: Set GEMINI_API_KEY or OPENAI_API_KEY in backend environment for full generative clinical Q&A.)"
    )


def generate_chat_reply(message, history=None, analysis_data=None):
    """
    Generate a clinical assistant reply using Gemini or OpenAI when configured,
    falling back seamlessly to the case-grounded local clinical engine.
    """
    analysis_data = analysis_data or {}
    context = _build_case_context(analysis_data)
    system_prompt = (
        "You are RetinaCore Clinical AI Assistant, helping clinicians and patients understand "
        "retinal fundus screening results. Be concise, accurate, empathetic, and always remind users "
        "that AI outputs are decision support and require confirmation by a licensed ophthalmologist. "
        f"Current Case Context: {context}"
    )

    gemini_key = os.environ.get("GEMINI_API_KEY")
    if gemini_key:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_key}"
            payload = {
                "contents": [
                    {"role": "user", "parts": [{"text": f"{system_prompt}\n\nUser Question: {message}"}]}
                ]
            }
            resp = requests.post(url, json=payload, timeout=20)
            if resp.ok:
                data = resp.json()
                text = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text")
                )
                if text:
                    return {"reply": text.strip(), "provider": "gemini"}
        except Exception as e:
            print(f"Gemini chat fallback triggered: {e}")

    openai_key = os.environ.get("OPENAI_API_KEY")
    if openai_key:
        try:
            msgs = [{"role": "system", "content": system_prompt}]
            if isinstance(history, list):
                for h in history[-6:]:
                    role = "assistant" if h.get("role") == "assistant" else "user"
                    if h.get("text"):
                        msgs.append({"role": role, "content": h["text"]})
            msgs.append({"role": "user", "content": message})

            resp = requests.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {openai_key}", "Content-Type": "application/json"},
                json={"model": os.environ.get("OPENAI_MODEL", "gpt-4o-mini"), "messages": msgs, "temperature": 0.3},
                timeout=20,
            )
            if resp.ok:
                text = resp.json()["choices"][0]["message"]["content"]
                if text:
                    return {"reply": text.strip(), "provider": "openai"}
        except Exception as e:
            print(f"OpenAI chat fallback triggered: {e}")

    return {"reply": _local_grounded_reply(message, analysis_data), "provider": "local-clinical-engine"}
