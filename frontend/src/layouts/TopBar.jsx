import React from 'react';

const TopBar = ({ currentStep, activeTab, onChangeTab, onLogout, onNavigate, user }) => {
    const steps = [
        { id: 1, label: 'Upload' },
        { id: 2, label: 'Filter' },
        { id: 3, label: 'Segment' },
        { id: 4, label: 'Diagnose' },
        { id: 5, label: 'Classify' }
    ];

    return (
        <header className="med-navbar no-print">
            <div className="d-flex align-items-center gap-3">
                {/* Circular Retina Fundus Brand Orb + Lockup */}
                <div className="navbar-brand" style={{ cursor: 'pointer' }} onClick={() => onChangeTab('scan')}>
                    <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                        <defs>
                            <radialGradient id="navFundusGrad" cx="45%" cy="45%" r="55%">
                                <stop offset="0%" stopColor="#fde68a" />
                                <stop offset="48%" stopColor="#f97316" />
                                <stop offset="88%" stopColor="#9a3412" />
                                <stop offset="100%" stopColor="#1e3a8a" />
                            </radialGradient>
                        </defs>
                        <circle cx="20" cy="20" r="18" fill="url(#navFundusGrad)" stroke="#38bdf8" strokeWidth="2.5" />
                        <circle cx="23" cy="18" r="4.5" fill="#fff7ed" fillOpacity="0.9" />
                        <path d="M23 18C18 14 14 14 9 17M23 18C18 22 14 25 10 27M23 18C26 23 28 27 25 32" stroke="#7c2d12" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
                    </svg>
                    <span>RetinaCore</span>
                    <span className="text-muted fw-normal" style={{ fontSize: '1.1rem', opacity: 0.35 }}>|</span>
                    <span style={{ fontFamily: 'var(--font-serif-italic)', fontStyle: 'italic', fontWeight: 400, fontSize: '1.05rem', color: '#475569' }}>
                        DR Suite
                    </span>
                </div>

                {/* Frosted Mode Switcher Pills */}
                <div className="d-none d-md-flex rc-tab-well">
                    <button
                        type="button"
                        onClick={() => onChangeTab('scan')}
                        className={`rc-nav-tab ${activeTab === 'scan' ? 'active' : ''}`}
                    >
                        <i className="bi bi-qr-code-scan"></i>
                        <span>Single Scan</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onChangeTab('batch')}
                        className={`rc-nav-tab ${activeTab === 'batch' ? 'active' : ''}`}
                    >
                        <i className="bi bi-layers"></i>
                        <span>Batch Screening</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onChangeTab('analytics')}
                        className={`rc-nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
                    >
                        <i className="bi bi-bar-chart-fill"></i>
                        <span>History &amp; Analytics</span>
                    </button>
                </div>
            </div>

            {/* Dashed 1-5 Stepper */}
            {activeTab === 'scan' && (
                <nav className="step-stepper d-none d-xl-flex" aria-label="Pipeline Steps">
                    {steps.map((step) => {
                        const isActive = currentStep === step.id;
                        const isDone = currentStep > step.id;
                        return (
                            <div
                                key={step.id}
                                className="d-flex align-items-center gap-2"
                                style={{ cursor: 'pointer' }}
                                onClick={() => onNavigate(step.id)}
                            >
                                <div className={`step-bubble ${isActive ? 'active' : ''} ${isDone ? 'completed' : ''}`}>
                                    {isDone ? <i className="bi bi-check-lg"></i> : step.id}
                                </div>
                                <span
                                    className="small fw-bold"
                                    style={{
                                        fontSize: '0.82rem',
                                        color: isActive ? '#0055ff' : isDone ? '#059669' : '#475569'
                                    }}
                                >
                                    {step.label}
                                </span>
                                {step.id < 5 && (
                                    <div style={{ width: '14px', borderTop: '1.5px dashed #cbd5e1', marginRight: '2px' }} />
                                )}
                            </div>
                        );
                    })}
                </nav>
            )}

            {/* Right Clinician Profile & Logout Button */}
            <div className="d-flex align-items-center gap-2 flex-shrink-0">
                <div className="d-none d-lg-flex align-items-center gap-2 px-2 text-slate-700">
                    <span
                        className="d-inline-flex align-items-center justify-content-center rounded-circle"
                        style={{ width: '28px', height: '28px', background: '#f1f5f9', color: '#334155', border: '1px solid #e2e8f0' }}
                    >
                        <i className="bi bi-person" style={{ fontSize: '14px' }}></i>
                    </span>
                    <div className="text-start" style={{ lineHeight: 1.15 }}>
                        <div className="fw-bold" style={{ fontSize: '0.8rem', color: '#0f172a' }}>{user?.name || 'Demo Clinician'}</div>
                    </div>
                </div>
                <button type="button" className="rc-nav-logout" onClick={onLogout}>
                    <i className="bi bi-box-arrow-right"></i>
                    <span>Logout</span>
                </button>
            </div>
        </header>
    );
};

export default TopBar;
