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
            <div className="d-flex align-items-center gap-4">
                <div className="navbar-brand" style={{ cursor: 'pointer' }} onClick={() => onChangeTab('scan')}>
                    <span
                        className="d-inline-flex align-items-center justify-content-center"
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '9px',
                            background: '#0041ca',
                            color: '#ffffff',
                            border: '2px solid #1a1a1a'
                        }}
                    >
                        <i className="bi bi-eye" style={{ fontSize: '15px' }}></i>
                    </span>
                    <span>RetinaCore</span>
                    <span className="text-muted fw-normal" style={{ fontSize: '1.1rem' }}>&times;</span>
                    <span style={{ fontFamily: 'var(--font-serif-italic)', fontStyle: 'italic', fontWeight: 400, fontSize: '1.1rem' }}>
                        DR Suite
                    </span>
                </div>

                <div
                    className="d-none d-md-flex p-1 rounded-pill gap-1"
                    style={{ background: '#e4e4d0', border: '1.5px solid #1a1a1a' }}
                >
                    <button
                        type="button"
                        onClick={() => onChangeTab('scan')}
                        className="btn btn-sm rounded-pill px-3 fw-bold"
                        style={activeTab === 'scan' ? { background: '#1a1a1a', color: '#ffffeb', border: 0 } : { color: '#4a4a43', background: 'transparent', border: 0 }}
                    >
                        <i className="bi bi-eye me-1"></i> Single Scan
                    </button>
                    <button
                        type="button"
                        onClick={() => onChangeTab('batch')}
                        className="btn btn-sm rounded-pill px-3 fw-bold"
                        style={activeTab === 'batch' ? { background: '#1a1a1a', color: '#ffffeb', border: 0 } : { color: '#4a4a43', background: 'transparent', border: 0 }}
                    >
                        <i className="bi bi-collection me-1"></i> Batch Screening
                    </button>
                    <button
                        type="button"
                        onClick={() => onChangeTab('analytics')}
                        className="btn btn-sm rounded-pill px-3 fw-bold"
                        style={activeTab === 'analytics' ? { background: '#1a1a1a', color: '#ffffeb', border: 0 } : { color: '#4a4a43', background: 'transparent', border: 0 }}
                    >
                        <i className="bi bi-bar-chart-line me-1"></i> History &amp; Analytics
                    </button>
                </div>
            </div>

            {activeTab === 'scan' && (
                <nav className="step-stepper d-none d-xl-flex" aria-label="Pipeline Steps">
                    {steps.map((step) => (
                        <div
                            key={step.id}
                            className="d-flex align-items-center gap-2"
                            style={{ cursor: 'pointer' }}
                            onClick={() => onNavigate(step.id)}
                        >
                            <div className={`step-bubble ${currentStep === step.id ? 'active' : ''} ${currentStep > step.id ? 'completed' : ''}`}>
                                {currentStep > step.id ? <i className="bi bi-check-lg"></i> : step.id}
                            </div>
                            <span
                                className="small fw-bold"
                                style={{
                                    color: currentStep === step.id ? '#0041ca' : currentStep > step.id ? '#034f46' : '#5a5a52'
                                }}
                            >
                                {step.label}
                            </span>
                            {step.id < 5 && <div style={{ width: '14px', height: '2px', background: '#c9c9b8' }}></div>}
                        </div>
                    ))}
                </nav>
            )}

            <div className="d-flex align-items-center gap-3">
                <div className="d-none d-md-block text-end">
                    <div className="small fw-bold text-main" style={{ letterSpacing: '-0.01em' }}>{user?.name || 'Authorized User'}</div>
                    <div className="text-muted" style={{ fontSize: '10.5px', fontWeight: 600 }}>{user?.email || 'CLINICAL ACCOUNT'}</div>
                </div>
                <button className="btn-med btn-med-outline" style={{ height: '40px', padding: '0 14px', fontSize: '13px' }} onClick={onLogout}>
                    <i className="bi bi-box-arrow-right"></i>
                    Logout
                </button>
            </div>
        </header>
    );
};

export default TopBar;
