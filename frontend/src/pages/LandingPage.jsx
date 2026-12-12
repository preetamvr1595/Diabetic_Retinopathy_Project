import React, { useEffect, useState } from 'react';
import './LandingPage.css';

const FundusEmblem = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="rcNavOrb" cx="45%" cy="45%" r="55%">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="48%" stopColor="#f97316" />
        <stop offset="88%" stopColor="#9a3412" />
        <stop offset="100%" stopColor="#1e3a8a" />
      </radialGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#rcNavOrb)" stroke="#38bdf8" strokeWidth="2.4" />
    <circle cx="23" cy="18" r="4.5" fill="#fff7ed" fillOpacity="0.9" />
    <path d="M23 18C18 14 14 14 9 17M23 18C18 22 14 25 10 27M23 18C26 23 28 27 25 32" stroke="#7c2d12" strokeWidth="1.3" strokeLinecap="round" opacity="0.72" />
  </svg>
);

const EyeLogoIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3.2" />
  </svg>
);

const ArrowRight = () => (
  <span className="rc-arr" aria-hidden="true">&rarr;</span>
);

const RADAR_NODES = [
  {
    id: 0,
    x: 42,
    y: 34,
    label: 'Microaneurysm Detection',
    meta: 'EfficientNetB0 + Grad-CAM',
    stat: '93.01% Test Acc'
  },
  {
    id: 1,
    x: 68,
    y: 44,
    label: 'Optic Disc & Arcade Map',
    meta: 'Attention U-Net Segmentation',
    stat: '69.32% Vessel Dice'
  },
  {
    id: 2,
    x: 34,
    y: 62,
    label: 'Non-Retinal Gatekeeper',
    meta: 'Centroid Cosine Validation',
    stat: 'Threshold >= 0.441'
  },
  {
    id: 3,
    x: 63,
    y: 67,
    label: 'Zero Severe Missed',
    meta: '50/50 Dual-RGB Ensemble',
    stat: '0.9792 Macro AUC'
  }
];

const PIPELINE_ROLES = [
  { num: '01', bg: '#F0D7FF', name: 'Fundus Gatekeeper', role: 'Rejects docs & photos' },
  { num: '02', bg: '#FFD6F4', name: '16 Filters + ACE-ME', role: 'CLAHE & Green Channel' },
  { num: '03', bg: '#E3ECFF', name: 'Attention U-Net', role: '92.08% Pixel Acc' },
  { num: '04', bg: '#FFE2BF', name: 'EfficientNetB0-RGB', role: '0.9809 Macro AUC' },
  { num: '05', bg: '#D6F0E0', name: 'DenseNet121-RGB', role: '0.9152 QWK Fusion' },
  { num: '06', bg: '#FFA946', name: 'DR: YES / NO Report', role: 'Grad-CAM & PDF' }
];

