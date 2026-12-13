import React, { useState, useEffect } from 'react';
import { getWithRestore } from '../../api/axiosConfig';

const SegmentationStep = ({ imageId, imageBase64, onReset, onNext = () => { } }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [showOverlay, setShowOverlay] = useState(true);
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        const fetchSegmentation = async () => {
            setLoading(true);
            setErrorMsg('');
            try {
                const res = await getWithRestore(`/api/segment/${imageId}`, imageId, imageBase64);
                if (res.data && !res.data.error) {
                    setData(res.data);
                    setLoading(false);
                } else {
                    setErrorMsg(res.data?.error || '');
                    setData(null);
                    setLoading(false);
                }
            } catch (err) {
                console.error("Segmentation API Error:", err);
                const msg = err.response?.data?.error || (err.response?.status === 404 ? 'Uploaded scan session expired on the server. Please re-upload your retinal image.' : err.message);
                setErrorMsg(msg || '');
                setData(null);
                setLoading(false);
            }
        };
        fetchSegmentation();
    }, [imageId, retryCount]);

    const handleRetry = () => {
        setRetryCount(prev => prev + 1);
    };

    if (loading) return (
        <div className="text-center py-5 d-flex flex-column align-items-center">
            <div className="med-card p-5 shadow-lg border-0" style={{ maxWidth: '400px' }}>
                <div className="spinner-border text-primary mb-4" role="status" style={{ width: '3rem', height: '3rem' }}></div>
                <h4 className="fw-bold h5">VASCULAR MAPPING...</h4>
                <p className="text-muted small">Running Attention U-Net retinal vessel segmentation</p>
            </div>
        </div>
    );

    if (!data && !loading) return (
        <div className="text-center py-5 d-flex flex-column align-items-center">
            <div className="med-card p-5 shadow-lg border-0 bg-danger bg-opacity-10" style={{ maxWidth: '400px' }}>
                <i className="bi bi-exclamation-octagon text-danger display-4 mb-3"></i>
                <h4 className="fw-bold h5 text-danger">SEGMENTATION FAILED</h4>
                <p className="text-muted small mb-4">
                    {errorMsg || 'The AI engine was unable to process the vascular tree. This may be due to a server timeout or invalid image data.'}
                </p>
                <div className="d-flex flex-column gap-2">
                    <button className="btn-med btn-med-outline w-100" onClick={handleRetry}>
                        <i className="bi bi-arrow-clockwise me-2"></i>
                        RETRY PROCESS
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

    const engineName = data?.metrics?.engine || 'Attention U-Net';
    const mappingConf = data?.metrics?.confidence != null
        ? `${(data.metrics.confidence * 100).toFixed(1)}%`
        : '—';
    const vesselDensity = data?.metrics?.vessel_density_pct != null
        ? `${data.metrics.vessel_density_pct}%`
        : '—';

    return (
        <div className="animate-fade-in py-3">
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span className="med-badge badge-mint mb-2">Step 03 &middot; Attention U-Net</span>
                    <h2 className="h2 mb-1 rc-editorial-title">Clinical <em>Segmentation</em></h2>
                    <p className="text-muted small mb-0">Structural isolation of the retinal vascular tree ({engineName})</p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    <button
                        className={`btn-med ${showOverlay ? 'btn-med-secondary' : 'btn-med-outline'}`}
                        onClick={() => setShowOverlay(!showOverlay)}
                        disabled={!data}
                    >
                        <i className={`bi bi-eye${showOverlay ? '-slash' : ''}`}></i>
                        {showOverlay ? 'VIEW BINARY MASK' : 'SHOW VESSEL OVERLAY'}
                    </button>
                    <button className="btn-med btn-med-primary" onClick={() => onNext(data)} disabled={!data}>
                        PROCEED TO DIAGNOSIS
                        <i className="bi bi-chevron-right"></i>
                    </button>
                </div>
            </div>

            <div className="row g-4 mb-4">
                <div className="col-lg-6">
                    <div className="med-card med-card-cream p-4 h-100">
                        <div className="mb-3 d-flex justify-content-between align-items-center">
                            <span className="small fw-bold text-muted">SOURCE FUNDUS</span>
                            <span className="med-badge badge-orange">ORIGINAL</span>
                        </div>
                        <div className="position-relative overflow-hidden rounded-4" style={{ minHeight: '280px', border: '2px solid #0f172a', background: '#061331' }}>
                            {data?.original ? (
                                <img src={`data:image/jpeg;base64,${data.original}`} className="img-fluid w-100" alt="Original" />
                            ) : (
                                <div className="d-flex align-items-center justify-content-center h-100 text-muted small">No Preview Available</div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="col-lg-6">
                    <div className="med-card med-card-blue p-4 h-100">
                        <div className="mb-3 d-flex justify-content-between align-items-center">
                            <span className="small fw-bold text-muted">
                                {showOverlay && data?.overlay ? 'VASCULAR OVERLAY' : 'SEGMENTATION MASK'}
                            </span>
                            <span className="med-badge badge-blue">{engineName.toUpperCase()}</span>
                        </div>
                        <div className="position-relative overflow-hidden rounded-4" style={{ minHeight: '280px', border: '2px solid #0f172a', background: '#061331' }}>
                            {data?.mask ? (
                                <img
                                    src={`data:image/jpeg;base64,${showOverlay && data?.overlay ? data.overlay : data.mask}`}
                                    className="img-fluid w-100"
                                    alt="Vessel Segmentation"
                                />
                            ) : (
                                <div className="d-flex align-items-center justify-content-center h-100 text-muted small">Mask Generation Failed</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="med-card p-4">
                <div className="row align-items-center g-3">
                    <div className="col-md-6">
                        <div className="d-flex align-items-center gap-2 mb-2">
                            <i className="bi bi-info-circle text-primary"></i>
                            <span className="small fw-bold text-main">SEGMENTATION ANALYSIS SUMMARY</span>
                        </div>
                        <p className="text-muted small mb-0">
                            Vessel extraction executed via <strong>{engineName}</strong>. Measured retinal vascular coverage is <strong>{vesselDensity}</strong> across the image field.
                        </p>
                    </div>
                    <div className="col-md-3 text-md-end" style={{ borderLeft: '1.5px solid #e2e8f0' }}>
                        <div className="h2 fw-bold text-primary mb-0">{vesselDensity}</div>
                        <span className="small fw-bold text-muted" style={{ fontSize: '11px' }}>VESSEL DENSITY</span>
                    </div>
                    <div className="col-md-3 text-md-end" style={{ borderLeft: '1.5px solid #e2e8f0' }}>
                        <div className="h2 fw-bold text-main mb-0">{mappingConf}</div>
                        <span className="small fw-bold text-muted" style={{ fontSize: '11px' }}>MEAN CONFIDENCE</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SegmentationStep;
