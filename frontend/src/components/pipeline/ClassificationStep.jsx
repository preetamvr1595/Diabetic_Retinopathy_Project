import React, { useEffect, useState } from 'react';
import { getWithRestore } from '../../api/axiosConfig';

const ClassificationStep = ({ imageId, imageBase64, onReset, onNext = () => { } }) => {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        const fetchClassification = async () => {
            setLoading(true);
            setErrorMsg('');
            try {
                const res = await getWithRestore(`/api/classify/${imageId}`, imageId, imageBase64);
                if (res.data && !res.data.error) {
                    setResult(res.data);
                    setLoading(false);
                } else {
                    setErrorMsg(res.data?.error || '');
                    setResult(null);
                    setLoading(false);
                }
            } catch (err) {
                console.error(err);
                const msg = err.response?.data?.error || (err.response?.status === 404 ? 'Uploaded scan session expired on the server. Please re-upload your retinal image.' : err.message);
                setErrorMsg(msg || '');
                setResult(null);
                setLoading(false);
            }
        };
        fetchClassification();
    }, [imageId, retryCount]);

    const handleRetry = () => {
        setRetryCount(prev => prev + 1);
    };

    if (loading) return (
        <div className="text-center py-5 d-flex flex-column align-items-center">
            <div className="med-card p-5 shadow-lg border-0" style={{ maxWidth: '400px' }}>
                <div className="spinner-border text-primary mb-4" role="status" style={{ width: '3rem', height: '3rem' }}></div>
                <h4 className="fw-bold h5">FINALIZING CLINICAL STUDY...</h4>
                <p className="text-muted small">Aggregating multi-model severity consensus</p>
            </div>
        </div>
    );

    const getSeverityDetails = (label) => {
        const configs = {
            'No_DR': { id: 'STAGE 0', color: 'badge-blue', text: 'NORMAL', full: 'No Diabetic Retinopathy' },
            'Mild_DR': { id: 'STAGE 1', color: 'badge-pink', text: 'MILD', full: 'Mild Non-Proliferative DR' },
            'Moderate_DR': { id: 'STAGE 2', color: 'badge-pink', text: 'MODERATE', full: 'Moderate Non-Proliferative DR' },
            'Severe_DR': { id: 'STAGE 3', color: 'badge-pink', text: 'SEVERE', full: 'Severe Non-Proliferative DR' },
            'Proliferative_DR': { id: 'STAGE 4', color: 'badge-pink', text: 'PROLIFERATIVE', full: 'Proliferative Diabetic Retinopathy' }
        };
        return configs[label] || { id: '---', color: 'badge-blue', text: 'UNKNOWN', full: 'Analyzing Pathology' };
    };

    const { id, color, text, full } = getSeverityDetails(result?.label);
    const confidenceScore = (result?.confidence * 100) || 0;
    const modelsList = Array.isArray(result?.models) ? result.models : [];
    const probs = result?.probabilities || {};
    const ensembleBenchmark = result?.benchmark_metrics?.ensemble_rgb;

    if (!result && !loading) return (
        <div className="text-center py-5 d-flex flex-column align-items-center">
            <div className="med-card p-5 shadow-lg border-0 bg-danger bg-opacity-10" style={{ maxWidth: '400px' }}>
                <i className="bi bi-bar-chart-steps text-danger display-4 mb-3"></i>
                <h4 className="fw-bold h5 text-danger">CLASSIFICATION FAILED</h4>
                <p className="text-muted small mb-4">
                    {errorMsg || 'Final severity index calculation could not be completed.'}
                </p>
                <div className="d-flex flex-column gap-2">
                    <button className="btn-med btn-med-outline w-100" onClick={handleRetry}>
                        <i className="bi bi-arrow-clockwise me-2"></i>
                        RETRY CLASSIFICATION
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

    return (
        <div className="animate-fade-in py-3">
            <div className="text-center mb-4">
                <div
                    className="d-inline-flex p-3 rounded-circle mb-2"
                    style={{ background: '#e0ecff', color: '#0041ca', border: '2px solid #0f172a', boxShadow: '3px 3px 0 #0f172a' }}
                >
                    <i className="bi bi-graph-up-arrow fs-3"></i>
                </div>
                <h2 className="h2 mb-1 rc-editorial-title">Vascular Severity <em>Index</em></h2>
                <p className="text-muted small mb-0">Multi-model ICDR consensus grading across the dual-RGB ensemble</p>
            </div>

            <div className="row g-4 justify-content-center">
                <div className="col-lg-10">
                    <div className="med-card p-4 p-sm-5 text-center mb-4">
                        <div className="mb-4">
                            <div className="d-flex justify-content-center gap-2 flex-wrap mb-3">
                                <span className={`med-badge ${color} px-4 py-2`} style={{ fontSize: '0.85rem' }}>{id}</span>
                                {result?.consensus && (
                                    <span className="med-badge badge-blue px-3 py-2" style={{ fontSize: '0.85rem' }}>
                                        {result.consensus.toUpperCase()} CONSENSUS
                                    </span>
                                )}
                            </div>
                            <h1 className="display-4 fw-bold text-main mb-2" style={{ letterSpacing: '-0.04em' }}>{text}</h1>
                            <p className="text-muted fw-bold small">{full.toUpperCase()}</p>
                        </div>

                        <div className="row g-4 mt-2">
                            <div className="col-md-6">
                                <div className="p-4 rounded-4 text-start h-100" style={{ background: '#f4f8ff', border: '1.5px solid #0f172a' }}>
                                    <div className="small fw-bold text-muted mb-3 d-flex justify-content-between">
                                        <span>ENSEMBLE CONFIDENCE</span>
                                        <span className="text-primary">{confidenceScore.toFixed(1)}%</span>
                                    </div>
                                    <div className="bg-white rounded-pill p-1 overflow-hidden mb-3" style={{ height: '14px', border: '1.5px solid #0f172a' }}>
                                        <div className="h-100 bg-primary rounded-pill" style={{ width: `${confidenceScore}%`, transition: 'width 1s ease-out' }}></div>
                                    </div>

                                    {Object.keys(probs).length > 0 && (
                                        <div className="d-flex flex-column gap-2 mt-3">
                                            {Object.entries(probs).map(([cls, p]) => (
                                                <div key={cls} className="d-flex justify-content-between align-items-center small">
                                                    <span className="text-muted">{cls.replace(/_/g, ' ')}</span>
                                                    <span className="fw-bold text-main">{(p * 100).toFixed(1)}%</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="col-md-6">
                                <div className="p-4 rounded-4 text-start h-100" style={{ background: '#f4f8ff', border: '1.5px solid #0f172a' }}>
                                    <h6 className="small fw-bold text-muted mb-3">ENSEMBLE MODEL BREAKDOWN</h6>
                                    <div className="d-flex flex-column gap-2">
                                        {modelsList.map((m, idx) => (
                                            <div key={idx} className="d-flex justify-content-between align-items-center bg-white px-3 py-2 rounded-3" style={{ border: '1.5px solid #0f172a' }}>
                                                <span className="small fw-bold text-main">{m.name}</span>
                                                <span className="small fw-bold text-primary">
                                                    {m.predicted_class.replace(/_/g, ' ')} ({(m.confidence * 100).toFixed(1)}%)
                                                </span>
                                            </div>
                                        ))}
                                        {ensembleBenchmark && (
                                            <div className="d-flex justify-content-between align-items-center pt-2 mt-1" style={{ borderTop: '1px solid #cbd5e1' }}>
                                                <span className="small text-muted" style={{ fontSize: '11.5px' }}>HELD-OUT BENCHMARK</span>
                                                <span className="small fw-bold" style={{ color: '#059669', fontSize: '12px' }}>
                                                    {(ensembleBenchmark.accuracy * 100).toFixed(1)}% Acc &middot; Kappa {ensembleBenchmark.quadratic_kappa}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 pt-2">
                            <button className="btn-med btn-med-primary px-5" style={{ height: '52px' }} onClick={() => onNext(result)}>
                                COMMIT TO PATIENT FILE &amp; GENERATE REPORT
                                <i className="bi bi-file-earmark-medical ms-1"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClassificationStep;
