import React, { useEffect, useState } from 'react';
import api from '../../api/axiosConfig';
import { motion } from 'framer-motion';

const DiagnosisStep = ({ imageId, onNext }) => {
    const [diagnosis, setDiagnosis] = useState(null);
    const [loading, setLoading] = useState(true);
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        const fetchDiagnosis = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/api/diagnose/${imageId}`);
                if (res.data && !res.data.error) {
                    setDiagnosis(res.data);
                    setLoading(false);
                } else {
                    setDiagnosis(null);
                    setLoading(false);
                }
            } catch (err) {
                console.error(err);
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
                <p className="text-muted small mb-4">The diagnostic engine returned an empty result. Please retry.</p>
                <button className="btn-med btn-med-outline w-100" onClick={handleRetry}>
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    RETRY DIAGNOSIS
                </button>
            </div>
        </div>
    );

    const isHealthy = diagnosis?.verdict?.toLowerCase()?.includes('no dr');
    const modelsList = Array.isArray(diagnosis?.models) ? diagnosis.models : [];

    return (
        <div className="animate-fade-in py-4">
            <div className="d-flex justify-content-between align-items-end mb-4">
                <div>
                    <h2 className="fw-bold h3 mb-1">IMAGE DIAGNOSIS</h2>
                    <p className="text-muted small mb-0">Multi-model ensemble screening with Grad-CAM explainability</p>
                </div>
                <button
                    className="btn-med btn-med-primary shadow-sm"
                    onClick={() => onNext(diagnosis)}
                    disabled={!diagnosis || !!diagnosis?.error}
                >
                    PROCEED TO CLASSIFICATION
                    <i className="bi bi-chevron-right"></i>
                </button>
            </div>

            <div className="row g-4 mb-4">
                <div className={diagnosis?.gradcam ? 'col-lg-7' : 'col-lg-12'}>
                    <div className="med-card p-5 text-center shadow-lg border-0 h-100">
                        <div className="mb-4">
                            <div className={`d-inline-flex p-4 rounded-circle mb-3 ${isHealthy ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'}`}>
                                <i className={`bi ${isHealthy ? 'bi-shield-check' : 'bi-exclamation-triangle'} display-4`}></i>
                            </div>
                            <h4 className="fw-bold h2 mb-1">DIAGNOSTIC VERDICT</h4>
                            <div className="d-flex justify-content-center gap-2 align-items-center mb-4">
                                <span className="med-badge badge-blue px-3 py-2 fs-5">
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
                                    <span className="smaller fw-bold text-muted">ENSEMBLE CONFIDENCE INDEX</span>
                                    <span className="smaller fw-bold text-primary">{(diagnosis?.confidence * 100).toFixed(1)}%</span>
                                </div>
                                <div className="bg-light rounded-pill p-1 shadow-sm overflow-hidden" style={{ height: '12px' }}>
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
                                        <div key={idx} className="d-flex justify-content-between align-items-center p-3 bg-light rounded-3 border">
                                            <div>
                                                <div className="small fw-bold text-main">{m.name}</div>
                                                <div className="smaller text-muted" style={{ fontSize: '11px' }}>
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
                        <div className="med-card med-card-blue p-4 shadow-lg border-0 h-100 d-flex flex-column">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <span className="small fw-bold text-muted">AI ATTENTION MAP</span>
                                <span className="med-badge badge-blue">GRAD-CAM</span>
                            </div>
                            <div className="bg-white rounded-4 p-2 border shadow-sm text-center flex-grow-1 d-flex align-items-center justify-content-center">
                                <img
                                    src={`data:image/jpeg;base64,${diagnosis.gradcam}`}
                                    alt="Grad-CAM Attention Heatmap"
                                    className="img-fluid rounded-3"
                                    style={{ maxHeight: '340px' }}
                                />
                            </div>
                            <p className="smaller text-muted mt-3 mb-0">
                                Warmer regions (red/yellow) highlight retinal features that contributed most strongly to the model prediction.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DiagnosisStep;
