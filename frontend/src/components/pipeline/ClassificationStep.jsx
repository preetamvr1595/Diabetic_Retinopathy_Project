import React, { useEffect, useState } from 'react';
import api from '../../api/axiosConfig';

const ClassificationStep = ({ imageId, onNext = () => { } }) => {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        const fetchClassification = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/api/classify/${imageId}`);
                if (res.data && !res.data.error) {
                    setResult(res.data);
                    setLoading(false);
                } else {
                    setResult(null);
                    setLoading(false);
                }
            } catch (err) {
                console.error(err);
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
                <p className="text-muted small mb-4">Final severity index calculation could not be completed.</p>
                <button className="btn-med btn-med-outline w-100" onClick={handleRetry}>
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    RETRY CLASSIFICATION
                </button>
            </div>
        </div>
    );

    return (
        <div className="animate-fade-in py-4">
            <div className="text-center mb-5">
                <div className="d-inline-flex p-3 rounded-circle bg-primary bg-opacity-10 text-primary mb-2">
                    <i className="bi bi-graph-up-arrow fs-2"></i>
                </div>
                <h2 className="fw-bold h3 mb-1">VASCULAR SEVERITY INDEX</h2>
                <p className="text-muted small">Multi-model consensus grading based on RGB retinal features</p>
            </div>

            <div className="row g-4 justify-content-center">
                <div className="col-lg-10">
                    <div className="med-card p-5 shadow-lg border-0 text-center mb-4">
                        <div className="mb-4">
                            <div className="d-flex justify-content-center gap-2 mb-3">
                                <span className={`med-badge ${color} px-4 py-2 fs-6`}>{id}</span>
                                {result?.consensus && (
                                    <span className="med-badge badge-blue px-3 py-2 fs-6">
                                        {result.consensus.toUpperCase()} CONSENSUS
                                    </span>
                                )}
                            </div>
                            <h1 className="display-3 fw-bold text-main mb-2">{text}</h1>
                            <p className="text-muted fw-bold">{full.toUpperCase()}</p>
                        </div>

                        <div className="row g-4 mt-2">
                            <div className="col-md-6">
                                <div className="p-4 bg-light rounded-4 border text-start h-100">
                                    <div className="small fw-bold text-muted mb-3 d-flex justify-content-between">
                                        <span>ENSEMBLE CONFIDENCE</span>
                                        <span className="text-primary">{confidenceScore.toFixed(1)}%</span>
                                    </div>
                                    <div className="bg-white rounded-pill p-1 shadow-sm overflow-hidden mb-3" style={{ height: '14px' }}>
                                        <div className="h-100 bg-primary rounded-pill" style={{ width: `${confidenceScore}%`, transition: 'width 1s ease-out' }}></div>
                                    </div>

                                    {Object.keys(probs).length > 0 && (
                                        <div className="d-flex flex-column gap-2 mt-3">
                                            {Object.entries(probs).map(([cls, p]) => (
                                                <div key={cls} className="d-flex justify-content-between align-items-center smaller">
                                                    <span className="text-muted">{cls.replace(/_/g, ' ')}</span>
                                                    <span className="fw-bold text-main">{(p * 100).toFixed(1)}%</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="col-md-6">
                                <div className="p-4 bg-light rounded-4 border text-start h-100">
                                    <h6 className="small fw-bold text-muted mb-3">ENSEMBLE MODEL BREAKDOWN</h6>
                                    <div className="d-flex flex-column gap-2">
                                        {modelsList.map((m, idx) => (
                                            <div key={idx} className="d-flex justify-content-between align-items-center bg-white px-3 py-2 rounded-3 border">
                                                <span className="smaller fw-bold text-main">{m.name}</span>
                                                <span className="smaller fw-bold text-primary">
                                                    {m.predicted_class.replace(/_/g, ' ')} ({(m.confidence * 100).toFixed(1)}%)
                                                </span>
                                            </div>
                                        ))}
                                        {ensembleBenchmark && (
                                            <div className="d-flex justify-content-between align-items-center pt-2 border-top mt-1">
                                                <span className="smaller text-muted">HELD-OUT TEST BENCHMARK</span>
                                                <span className="smaller fw-bold text-success">
                                                    {(ensembleBenchmark.accuracy * 100).toFixed(1)}% Acc &middot; Kappa {ensembleBenchmark.quadratic_kappa}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-5">
                            <button className="btn-med btn-med-primary px-5 py-3 shadow-sm" onClick={() => onNext(result)}>
                                COMMIT TO PATIENT FILE &amp; GENERATE REPORT
                                <i className="bi bi-file-earmark-medical ms-2"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClassificationStep;
