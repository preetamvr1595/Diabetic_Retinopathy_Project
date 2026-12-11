import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
    FiActivity,
    FiArrowRight,
    FiBarChart2,
    FiCheckCircle,
    FiCpu,
    FiDatabase,
    FiEye,
    FiFileText,
    FiLayers,
    FiShield,
    FiSliders,
    FiUploadCloud,
    FiUsers,
} from 'react-icons/fi';

const LandingPage = ({ onNavigateAuth, onDemoLogin }) => {
    const [previewTab, setPreviewTab] = useState('ensemble');

    const pipelineStages = [
        {
            num: '01',
            icon: <FiShield size={22} />,
            title: 'Retinal Fundus Gatekeeper',
            desc: 'Hybrid ImageNet embedding + optical check blocks non-retinal photos (paper, documents, external eyes) before inference.',
            accent: 'primary',
        },
        {
            num: '02',
            icon: <FiSliders size={22} />,
            title: '16-Filter Enhancement',
            desc: 'Applies spatial, frequency, and novel ACE-ME multi-scale edge fusion filters with PSNR, SSIM, MSE, and CII metrics.',
            accent: 'secondary',
        },
        {
            num: '03',
            icon: <FiEye size={22} />,
            title: 'Attention U-Net Vessels',
            desc: '32.4M-parameter neural segmentation isolates retinal vasculature, computing vessel density % and overlay maps.',
            accent: 'primary',
        },
        {
            num: '04',
            icon: <FiCpu size={22} />,
            title: '3-Model RGB Ensemble',
            desc: 'Fuses EfficientNetB0-RGB, DenseNet121-RGB, and Legacy CNN votes with LAB-CLAHE color preservation.',
            accent: 'secondary',
        },
        {
            num: '05',
            icon: <FiLayers size={22} />,
            title: 'Grad-CAM Explainability',
            desc: 'Generates spatial attention heatmaps highlighting hemorrhages and exudates alongside an unmistakable DR YES/NO verdict.',
            accent: 'primary',
        },
        {
            num: '06',
            icon: <FiFileText size={22} />,
            title: 'Dual Clinical PDF & DB',
            desc: 'Produces Doctor & Patient print-ready PDF reports and persists longitudinal records in SQLite / PostgreSQL.',
            accent: 'secondary',
        },
    ];

    const benchmarks = [
        {
            model: 'EfficientNetB0-RGB',
            acc: '93.01%',
            kappa: '0.9349',
            auc: '0.9809',
            severeRecall: '92.68%',
            note: '0 Severe cases missed as No_DR',
        },
        {
            model: 'DenseNet121-RGB',
            acc: '91.96%',
            kappa: '0.9152',
            auc: '0.9701',
            severeRecall: '90.24%',
            note: '0 Severe cases missed as No_DR',
        },
        {
            model: 'RGB Ensemble (50/50)',
            acc: '93.01%',
            kappa: '0.9340',
            auc: '0.9792',
            severeRecall: '90.24%',
            note: 'Highest Mild_DR F1 (87.34%)',
        },
        {
            model: 'Attention U-Net (Seg.)',
            acc: '92.08% Pixel',
            kappa: '69.32% Dice',
            auc: '53.05% IoU',
            severeRecall: '32.4M Params',
            note: 'Evaluated vs. OpenCV (36.42% Dice)',
        },
    ];

    return (
        <div className="min-vh-100 d-flex flex-column" style={{ background: 'var(--med-bg)' }}>
            {/* Sticky Landing Navbar */}
            <header className="med-navbar px-3 px-md-5">
                <div className="navbar-brand">
                    <div className="p-2 rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center">
                        <FiActivity className="text-primary" size={22} />
                    </div>
                    <span>
                        RETINACORE <span className="fw-light opacity-50">CLINICAL</span>
                    </span>
                </div>

                <nav className="d-none d-lg-flex align-items-center gap-4">
                    <a href="#pipeline" className="text-decoration-none small fw-bold text-muted">
                        AI Pipeline
                    </a>
                    <a href="#accuracy" className="text-decoration-none small fw-bold text-muted">
                        Benchmarks
                    </a>
                    <a href="#suite" className="text-decoration-none small fw-bold text-muted">
                        Clinic Suite
                    </a>
                    <a href="#compliance" className="text-decoration-none small fw-bold text-muted">
                        Compliance
                    </a>
                </nav>

                <div className="d-flex align-items-center gap-2">
                    <button
                        type="button"
                        className="btn-med btn-med-outline py-2 px-3 small"
                        onClick={() => onNavigateAuth('login')}
                    >
                        Clinician Sign In
                    </button>
                    <button
                        type="button"
                        className="btn-med btn-med-primary py-2 px-3 small shadow-sm"
                        onClick={onDemoLogin}
                    >
                        Launch Demo <FiArrowRight size={15} />
                    </button>
                </div>
            </header>

            {/* Hero Section */}
            <section className="py-5 px-3 px-md-5" style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)' }}>
                <div className="container" style={{ maxWidth: '1200px' }}>
                    <div className="row align-items-center g-5 py-3">
                        <div className="col-lg-6">
                            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
                                <span className="med-badge badge-blue mb-3 d-inline-flex align-items-center gap-2 px-3 py-2">
                                    <FiShield size={14} /> MULTI-MODEL OPHTHALMIC SCREENING PLATFORM
                                </span>
                                <h1 className="display-5 fw-bold text-main mb-3" style={{ lineHeight: 1.15 }}>
                                    Precision Diabetic Retinopathy Screening in Seconds.
                                </h1>
                                <p className="text-muted fs-6 mb-4" style={{ lineHeight: 1.7 }}>
                                    RetinaCore unifies an automated fundus quality gatekeeper, 16-algorithm enhancement,{' '}
                                    <strong>Attention U-Net</strong> vessel segmentation, and a{' '}
                                    <strong>3-model RGB classification ensemble</strong> with Grad-CAM heatmaps — turning raw fundus photos into clear{' '}
                                    <strong>DR: YES / NO</strong> clinical reports.
                                </p>

                                <div className="d-flex flex-wrap gap-3 mb-4">
                                    <button
                                        type="button"
                                        className="btn-med btn-med-primary py-3 px-4 shadow-sm"
                                        onClick={onDemoLogin}
                                    >
                                        Start Free Clinical Demo <FiArrowRight size={18} />
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-med btn-med-outline py-3 px-4 bg-white"
                                        onClick={() => onNavigateAuth('signup')}
                                    >
                                        Create Clinic Account
                                    </button>
                                </div>

                                <div className="row g-3 pt-2">
                                    <div className="col-6 col-sm-3">
                                        <div className="p-3 bg-white rounded-3 border shadow-sm text-center">
                                            <div className="h4 fw-bold text-primary mb-0">93.01%</div>
                                            <div className="smaller text-muted fw-bold" style={{ fontSize: '10px' }}>UNSEEN TEST ACC</div>
                                        </div>
                                    </div>
                                    <div className="col-6 col-sm-3">
                                        <div className="p-3 bg-white rounded-3 border shadow-sm text-center">
                                            <div className="h4 fw-bold text-primary mb-0">0.9809</div>
                                            <div className="smaller text-muted fw-bold" style={{ fontSize: '10px' }}>MACRO ROC-AUC</div>
                                        </div>
                                    </div>
                                    <div className="col-6 col-sm-3">
                                        <div className="p-3 bg-white rounded-3 border shadow-sm text-center">
                                            <div className="h4 fw-bold text-main mb-0">92.68%</div>
                                            <div className="smaller text-muted fw-bold" style={{ fontSize: '10px' }}>SEVERE DR RECALL</div>
                                        </div>
                                    </div>
                                    <div className="col-6 col-sm-3">
                                        <div className="p-3 bg-white rounded-3 border shadow-sm text-center">
                                            <div className="h4 fw-bold text-main mb-0">5 Models</div>
                                            <div className="smaller text-muted fw-bold" style={{ fontSize: '10px' }}>ACTIVE PIPELINE</div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>

                        {/* Interactive Clinical Preview Card */}
                        <div className="col-lg-6">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.97 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.5 }}
                                className="med-card med-card-blue p-4 shadow-lg border-0"
                                style={{ borderRadius: 'var(--radius-lg)' }}
                            >
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <span className="small fw-bold text-muted">LIVE CLINICAL OUTPUT PREVIEW</span>
                                    <div className="d-flex gap-1 bg-white p-1 rounded-pill border">
                                        {[
                                            { id: 'ensemble', label: 'Verdict' },
                                            { id: 'vessels', label: 'Vessels' },
                                            { id: 'gate', label: 'Gatekeeper' },
                                        ].map((t) => (
                                            <button
                                                key={t.id}
                                                type="button"
                                                onClick={() => setPreviewTab(t.id)}
                                                className={`btn btn-sm rounded-pill px-3 py-1 fw-bold ${previewTab === t.id ? 'btn-primary' : 'text-muted'}`}
                                                style={{ fontSize: '11px' }}
                                            >
                                                {t.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {previewTab === 'ensemble' && (
                                    <div className="bg-white rounded-4 p-4 border shadow-sm">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <div>
                                                <div className="smaller text-muted fw-bold">BINARY SCREENING VERDICT</div>
                                                <div className="h5 fw-bold text-danger mb-0">DR: YES — Severe / PDR Stage</div>
                                            </div>
                                            <span className="badge bg-danger rounded-pill px-3 py-2">99.4% Conf</span>
                                        </div>
                                        <div className="d-flex flex-column gap-2 mb-3">
                                            {[
                                                { name: 'EfficientNetB0-RGB (w=0.45)', vote: 'Severe DR', conf: '99.8%' },
                                                { name: 'DenseNet121-RGB (w=0.45)', vote: 'Severe DR', conf: '99.5%' },
                                                { name: 'Legacy-CNN-Gray (w=0.10)', vote: 'Severe DR', conf: '98.0%' },
                                            ].map((m, idx) => (
                                                <div key={idx} className="d-flex justify-content-between align-items-center p-2 bg-light rounded-3 border small">
                                                    <span className="fw-bold text-main">{m.name}</span>
                                                    <span className="text-primary fw-bold">{m.vote} ({m.conf})</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="d-flex justify-content-between align-items-center pt-2 border-top smaller text-muted">
                                            <span>Consensus: <strong className="text-success">Unanimous (3/3)</strong></span>
                                            <span>Grad-CAM Overlay: <strong className="text-primary">Active</strong></span>
                                        </div>
                                    </div>
                                )}

                                {previewTab === 'vessels' && (
                                    <div className="bg-white rounded-4 p-4 border shadow-sm">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <div>
                                                <div className="smaller text-muted fw-bold">ATTENTION U-NET SEGMENTATION</div>
                                                <div className="h5 fw-bold text-primary mb-0">Vascular Tree Extracted</div>
                                            </div>
                                            <span className="med-badge badge-blue">32.4M PARAMS</span>
                                        </div>
                                        <div className="row g-2 mb-3">
                                            <div className="col-6">
                                                <div className="p-3 bg-light rounded-3 border text-center">
                                                    <div className="h4 fw-bold text-primary mb-0">15.97%</div>
                                                    <div className="smaller text-muted fw-bold">VESSEL DENSITY</div>
                                                </div>
                                            </div>
                                            <div className="col-6">
                                                <div className="p-3 bg-light rounded-3 border text-center">
                                                    <div className="h4 fw-bold text-main mb-0">84.9%</div>
                                                    <div className="smaller text-muted fw-bold">MEAN CONFIDENCE</div>
                                                </div>
                                            </div>
                                        </div>
                                        <p className="smaller text-muted mb-0">
                                            Includes binary mask, cyan-green overlay visualization, and automatic fallback resilience.
                                        </p>
                                    </div>
                                )}

                                {previewTab === 'gate' && (
                                    <div className="bg-white rounded-4 p-4 border shadow-sm">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <div>
                                                <div className="smaller text-muted fw-bold">AUTOMATED QUALITY GATEKEEPER</div>
                                                <div className="h5 fw-bold text-success mb-0">Non-Retinal Inputs Blocked</div>
                                            </div>
                                            <span className="med-badge badge-pink">HTTP 422 GUARD</span>
                                        </div>
                                        <div className="d-flex flex-column gap-2 small">
                                            <div className="d-flex justify-content-between p-2 rounded-3 bg-success bg-opacity-10 border border-success">
                                                <span className="fw-bold text-success">Real Retinal Fundus Scan</span>
                                                <span className="fw-bold text-success">PASS (0.88 match)</span>
                                            </div>
                                            <div className="d-flex justify-content-between p-2 rounded-3 bg-danger bg-opacity-10 border border-danger">
                                                <span className="fw-bold text-danger">Paper / Text Document Photo</span>
                                                <span className="fw-bold text-danger">BLOCKED (-0.004)</span>
                                            </div>
                                            <div className="d-flex justify-content-between p-2 rounded-3 bg-danger bg-opacity-10 border border-danger">
                                                <span className="fw-bold text-danger">External Eye / Random Photo</span>
                                                <span className="fw-bold text-danger">BLOCKED (0.19)</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6-Stage AI Pipeline */}
            <section id="pipeline" className="py-5 px-3 px-md-5">
                <div className="container" style={{ maxWidth: '1200px' }}>
                    <div className="text-center mb-5">
                        <span className="med-badge badge-pink mb-2">END-TO-END DIAGNOSTIC CHAIN</span>
                        <h2 className="fw-bold h2 mb-2">Six Synchronized Clinical AI Stages</h2>
                        <p className="text-muted small mx-auto" style={{ maxWidth: '640px' }}>
                            Every retinal scan passes through automated input validation, contrast enhancement, deep vascular mapping, and multi-architecture consensus grading.
                        </p>
                    </div>

                    <div className="row g-4">
                        {pipelineStages.map((s) => (
                            <div key={s.num} className="col-md-6 col-lg-4">
                                <div className="med-card h-100 p-4 border-0 shadow-sm">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <div
                                            className={`p-3 rounded-3 ${s.accent === 'primary' ? 'bg-primary bg-opacity-10 text-primary' : 'bg-danger bg-opacity-10 text-pink'}`}
                                        >
                                            {s.icon}
                                        </div>
                                        <span className="fw-bold text-muted opacity-50">{s.num}</span>
                                    </div>
                                    <h5 className="fw-bold mb-2">{s.title}</h5>
                                    <p className="text-muted small mb-0" style={{ lineHeight: 1.6 }}>
                                        {s.desc}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Verified Model Benchmarks */}
            <section id="accuracy" className="py-5 px-3 px-md-5 bg-white border-top border-bottom">
                <div className="container" style={{ maxWidth: '1100px' }}>
                    <div className="text-center mb-4">
                        <span className="med-badge badge-blue mb-2">HELD-OUT EVALUATION (N = 286 TEST IMAGES)</span>
                        <h2 className="fw-bold h2 mb-2">Transparent Clinical Model Benchmarks</h2>
                        <p className="text-muted small">
                            Measured on strictly unseen stratified test splits with balanced class weights and LAB-CLAHE RGB preprocessing.
                        </p>
                    </div>

                    <div className="med-card p-4 border shadow-sm">
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th className="border-0 small fw-bold text-muted py-3">MODEL ARCHITECTURE</th>
                                        <th className="border-0 small fw-bold text-muted py-3 text-center">ACCURACY</th>
                                        <th className="border-0 small fw-bold text-muted py-3 text-center">KAPPA / DICE</th>
                                        <th className="border-0 small fw-bold text-muted py-3 text-center">MACRO AUC / IOU</th>
                                        <th className="border-0 small fw-bold text-muted py-3 text-center">SEVERE RECALL</th>
                                        <th className="border-0 small fw-bold text-muted py-3 text-end">HIGHLIGHT</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {benchmarks.map((b, i) => (
                                        <tr key={i}>
                                            <td className="fw-bold small text-main py-3">{b.model}</td>
                                            <td className="text-center fw-bold text-primary small">{b.acc}</td>
                                            <td className="text-center small text-main">{b.kappa}</td>
                                            <td className="text-center small text-main">{b.auc}</td>
                                            <td className="text-center fw-bold text-success small">{b.severeRecall}</td>
                                            <td className="text-end smaller text-muted">{b.note}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </section>

            {/* Clinic Suite */}
            <section id="suite" className="py-5 px-3 px-md-5">
                <div className="container" style={{ maxWidth: '1200px' }}>
                    <div className="text-center mb-5">
                        <span className="med-badge badge-blue mb-2">BUILT FOR CLINICS &amp; SCREENING CAMPS</span>
                        <h2 className="fw-bold h2 mb-2">Production Workflow &amp; Analytics</h2>
                    </div>
                    <div className="row g-4">
                        <div className="col-md-4">
                            <div className="med-card med-card-blue h-100 p-4 border-0 shadow-sm">
                                <FiUploadCloud size={26} className="text-primary mb-3" />
                                <h5 className="fw-bold mb-2">Batch Camp Screening</h5>
                                <p className="text-muted small mb-0">
                                    Upload multiple retinal fundus photos together, auto-reject invalid files, persist valid cases, and export one-click CSV screening sheets.
                                </p>
                            </div>
                        </div>
                        <div className="col-md-4">
                            <div className="med-card med-card-pink h-100 p-4 border-0 shadow-sm">
                                <FiBarChart2 size={26} className="text-pink mb-3" />
                                <h5 className="fw-bold mb-2">Clinic Analytics &amp; History</h5>
                                <p className="text-muted small mb-0">
                                    Search patient records by name, ID, eye side (`OD`/`OS`), or DR stage, monitor urgent referrals, and track vascular density KPIs.
                                </p>
                            </div>
                        </div>
                        <div className="col-md-4">
                            <div className="med-card med-card-blue h-100 p-4 border-0 shadow-sm">
                                <FiDatabase size={26} className="text-primary mb-3" />
                                <h5 className="fw-bold mb-2">Doctor &amp; Patient PDF Reports</h5>
                                <p className="text-muted small mb-0">
                                    Generate print-ready clinical reports containing patient demographics, vessel overlays, Grad-CAM maps, clinician notes, and a grounded AI assistant.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="med-card p-5 mt-5 text-center border-0 shadow-lg bg-white">
                        <h3 className="fw-bold h3 mb-2">Ready to Screen a Retinal Scan?</h3>
                        <p className="text-muted small mb-4">
                            Open the full RetinaCore clinical dashboard immediately with Demo Clinician access or sign in to your clinic account.
                        </p>
                        <div className="d-flex justify-content-center gap-3 flex-wrap">
                            <button type="button" className="btn-med btn-med-primary px-4 py-3" onClick={onDemoLogin}>
                                <FiUsers size={17} /> Launch Demo Dashboard
                            </button>
                            <button type="button" className="btn-med btn-med-outline px-4 py-3" onClick={() => onNavigateAuth('login')}>
                                <FiCheckCircle size={17} /> Clinician Sign In
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Compliance Banner & Footer */}
            <footer id="compliance" className="py-4 px-3 px-md-5 bg-white border-top mt-auto">
                <div className="container" style={{ maxWidth: '1200px' }}>
                    <div className="p-3 rounded-3 bg-light border mb-3 small text-muted">
                        <strong className="text-danger">Clinical Decision Support Notice:</strong> RetinaCore is an AI-assisted retinal screening and decision-support platform designed to assist qualified eye-care professionals. It is not a standalone substitute for formal ophthalmologist examination or clinical diagnosis.
                    </div>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 small text-muted">
                        <span>&copy; 2026 RETINACORE CLINICAL SYSTEMS</span>
                        <span>Multi-Model DR Screening &middot; Attention U-Net &middot; Grad-CAM</span>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;