const CLINICAL_TRACKS = [
  {
    id: 0,
    num: '01',
    color: '#F0D7FF',
    title: 'Retinal Gatekeeper',
    eg: 'Cosine similarity >= 0.441 + structural validation',
    unlocks: 'Blocks documents, blank captures, and everyday photos with HTTP 422 before classification runs.',
    art: (
      <svg viewBox="0 0 260 180" fill="none" aria-hidden="true" style={{ width: '240px', height: '170px' }}>
        <rect x="28" y="24" width="204" height="132" rx="18" fill="#ffffeb" stroke="#1a1a1a" strokeWidth="2.5" />
        <circle cx="130" cy="90" r="46" fill="#F0D7FF" stroke="#1a1a1a" strokeWidth="2.5" />
        <circle cx="130" cy="90" r="24" fill="#1a1a1a" />
        <circle cx="138" cy="82" r="7" fill="#ffffeb" />
        <path d="M52 90h18M190 90h18M130 34v14M130 132v14" stroke="#0041ca" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="84" y="128" width="92" height="22" rx="11" fill="#34d399" stroke="#1a1a1a" strokeWidth="2" />
        <text x="130" y="143" textAnchor="middle" fill="#1a1a1a" fontSize="10" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">VALID FUNDUS</text>
      </svg>
    )
  },
  {
    id: 1,
    num: '02',
    color: '#FFD6F4',
    title: 'ACE-ME & 16 Filters',
    eg: 'CLAHE L-channel, green extraction, Ben Graham normalization',
    unlocks: 'Surfaces subtle microaneurysms, hemorrhages, and hard exudates under uneven fundus lighting.',
    art: (
      <svg viewBox="0 0 260 180" fill="none" aria-hidden="true" style={{ width: '240px', height: '170px' }}>
        <rect x="26" y="28" width="94" height="56" rx="12" fill="#ffffeb" stroke="#1a1a1a" strokeWidth="2.2" />
        <rect x="140" y="28" width="94" height="56" rx="12" fill="#FFD6F4" stroke="#1a1a1a" strokeWidth="2.2" />
        <rect x="26" y="96" width="94" height="56" rx="12" fill="#E3ECFF" stroke="#1a1a1a" strokeWidth="2.2" />
        <rect x="140" y="96" width="94" height="56" rx="12" fill="#1a1a1a" stroke="#1a1a1a" strokeWidth="2.2" />
        <circle cx="73" cy="56" r="16" fill="#034f46" />
        <circle cx="187" cy="56" r="16" stroke="#1a1a1a" strokeWidth="2.5" strokeDasharray="4 3" />
        <path d="M52 124c12-16 30-16 42 0" stroke="#0041ca" strokeWidth="3" strokeLinecap="round" />
        <text x="187" y="128" textAnchor="middle" fill="#ffffeb" fontSize="11" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">16x SUITES</text>
      </svg>
    )
  },
  {
    id: 2,
    num: '03',
    color: '#E3ECFF',
    title: 'Attention U-Net',
    eg: '92.08% pixel accuracy · 69.32% Dice · 53.05% IoU',
    unlocks: 'Isolates fine retinal vasculature from the optic background so clinicians inspect vessel health directly.',
    art: (
      <svg viewBox="0 0 260 180" fill="none" aria-hidden="true" style={{ width: '240px', height: '170px' }}>
        <rect x="34" y="22" width="192" height="136" rx="20" fill="#1a1a1a" stroke="#1a1a1a" strokeWidth="2.5" />
        <path d="M74 134C96 108 112 88 148 80c24-5 44-16 58-34" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
        <path d="M126 94c14 14 28 24 52 30M112 104c-10-16-8-34 2-50M148 80c6-18 18-28 32-34" stroke="#E3ECFF" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="192" cy="84" r="14" fill="#ffa946" stroke="#1a1a1a" strokeWidth="2.5" />
      </svg>
    )
  },
  {
    id: 3,
    num: '04',
    color: '#FFE2BF',
    title: 'Dual-RGB Ensemble',
    eg: 'EfficientNetB0 (93.01%) + DenseNet121 (91.96%) 50/50 Fusion',
    unlocks: 'Delivers 0.9792 Macro AUC across 5 ICDR grades with zero severe cases misclassified as No_DR.',
    art: (
      <svg viewBox="0 0 260 180" fill="none" aria-hidden="true" style={{ width: '240px', height: '170px' }}>
        <rect x="24" y="34" width="90" height="44" rx="12" fill="#ffffeb" stroke="#1a1a1a" strokeWidth="2.2" />
        <rect x="24" y="102" width="90" height="44" rx="12" fill="#ffffeb" stroke="#1a1a1a" strokeWidth="2.2" />
        <rect x="148" y="64" width="92" height="52" rx="14" fill="#0041ca" stroke="#1a1a1a" strokeWidth="2.2" />
        <path d="M114 56l34 26M114 124l34-26" stroke="#1a1a1a" strokeWidth="2.5" />
        <text x="69" y="60" textAnchor="middle" fill="#1a1a1a" fontSize="11" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">EffNetB0</text>
        <text x="69" y="128" textAnchor="middle" fill="#1a1a1a" fontSize="11" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">DenseNet</text>
        <text x="194" y="95" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">93.01% FUSE</text>
      </svg>
    )
  },
  {
    id: 4,
    num: '05',
    color: '#D6F0E0',
    title: 'Grad-CAM & Clinical PDF',
    eg: 'Binary DR: YES / NO verdict · ICDR 0–4 · Batch CSV · Analytics',
    unlocks: 'Generates explainable spatial heatmaps and dual Doctor/Patient printable summaries in seconds.',
    art: (
      <svg viewBox="0 0 260 180" fill="none" aria-hidden="true" style={{ width: '240px', height: '170px' }}>
        <rect x="44" y="20" width="172" height="140" rx="16" fill="#ffffeb" stroke="#1a1a1a" strokeWidth="2.5" />
        <rect x="62" y="38" width="76" height="22" rx="11" fill="#034f46" />
        <text x="100" y="53" textAnchor="middle" fill="#ffffeb" fontSize="10" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">DR: VERDICT</text>
        <circle cx="178" cy="54" r="18" fill="#ffa946" stroke="#1a1a1a" strokeWidth="2" />
        <path d="M62 84h136M62 104h104M62 124h88" stroke="#1a1a1a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    )
  }
];

const PIPELINE_STAGES = [
  {
    idx: 0,
    color: '#F0D7FF',
    annWho: 'Stage 01 · Input Guard',
    annText: 'Non-retinal captures are blocked before entering neural inference.',
    hi: 'Validate & Normalize',
    title: 'STAGE 01',
    pf: 'Gatekeeper · 16 Filters',
    metaTitle: 'Retinal Gatekeeper & Enhancement',
    desc: 'Verifies cosine similarity against the fundus centroid and applies 16 clinical contrast & green-channel filters.',
    items: [
      { k: 'Cosine >= 0.441', v: 'Centroid fundus check' },
      { k: 'HTTP 422 Block', v: 'Rejects docs & photos' },
      { k: 'ACE-ME Suite', v: '16 preprocessed maps' }
    ]
  },
  {
    idx: 1,
    color: '#FFA946',
    annWho: 'Stage 02 · Dual Inference',
    annText: 'Attention U-Net + EfficientNetB0 & DenseNet121 run on validated inputs.',
    hi: 'Segment & Classify',
    title: 'STAGE 02',
    pf: 'U-Net · 50/50 Ensemble',
    metaTitle: 'Vessel Map & Severity Grading',
    desc: 'Segments retinal vasculature with Attention U-Net while fusing two RGB classifiers across 5 ICDR classes.',
    items: [
      { k: '92.08% Pixel Acc', v: 'Attention U-Net mask' },
      { k: '93.01% Test Acc', v: '50/50 RGB fusion' },
      { k: 'Grad-CAM', v: 'Spatial lesion heatmap' }
    ]
  },
  {
    idx: 2,
    color: '#0041CA',
    darkAnn: true,
    annWho: 'Stage 03 · Clinical Action',
    annText: 'Outputs unambiguous DR YES / NO status and exportable reports.',
    hi: 'Report & Monitor',
    title: 'STAGE 03',
    pf: 'Verdict · Batch · PDF',
    metaTitle: 'Decision Support & Batch Ops',
    desc: 'Delivers explicit DR presence, ICDR grade, cohort analytics, batch CSV screening, and Doctor/Patient PDF export.',
    items: [
      { k: 'DR: YES / NO', v: 'Clear binary triage' },
      { k: 'Batch & CSV', v: 'Clinic cohort runner' },
      { k: 'PDF Report', v: 'Doctor & patient view' }
    ]
  }
];

const FAQ_ITEMS = [
  {
    id: '01',
    cat: 'ai',
    q: 'What accuracy do the RetinaCore ensemble models achieve?',
    a: 'On the held-out balanced multi-class test split (n=286 fundus images), EfficientNetB0-RGB achieves 93.01% accuracy (0.9349 QWK, 0.9809 Macro AUC, 92.68% Severe_DR recall) and DenseNet121-RGB achieves 91.96% accuracy. Their 50/50 RGB Ensemble maintains 93.01% accuracy with 0.9792 Macro AUC, 87.34% Mild_DR F1, and zero severe cases missed as No_DR.'
  },
  {
    id: '02',
    cat: 'ai',
    q: 'How does the non-retinal gatekeeper prevent invalid uploads?',
    a: 'Every image is embedded and compared against fundus_centroid.npz alongside structural fundus validation checks. Non-retinal photos, screenshots, paper documents, or blank captures failing the >= 0.441 cosine threshold are rejected cleanly with HTTP 422 before downstream filters or classification execute.'
  },
  {
    id: '03',
    cat: 'workflow',
    q: 'What does Attention U-Net contribute alongside the classifier?',
    a: 'Attention U-Net produces a binary retinal vasculature segmentation mask evaluated at 92.08% pixel accuracy, 69.32% Dice score, and 53.05% IoU on n=50 ground-truth vessel pairs, helping clinicians inspect vessel clarity alongside Grad-CAM heatmaps.'
  },
  {
    id: '04',
    cat: 'workflow',
    q: 'Does the final report clearly show whether diabetic retinopathy is detected?',
    a: 'Yes. Both Step 6 and the clinical PrescriptionSection display an explicit binary DR: YES / NO verdict banner alongside the 5-class ICDR stage (No_DR, Mild, Moderate, Severe, Proliferative_DR), per-class confidence breakdown, and printable PDF layout.'
  },
  {
    id: '05',
    cat: 'workflow',
    q: 'Can clinics run batch screening or view population analytics?',
    a: 'Yes. Inside the authenticated workspace, clinicians can switch between the Single-Image 6-Step Analysis Pipeline, multi-image Batch Screening with CSV export, Case Analytics with grade distribution charts, and the AI Clinical Assistant.'
  },
  {
    id: '06',
    cat: 'ai',
    q: 'How do the 16 enhancement filters and ACE-ME work?',
    a: 'After gatekeeper validation, the backend generates a 16-stage enhancement suite (including ACE-ME, CLAHE luminance normalization, green-channel contrast extraction, Ben Graham illumination balance, and edge/vessel representations) so low-contrast microaneurysms remain inspectable.'
  },
  {
    id: '07',
    cat: 'workflow',
    q: 'Can I test the full platform immediately without setup?',
    a: 'Click "Launch Demo Console" anywhere on this page to enter immediately as a Demo Clinician, or create/sign in to an account to save patient screenings to the workspace database.'
  }
];

export default function LandingPage({ onNavigateAuth, onDemoLogin }) {
  const [scrolled, setScrolled] = useState(false);
  const [activeChap, setActiveChap] = useState('tracks');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeNode, setActiveNode] = useState(0);
  const [radarManual, setRadarManual] = useState(false);
  const [activeTrack, setActiveTrack] = useState(0);
  const [activeStage, setActiveStage] = useState(1);

  const [faqTab, setFaqTab] = useState('all');
  const [openFaq, setOpenFaq] = useState('01');

  const [passName, setPassName] = useState('Dr. A. Mehta');
  const [passClinic, setPassClinic] = useState('Retina Triage Lab');
  const [passFlipped, setPassFlipped] = useState(false);
  const [showFloatingPill, setShowFloatingPill] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 540);
      setShowFloatingPill(y > 680 && y < document.body.scrollHeight - window.innerHeight - 360);

      const ids = ['tracks', 'pipeline', 'accuracy', 'faq'];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 240 && rect.bottom >= 200) {
            setActiveChap(id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (radarManual) return;
    const timer = setInterval(() => {
      setActiveNode((prev) => (prev + 1) % RADAR_NODES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [radarManual]);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const filteredFaqs = FAQ_ITEMS.filter((item) => faqTab === 'all' || item.cat === faqTab);
  const currentRadar = RADAR_NODES[activeNode];

  const handleTrackEnter = (id) => setActiveTrack(id);

  const stageProgressWidth = activeStage === 0 ? '33%' : activeStage === 1 ? '67%' : '100%';

  return (
    <div className="rc-landing">
      {/* FIXED HEADER NAVBAR */}
      <header className={`rc-nav ${scrolled ? 'rc-nav--scrolled' : 'rc-nav--dark'} ${mobileMenuOpen ? 'm-open' : ''}`}>
        <div className="rc-wrap rc-nav-in">
          <a href="#top" className="rc-lockup" aria-label="RetinaCore Clinical AI Home">
            <span className="rc-lockup-mark">
              <FundusEmblem size={32} />
              RetinaCore
            </span>
            <span className="rc-x" aria-hidden="true">&times;</span>
            <span className="rc-lockup-sub">DR Suite</span>
          </a>

          <nav className="rc-chap" aria-label="Sections">
            {[
              { id: 'tracks', label: 'Capabilities' },
              { id: 'pipeline', label: 'Pipeline' },
              { id: 'accuracy', label: 'Benchmarks' },
              { id: 'faq', label: 'FAQ' }
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={activeChap === item.id ? 'on' : ''}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.id);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="rc-nav-act">
            <button
              type="button"
              className="rc-nav-login"
              onClick={() => onNavigateAuth('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              className="rc-btn rc-btn-blue sm"
              onClick={onDemoLogin}
            >
              Try Live Demo
            </button>
          </div>

          <button
            type="button"
            className="rc-nav-burger"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="rc-m-menu">
            <nav className="rc-m-links" aria-label="Mobile sections">
              <a href="#tracks" onClick={(e) => { e.preventDefault(); scrollToSection('tracks'); }}>Capabilities</a>
              <a href="#pipeline" onClick={(e) => { e.preventDefault(); scrollToSection('pipeline'); }}>Pipeline</a>
              <a href="#accuracy" onClick={(e) => { e.preventDefault(); scrollToSection('accuracy'); }}>Benchmarks</a>
              <a href="#faq" onClick={(e) => { e.preventDefault(); scrollToSection('faq'); }}>FAQ</a>
            </nav>
            <div className="rc-m-acts">
              <button type="button" className="rc-btn rc-btn-line" onClick={() => onNavigateAuth('login')}>
                Sign in
              </button>
              <button type="button" className="rc-btn rc-btn-blue" onClick={onDemoLogin}>
                Try Live Demo <ArrowRight />
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* SECTION 1: NIGHT HERO */}
        <section className="rc-night" id="top" aria-label="RetinaCore multi-model diabetic retinopathy screening">
          <div className="rc-hgrid">
            <div className="rc-h-copy">
              <span className="rc-hero-eyebrow">
                <span className="rc-hero-dot" aria-hidden="true" />
                RetinaCore &times; Dual-RGB Ensemble + Attention U-Net
              </span>

              <h1>
                <span>Diabetic eyes carry early signals.</span>
                <em>Screen them clearly.</em>
              </h1>

              <p className="rc-sub2">
                An end-to-end clinical retina pipeline that rejects non-retinal photos, enhances lesions with 16 filters, maps vasculature via Attention U-Net, and grades 5 ICDR stages with 93.01% unseen test accuracy.
              </p>

              <div className="rc-ctas">
                <button type="button" className="rc-btn rc-btn-lav" onClick={onDemoLogin}>
                  Launch Demo Console <ArrowRight />
                </button>
                <button
                  type="button"
                  className="rc-btn rc-btn-night-line"
                  onClick={() => onNavigateAuth('signup')}
                >
                  Create Account
                </button>
              </div>

              <dl className="rc-facts">
                <div>
                  <span className="rc-ic" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                    </svg>
                  </span>
                  <dt>Test Accuracy</dt>
                  <dd>
                    <b>93.01%</b>
                    <em>n=286 split</em>
                  </dd>
                </div>
                <div>
                  <span className="rc-ic" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 3" />
                    </svg>
                  </span>
                  <dt>Macro AUC / Kappa</dt>
                  <dd>
                    <b>0.9809</b>
                    <em>QWK 0.9349</em>
                  </dd>
                </div>
                <div>
                  <span className="rc-ic" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                  </span>
                  <dt>Severe Missed</dt>
                  <dd>
                    <b>0 cases</b>
                    <em>92.68% recall</em>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rc-night-r">
              <figure className="rc-glow" aria-label="Interactive retinal fundus telemetry radar">
                <div className="rc-glow-box">
                  <div
                    className="rc-radar-chip"
                    style={{ left: `${currentRadar.x}%`, top: `${currentRadar.y}%` }}
                  >
                    <b>{currentRadar.label}</b>
                    <small>{currentRadar.stat}</small>
                  </div>

                  <svg viewBox="0 0 600 560" fill="none">
                    <defs>
                      <radialGradient id="rcFundusGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
                        <stop offset="55%" stopColor="#0041ca" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#050f29" stopOpacity="0" />
                      </radialGradient>
                      <radialGradient id="rcHeroOrbCore" cx="44%" cy="46%" r="50%">
                        <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.28" />
                        <stop offset="38%" stopColor="#fb923c" stopOpacity="0.22" />
                        <stop offset="72%" stopColor="#f43f5e" stopOpacity="0.16" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.08" />
                      </radialGradient>
                      <pattern id="rcDotMatrix" width="14" height="14" patternUnits="userSpaceOnUse">
                        <circle cx="3" cy="3" r="1.4" fill="#93c5fd" fillOpacity="0.22" />
                      </pattern>
                    </defs>

                    <circle cx="300" cy="285" r="245" fill="url(#rcFundusGlow)" />
                    <circle cx="300" cy="285" r="218" fill="url(#rcDotMatrix)" stroke="#93c5fd" strokeOpacity="0.34" strokeWidth="1.5" />
                    <circle cx="300" cy="285" r="176" fill="url(#rcHeroOrbCore)" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="10 8" />
                    <circle cx="300" cy="285" r="126" stroke="#f0d7ff" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="6 6" />
                    <circle cx="405" cy="245" r="36" fill="#fde68a" fillOpacity="0.22" stroke="#ffa946" strokeOpacity="0.72" strokeWidth="1.8" />

                    {/* Stylized Retinal Vasculature */}
                    <path
                      d="M405 245C360 175 270 155 190 190M405 245C348 218 282 222 224 252M405 245C358 318 266 346 184 316M405 245C428 292 430 342 394 388"
                      stroke="#38bdf8"
                      strokeOpacity="0.82"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M270 185c-28-24-56-30-86-22M242 292c-32 24-62 34-94 28M340 165c10-28 24-46 44-62"
                      stroke="#f0d7ff"
                      strokeOpacity="0.72"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />

                    {RADAR_NODES.map((node) => {
                      const cx = (node.x / 100) * 600;
                      const cy = (node.y / 100) * 560;
                      const isOn = activeNode === node.id;
                      return (
                        <g
                          key={node.id}
                          className="rc-lt"
                          onClick={() => {
                            setRadarManual(true);
                            setActiveNode(node.id);
                          }}
                        >
                          <circle cx={cx} cy={cy} r="10" className={`rc-rg ${isOn ? 'on' : ''}`} />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isOn ? 11 : 7}
                            fill={isOn ? '#ffa946' : '#f0d7ff'}
                            stroke="#050f29"
                            strokeWidth="2.5"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>
                <figcaption>
                  Active telemetry focus: <b>{currentRadar.meta}</b> &middot; click any beacon to inspect
                </figcaption>
              </figure>
            </div>
          </div>

          <div className="rc-people">
            <div className="rc-people-h">Six-Stage Clinical Screening Architecture</div>
            <ul aria-label="RetinaCore model stages">
              {PIPELINE_ROLES.map((item) => (
                <li key={item.num}>
                  <span className="rc-people-av" style={{ background: item.bg }}>
                    {item.num}
                  </span>
                  <div>
                    <b>{item.name}</b>
                    <span>{item.role}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* SECTION 2: 5-PANEL INTERACTIVE TRACKS GALLERY */}
        <section className="rc-ts" id="tracks" aria-label="Core Capabilities">
          <div className="rc-wrap">
            <div className="rc-sec-head">
              <span className="rc-eb">Capabilities</span>
              <h2 className="rc-say">
                Built for <em>explainable</em> retinal triage.
              </h2>
              <p className="rc-th-sub">
                From strict non-retinal input validation to dual-backbone fusion and clinical PDF reports, click any module below to inspect its role.
              </p>
            </div>

            <div className="rc-tg-wrap">
              <ol className="rc-tg" aria-label="Platform Capabilities">
                {CLINICAL_TRACKS.map((track) => {
                  const isOn = activeTrack === track.id;
                  return (
                    <li
                      key={track.id}
                      className={`rc-tg-c ${isOn ? 'on' : ''}`}
                      style={{ '--tk': track.color }}
                      tabIndex={0}
                      onClick={() => handleTrackEnter(track.id)}
                      onMouseEnter={() => handleTrackEnter(track.id)}
                      onFocus={() => handleTrackEnter(track.id)}
                    >
                      <span className="rc-tg-dots" aria-hidden="true" />
                      <div className="rc-tg-art">{track.art}</div>
                      <span className="rc-tg-n">{track.num}</span>
                      <span className="rc-tg-v" aria-hidden="true">{track.title}</span>
                      <div className="rc-tg-cap">
                        <h4>{track.title}</h4>
                        <p className="rc-tg-eg">
                          <span>Spec:</span> {track.eg}
                        </p>
                        <div className="rc-tg-u">
                          <b>Clinical Unlock</b>
                          {track.unlocks}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        {/* SECTION 3: SIGNBOARD PIPELINE STAGES */}
        <section className="rc-pipeline-sec" id="pipeline" aria-label="Screening Pipeline">
          <div className="rc-wrap">
            <div className="rc-sec-head">
              <span className="rc-eb">End-to-End Flow</span>
              <h2 className="rc-say">
                Three clinical rounds, <em>fundus</em> upload to signed PDF.
              </h2>
              <p className="rc-th-sub">
                Click any station signboard below to inspect how RetinaCore processes an incoming fundus photograph.
              </p>
            </div>

            <div className="rc-rs-grid">
              {PIPELINE_STAGES.map((stage) => {
                const isOn = activeStage === stage.idx;
                return (
                  <article
                    key={stage.idx}
                    className={`rc-rs-card ${isOn ? 'on' : ''}`}
                    style={{ '--rc-c': stage.color }}
                    tabIndex={0}
                    onClick={() => setActiveStage(stage.idx)}
                    onMouseEnter={() => setActiveStage(stage.idx)}
                  >
                    <div className="rc-rs-vis" aria-hidden="true">
                      <div className={`rc-rs-ann ${stage.darkAnn ? 'dark-pill' : ''}`}>
                        <EyeLogoIcon size={18} />
                        <span>
                          <i>{stage.annWho}</i>
                          {stage.annText}
                        </span>
                      </div>

                      <div className="rc-rs-board">
                        <span className="rc-rs-hi">{stage.hi}</span>
                        <b className="rc-rs-en">{stage.title}</b>
                        <span className="rc-rs-pf">{stage.pf}</span>
                      </div>

                      <span className="rc-rs-post l" />
                      <span className="rc-rs-post r" />
                      <span className="rc-rs-plat" />
                    </div>

                    <div className="rc-rs-meta">
                      <h4>{stage.metaTitle}</h4>
                      <p className="rc-rs-d">{stage.desc}</p>
                      <div className="rc-rs-when">
                        <span>Stage Highlights</span>
                        <ol>
                          {stage.items.map((it) => (
                            <li key={it.k}>
                              <b>{it.k}</b>
                              <span>{it.v}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="rc-gx-prog" aria-hidden="true">
              <span>Stage 0{activeStage + 1}</span>
              <div className="rc-gx-track">
                <div className="rc-gx-fill" style={{ width: stageProgressWidth }} />
              </div>
              <span>Stage 03</span>
            </div>
          </div>
        </section>

        {/* SECTION 4: CROSSED DIAGONAL RIBBONS */}
        <section className="rc-why" aria-label="RetinaCore Highlights">
          <div className="rc-why-stage" aria-hidden="true">
            <div className="rc-why-rb rb1">
              <div className="rc-why-tr">
                <span>93.01% Unseen Test Accuracy</span><i />
                <span>Zero Severe Missed as No_DR</span><i />
                <span>Attention U-Net 92.08% Pixel Acc</span><i />
                <span>16 Enhancement Filters</span><i />
                <span>Gatekeeper Cosine 0.441</span><i />
                <span>93.01% Unseen Test Accuracy</span><i />
                <span>Zero Severe Missed as No_DR</span><i />
                <span>Attention U-Net 92.08% Pixel Acc</span><i />
                <span>16 Enhancement Filters</span><i />
                <span>Gatekeeper Cosine 0.441</span><i />
              </div>
            </div>
            <div className="rc-why-rb rb2">
              <div className="rc-why-tr">
                <span>EfficientNetB0 0.9809 Macro AUC</span><i />
                <span>DenseNet121 0.9152 Kappa</span><i />
                <span>Grad-CAM Explainability</span><i />
                <span>Doctor &amp; Patient PDF Report</span><i />
                <span>Batch CSV Screening</span><i />
                <span>EfficientNetB0 0.9809 Macro AUC</span><i />
                <span>DenseNet121 0.9152 Kappa</span><i />
                <span>Grad-CAM Explainability</span><i />
                <span>Doctor &amp; Patient PDF Report</span><i />
                <span>Batch CSV Screening</span><i />
              </div>
            </div>

            <div className="rc-why-badge">
              <svg viewBox="0 0 120 120">
                <defs>
                  <path id="rcSealPath" d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" />
                </defs>
                <text fontSize="9.5" fontWeight="800" letterSpacing="2.3" fill="#1a1a1a">
                  <textPath href="#rcSealPath">RETINACORE &bull; MULTI-MODEL AI &bull; </textPath>
                </text>
              </svg>
              <span className="rc-wf">
                <i /><i /><i /><i /><i />
              </span>
            </div>
          </div>
        </section>

        {/* SECTION 5: BENCHMARKS & ACCURACY CARDS */}
        <section className="rc-ts" id="accuracy" aria-label="Model Benchmarks">
          <div className="rc-wrap">
            <div className="rc-sec-head">
              <span className="rc-eb">Validation Metrics</span>
              <h2 className="rc-say">
                Verified on held-out <em>retinal</em> imagery.
              </h2>
            </div>

            <div className="rc-pr">
              <div className="rc-pr-total">
                <b>93.01%</b>
                <span>unseen test accuracy</span>
              </div>
              <p className="rc-pr-sub">
                Evaluated on the balanced unseen 5-class split (n=286 fundus images) plus n=50 ground-truth vessel segmentation pairs.
              </p>

              <div className="rc-pr-grid">
                <div className="rc-pr-card first">
                  <span className="rc-pr-place">Primary Classifier</span>
                  <div className="rc-pr-amt">93.01%</div>
                  <div className="rc-pr-model-title">EfficientNetB0-RGB</div>
                  <ul>
                    <li>Macro AUC: <b>0.9809</b></li>
                    <li>Quadratic Weighted Kappa: <b>0.9349</b></li>
                    <li>Severe DR Recall: <b>92.68%</b></li>
                  </ul>
                  <p className="rc-pr-how">Best single-model grading precision</p>
                </div>

                <div className="rc-pr-card">
                  <span className="rc-pr-place">Dual-Backbone Fusion</span>
                  <div className="rc-pr-amt">0.9792</div>
                  <div className="rc-pr-model-title">50/50 RGB Ensemble</div>
                  <ul>
                    <li>Unseen Test Accuracy: <b>93.01%</b></li>
                    <li>Mild DR F1 Score: <b>87.34%</b></li>
                    <li>Severe Missed as No_DR: <b>0 cases</b></li>
                  </ul>
                  <p className="rc-pr-how">Safety-calibrated clinical ensemble</p>
                </div>

                <div className="rc-pr-card">
                  <span className="rc-pr-place">Vessel Segmentation</span>
                  <div className="rc-pr-amt">92.08%</div>
                  <div className="rc-pr-model-title">Attention U-Net</div>
                  <ul>
                    <li>Vessel Dice Score: <b>69.32%</b></li>
                    <li>Vessel IoU (n=50 pairs): <b>53.05%</b></li>
                    <li>Paired Optic Arcade Mask</li>
                  </ul>
                  <p className="rc-pr-how">Pixel-level vasculature mapping</p>
                </div>
              </div>

              <div className="rc-pr-rest">
                <div className="rc-pr-rest-ic" aria-hidden="true">
                  <EyeLogoIcon size={20} />
                </div>
                <div className="rc-pr-rest-txt">
                  <b>Companion Backbone: DenseNet121-RGB</b>
                  <span>Provides architectural diversity inside the 50/50 ensemble fusion</span>
                </div>
                <div className="rc-pr-rest-pills">
                  <span>91.96% Test Acc</span>
                  <span>0.9152 QWK</span>
                  <span>0.9701 AUC</span>
                </div>
              </div>

              <div className="rc-pr-all">
                <span className="rc-pr-all-h">Plus</span>
                <div>
                  <b>Fundus Gatekeeper</b>
                  <span>Cosine &ge; 0.441 blocks paper &amp; everyday photos</span>
                </div>
                <div>
                  <b>16-Filter Enhancement</b>
                  <span>ACE-ME, CLAHE L-channel &amp; green isolation</span>
                </div>
                <div>
                  <b>Grad-CAM &amp; AI Assistant</b>
                  <span>Spatial attribution + clinical Q&amp;A companion</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6: FILTERABLE FAQ ACCORDION */}
        <section className="rc-ts" id="faq" aria-label="Frequently Asked Questions">
          <div className="rc-wrap">
            <div className="rc-sec-head">
              <span className="rc-eb">FAQ</span>
              <h2 className="rc-say">
                A few answers, <em>before</em> you screen.
              </h2>
            </div>

            <div className="rc-fq-wrap">
              <aside className="rc-fq-side">
                <div className="rc-fq-tabs" role="tablist" aria-label="Filter FAQ categories">
                  <button
                    type="button"
                    className={`rc-fq-tab ${faqTab === 'all' ? 'on' : ''}`}
                    onClick={() => setFaqTab('all')}
                  >
                    <span>All questions</span>
                    <b>{FAQ_ITEMS.length}</b>
                  </button>
                  <button
                    type="button"
                    className={`rc-fq-tab ${faqTab === 'ai' ? 'on' : ''}`}
                    onClick={() => setFaqTab('ai')}
                  >
                    <span>Models &amp; Gatekeeper</span>
                    <b>{FAQ_ITEMS.filter((i) => i.cat === 'ai').length}</b>
                  </button>
                  <button
                    type="button"
                    className={`rc-fq-tab ${faqTab === 'workflow' ? 'on' : ''}`}
                    onClick={() => setFaqTab('workflow')}
                  >
                    <span>Workflow &amp; Reports</span>
                    <b>{FAQ_ITEMS.filter((i) => i.cat === 'workflow').length}</b>
                  </button>
                </div>

                <div className="rc-fq-ask">
                  <h4>Inspect it live?</h4>
                  <p>
                    Jump straight into the 6-step RetinaCore workspace with zero setup using the instant Demo Clinician mode.
                  </p>
                  <div style={{ marginTop: '14px' }}>
                    <button type="button" className="rc-btn rc-btn-blue sm" onClick={onDemoLogin}>
                      Launch Console <ArrowRight />
                    </button>
                  </div>
                </div>
              </aside>

              <div className="rc-fq-list">
                {filteredFaqs.map((item) => {
                  const isOpen = openFaq === item.id;
                  return (
                    <div key={item.id} className={`rc-fq-i ${isOpen ? 'open' : ''}`}>
                      <button
                        type="button"
                        className="rc-fq-q"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? '' : item.id)}
                      >
                        <span className="rc-fq-n">{item.id}</span>
                        <span className="rc-fq-t">{item.q}</span>
                        <span className="rc-fq-ic" aria-hidden="true" />
                      </button>
                      <div className="rc-fq-a">
                        <div>
                          <p>{item.a}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7: DARK INTERACTIVE SESSION PASS + FOOTER */}
        <section className="rc-final" id="launch" aria-label="Start Screening">
          <div className="rc-wrap rc-fin-in">
            <div className="rc-pq">
              <div>
                <span className="rc-pq-eb">Clinical Workspace</span>
                <h2 className="rc-ps-h">
                  Ready when your <em>clinic</em> is.
                </h2>
                <p className="rc-pq-sub">
                  Personalize a quick clinician session badge or jump straight into the <b>RetinaCore Ensemble Console</b>.
                </p>

                <div className="rc-pq-form">
                  <label className="rc-pq-f">
                    <span>Clinician Name</span>
                    <span className="rc-pq-in">
                      <input
                        maxLength={24}
                        value={passName}
                        onChange={(e) => setPassName(e.target.value)}
                        placeholder="Dr. Name"
                      />
                    </span>
                  </label>
                  <label className="rc-pq-f">
                    <span>Clinic / Department</span>
                    <span className="rc-pq-in">
                      <input
                        maxLength={28}
                        value={passClinic}
                        onChange={(e) => setPassClinic(e.target.value)}
                        placeholder="Ophthalmology Unit"
                      />
                    </span>
                  </label>
                </div>

                <div className="rc-pq-cta">
                  <button type="button" className="rc-btn rc-btn-blue" onClick={onDemoLogin}>
                    Enter Live Workspace <ArrowRight />
                  </button>
                  <button
                    type="button"
                    className="rc-btn rc-btn-night-line"
                    onClick={() => onNavigateAuth('login')}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    className="rc-pq-flip-btn"
                    onClick={() => setPassFlipped((f) => !f)}
                  >
                    {passFlipped ? 'Show Pass Front' : 'Inspect Pipeline Back'}
                  </button>
                </div>
              </div>

              <div className="rc-pq-r">
                <div className="rc-pw-stage">
                  <div className="rc-pw-strap">
                    <span>RETINACORE &times; AI</span>
                  </div>
                  <div className="rc-pw-clip" />
                  <div
                    className={`rc-pw-card ${passFlipped ? 'flip' : ''}`}
                    onClick={() => setPassFlipped((f) => !f)}
                    title="Click to flip badge"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setPassFlipped((f) => !f);
                    }}
                  >
                    <div className="rc-pw-face rc-pw-front">
                      <div className="rc-pw-pat">
                        <span className="rc-mono" style={{ color: '#34d399', fontSize: '10px' }}>
                          ACTIVE ENSEMBLE
                        </span>
                        <div style={{ fontFamily: 'DM Serif Display, Georgia, serif', fontSize: '28px', lineHeight: 1.05, color: '#ffffeb' }}>
                          93.01% <em>Acc</em>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'rgba(255,255,235,0.7)' }}>
                          0.9809 AUC &middot; Gatekeeper 0.441
                        </div>
                      </div>
                      <div className="rc-pw-txt">
                        <div className="rc-pw-name">{passName.trim() || 'Demo Clinician'}</div>
                        <div className="rc-pw-title">{passClinic.trim() || 'Retinal Screening Unit'}</div>
                        <div className="rc-pw-foot">
                          <span>
                            <i /> ICDR 0&ndash;4 Ready
                          </span>
                          <span>CLICK TO FLIP</span>
                        </div>
                      </div>
                    </div>

                    <div className="rc-pw-face rc-pw-back">
                      <span className="rc-pw-bk-k">Verification Pass</span>
                      <b className="rc-pw-bk-no">#RC-286</b>
                      <ul>
                        <li><span>Guard</span>Cosine &ge; 0.441</li>
                        <li><span>Seg</span>U-Net 92.08%</li>
                        <li><span>Fuse</span>50/50 RGB Ensemble</li>
                        <li><span>Out</span>DR YES/NO + PDF</li>
                      </ul>
                      <div className="rc-pw-bk-bc" aria-hidden="true">
                        {[2, 1, 3, 1, 2, 1, 3, 2, 1, 2, 3, 1, 1, 2, 3, 1, 2, 1, 3, 2].map((w, i) => (
                          <i key={i} style={{ width: `${w * 2}px`, flex: 1 }} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <svg className="rc-wave-svg" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M0,48 C240,108 480,0 720,56 C960,112 1200,18 1440,64"
              fill="none"
              stroke="#f0d7ff"
              strokeOpacity="0.32"
              strokeWidth="2.5"
            />
            <path
              d="M0,78 C320,18 640,116 960,44 C1180,0 1320,74 1440,52"
              fill="none"
              stroke="#34d399"
              strokeOpacity="0.28"
              strokeWidth="2"
            />
          </svg>

          <div className="rc-wrap">
            <footer className="rc-foot">
              <div className="rc-ft-grid">
                <div className="rc-ft-brand">
                  <span className="rc-lockup" style={{ color: '#fff' }}>
                    <span className="rc-lockup-mark">
                      <span className="rc-lockup-eye" style={{ borderColor: '#fff' }}>
                        <EyeLogoIcon size={16} />
                      </span>
                      RetinaCore
                    </span>
                    <span className="rc-x" aria-hidden="true">&times;</span>
                    <span className="rc-lockup-sub">Clinical AI</span>
                  </span>
                  <p>
                    Multi-model diabetic retinopathy screening platform combining fundus gatekeeping, 16-filter contrast enhancement, Attention U-Net vessel segmentation, and dual-backbone ICDR staging.
                  </p>
                  <span className="rc-ft-chip">Built for Retinal Triage</span>
                </div>

                <nav className="rc-ft-col" aria-label="Footer Sections">
                  <b>Sections</b>
                  <a href="#tracks" onClick={(e) => { e.preventDefault(); scrollToSection('tracks'); }}>Capabilities</a>
                  <a href="#pipeline" onClick={(e) => { e.preventDefault(); scrollToSection('pipeline'); }}>Pipeline</a>
                  <a href="#accuracy" onClick={(e) => { e.preventDefault(); scrollToSection('accuracy'); }}>Benchmarks</a>
                  <a href="#faq" onClick={(e) => { e.preventDefault(); scrollToSection('faq'); }}>FAQ</a>
                </nav>

                <div className="rc-ft-col">
                  <b>Model Stack</b>
                  <p>EfficientNetB0-RGB (93.01% acc)</p>
                  <p>DenseNet121-RGB (91.96% acc)</p>
                  <p>Attention U-Net (69.32% Dice)</p>
                  <p>Fundus Centroid Gatekeeper</p>
                </div>

                <div className="rc-ft-col">
                  <b>Workspace Access</b>
                  <button type="button" onClick={onDemoLogin}>Launch Demo Console &rarr;</button>
                  <button type="button" onClick={() => onNavigateAuth('login')}>Clinician Sign In &rarr;</button>
                  <button type="button" onClick={() => onNavigateAuth('signup')}>Create Account &rarr;</button>
                </div>
              </div>

              <p className="rc-ft-mark">
                See <em>clearly.</em>
              </p>

              <div className="rc-ft-bar">
                <span>RetinaCore Clinical Decision Support &middot; Diabetic Retinopathy AI</span>
                <nav aria-label="Page top">
                  <a
                    href="#top"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('top');
                    }}
                  >
                    Back to top &uarr;
                  </a>
                </nav>
              </div>
            </footer>
          </div>
        </section>
      </main>

      {/* FLOATING BOTTOM STATUS PILL */}
      <div className={`rc-pill ${showFloatingPill ? '' : 'hide'}`}>
        <span className="rc-wv" aria-hidden="true">
          <i /><i /><i /><i /><i />
        </span>
        <div className="rc-pill-cap">
          <span className="pc-l">Dual-RGB Ensemble Ready</span>
          <span className="pc-t">93.01% Test Acc &middot; 6-Step Flow</span>
        </div>
        <button type="button" className="go" onClick={onDemoLogin}>
          Try Live Demo &rarr;
        </button>
      </div>
    </div>
  );
}
