import React, { useEffect, useState } from 'react';
import { getWithRestore } from '../../api/axiosConfig';
import { motion } from 'framer-motion';

const DiagnosisStep = ({ imageId, imageBase64, onReset, onNext }) => {
    const [diagnosis, setDiagnosis] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        const fetchDiagnosis = async () => {
            setLoading(true);
            setErrorMsg('');
            try {
                const res = await getWithRestore(`/api/diagnose/${imageId}`, imageId, imageBase64);
                if (res.data && !res.data.error) {
                    setDiagnosis(res.data);
                    setLoading(false);
                } else {
                    setErrorMsg(res.data?.error || '');
                    setDiagnosis(null);
                    setLoading(false);
                }
            } catch (err) {
                console.error(err);
                const msg = err.response?.data?.error || (err.response?.status === 404 ? 'Uploaded scan session expired on the server. Please re-upload your retinal image.' : err.message);
                setErrorMsg(msg || '');
                setDiagnosis(null);
                setLoading(false);
            }
        };
        fetchDiagnosis();
    }, [imageId, retryCount]);

    const handleRetry = () => {
        setRetryCount(prev => prev + 1);
    };

    if (loading) return (
        <div className="text-center py-5 d-flex flex-column align-items-center">
            <div className="med-card p-5 shadow-lg border-0" style={{ maxWidth: '400px' }}>
                <div className="spinner-border text-primary mb-4" role="status" style={{ width: '3rem', height: '3rem' }}></div>
                <h4 className="fw-bold h5">CLINICAL DIAGNOSIS...</h4>
                <p className="text-muted small">Running multi-model ensemble &amp; Grad-CAM pathology detection</p>
            </div>
        </div>
    );

    if (!diagnosis && !loading) return (
        <div className="text-center py-5 d-flex flex-column align-items-center">
            <div className="med-card p-5 shadow-lg border-0 bg-danger bg-opacity-10" style={{ maxWidth: '400px' }}>
                <i className="bi bi-activity text-danger display-4 mb-3"></i>
                <h4 className="fw-bold h5 text-danger">DIAGNOSIS INTERRUPTED</h4>
                <p className="text-muted small mb-4">
                    {errorMsg || 'The diagnostic engine returned an empty result. Please retry.'}
                </p>
                <div className="d-flex flex-column gap-2">
                    <button className="btn-med btn-med-outline w-100" onClick={handleRetry}>
                        <i className="bi bi-arrow-clockwise me-2"></i>
                        RETRY DIAGNOSIS
                    </button>
                    {onReset && (
                        <button className="btn-med btn-med-primary w-100" onClick={onReset}>
                            <i className="bi bi-cloud-arrow-up me-2"></i>
                            UPLOAD NEW SCAN
                        </button>
                    )}
                </div>
            </div>
        </div>
    );

    const isHealthy = diagnosis?.verdict?.toLowerCase()?.includes('no dr');
    const modelsList = Array.isArray(diagnosis?.models) ? diagnosis.models : [];

    return (
        <div className="animate-fade-in py-3">
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span className="med-badge badge-orange mb-2">Step 04 &middot; 50/50 RGB Fusion + Grad-CAM</span>
                    <h2 className="h2 mb-1 rc-editorial-title">Multi-Model <em>Diagnosis</em></h2>
                    <p className="text-muted small mb-0">Ensemble pathology detection with visual lesion attribution</p>
                </div>
                <button
                    className="btn-med btn-med-primary"
                    onClick={() => onNext(diagnosis)}
                    disabled={!diagnosis || !!diagnosis?.error}
                >
                    PROCEED TO CLASSIFICATION
                    <i className="bi bi-chevron-right"></i>
                </button>
            </div>

            <div className="row g-4 mb-4">
                <div className={diagnosis?.gradcam ? 'col-lg-7' : 'col-lg-12'}>
                    <div className="med-card p-4 p-sm-5 text-center h-100">
                        <div className="mb-4">
                            <div
                                className="d-inline-flex p-4 rounded-circle mb-3"
                                style={{
                                    background: isHealthy ? '#dcfce7' : '#ffedd5',
                                    color: isHealthy ? '#059669' : '#c2410c',
                                    border: '2px solid #0f172a',
                                    boxShadow: '3px 3px 0 #0f172a'
                                }}
                            >
                                <i className={`bi ${isHealthy ? 'bi-shield-check' : 'bi-exclamation-triangle'} display-4`}></i>
                            </div>
                            <h4 className="fw-bold h3 mb-2">Diagnostic Verdict</h4>
                            <div className="d-flex justify-content-center gap-2 align-items-center flex-wrap mb-4">
                                <span className="med-badge badge-blue px-3 py-2" style={{ fontSize: '0.9rem' }}>
                                    {diagnosis?.verdict?.toUpperCase() || 'ERROR'}
                                </span>
                                {diagnosis?.consensus && (
                                    <span className="med-badge badge-pink px-3 py-2">
                                        {diagnosis.consensus.toUpperCase()} CONSENSUS
                                    </span>
                                )}
                            </div>

                            {/* Confidence Index */}
                            <div className="mx-auto" style={{ maxWidth: '420px' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="small fw-bold text-muted" style={{ fontSize: '11px' }}>ENSEMBLE CONFIDENCE INDEX</span>
                                    <span className="small fw-bold text-primary">{(diagnosis?.confidence * 100).toFixed(1)}%</span>
                                </div>
                                <div className="rounded-pill p-1 overflow-hidden" style={{ height: '14px', background: '#eff6ff', border: '1.5px solid #0f172a' }}>
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${diagnosis?.confidence * 100}%` }}
                                        transition={{ duration: 1, ease: 'easeOut' }}
                                        className="h-100 bg-primary rounded-pill"
                                    ></motion.div>
                                </div>
                            </div>
                        </div>

                        {modelsList.length > 0 && (
                            <div className="text-start mt-4">
                                <h6 className="small fw-bold text-muted mb-3">ATTACHED MODEL VOTES ({modelsList.length})</h6>
                                <div className="d-flex flex-column gap-2">
                                    {modelsList.map((m, idx) => (
                                        <div
                                            key={idx}
                                            className="d-flex justify-content-between align-items-center p-3 rounded-3"
                                            style={{ background: '#f4f8ff', border: '1.5px solid #0f172a' }}
                                        >
                                            <div>
                                                <div className="small fw-bold text-main">{m.name}</div>
                                                <div className="text-muted" style={{ fontSize: '11px', fontWeight: 600 }}>
                                                    Weight: {(m.weight * 100).toFixed(0)}%
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <span className="med-badge badge-blue me-2">{m.predicted_class.replace(/_/g, ' ')}</span>
                                                <span className="small fw-bold text-primary">{(m.confidence * 100).toFixed(1)}%</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {diagnosis?.gradcam && (
                    <div className="col-lg-5">
                        <div className="med-card med-card-blue p-4 h-100 d-flex flex-column">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <span className="small fw-bold text-muted">AI ATTENTION MAP</span>
                                <span className="med-badge badge-blue">GRAD-CAM</span>
                            </div>
                            <div
                                className="rounded-4 p-2 text-center flex-grow-1 d-flex align-items-center justify-content-center"
                                style={{ background: '#061331', border: '2px solid #0f172a' }}
                            >
                                <img
                                    src={`data:image/jpeg;base64,${diagnosis.gradcam}`}
                                    alt="Grad-CAM Attention Heatmap"
                                    className="img-fluid rounded-3"
                                    style={{ maxHeight: '340px' }}
                                />
                            </div>
                            <p className="small text-muted mt-3 mb-0">
                                Warmer regions (red/yellow) highlight retinal features contributing most strongly to the ensemble decision.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DiagnosisStep;
