import React, { useEffect, useState } from 'react';
import { getWithRestore } from '../../api/axiosConfig';
import { motion, AnimatePresence } from 'framer-motion';

const FilterStep = ({ imageId, imageBase64, onReset, onNext }) => {
    const [filters, setFilters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedFilter, setSelectedFilter] = useState("ACE_ME_Novel");
    const [errorMsg, setErrorMsg] = useState('');
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        const fetchFilters = async () => {
            setLoading(true);
            setErrorMsg('');
            try {
                const res = await getWithRestore(`/api/filters/${imageId}`, imageId, imageBase64);
                const data = Array.isArray(res.data) ? res.data : [];
                setFilters(data);

                if (data.find(f => f.name === 'ACE_ME_Novel')) {
                    setSelectedFilter('ACE_ME_Novel');
                } else if (data.length > 0) {
                    setSelectedFilter(data[0].name);
                }
                setLoading(false);
            } catch (err) {
                console.error(err);
                const msg = err.response?.data?.error || (err.response?.status === 404 ? 'Uploaded scan session expired on the server. Please re-upload your retinal image.' : err.message);
                setErrorMsg(msg || '');
                setFilters([]);
                setLoading(false);
            }
        };
        fetchFilters();
    }, [imageId, retryCount]);

    const handleRetry = () => {
        setRetryCount(prev => prev + 1);
    };

    if (loading) return (
        <div className="text-center py-5 d-flex flex-column align-items-center">
            <div className="med-card p-5 shadow-lg border-0" style={{ maxWidth: '400px' }}>
                <div className="spinner-border text-primary mb-4" role="status" style={{ width: '3rem', height: '3rem' }}></div>
                <h4 className="fw-bold h5">ENHANCING SOURCE...</h4>
                <p className="text-muted small">Applying clinical preprocessing filters</p>
            </div>
        </div>
    );

    const activeFilter = filters.find(f => f.name === selectedFilter) || (filters.length > 0 ? filters[0] : null);

    if (!loading && filters.length === 0) return (
        <div className="text-center py-5 d-flex flex-column align-items-center">
            <div className="med-card p-5 shadow-lg border-0 bg-danger bg-opacity-10" style={{ maxWidth: '400px' }}>
                <i className="bi bi-cpu text-danger display-4 mb-3"></i>
                <h4 className="fw-bold h5 text-danger">ENHANCEMENT FAILED</h4>
                <p className="text-muted small mb-4">
                    {errorMsg || 'The clinical preprocessing filters failed to initialize. Please verify the backend connection and image integrity.'}
                </p>
                <div className="d-flex flex-column gap-2">
                    <button className="btn-med btn-med-outline w-100" onClick={handleRetry}>
                        <i className="bi bi-arrow-clockwise me-2"></i>
                        RETRY PIPELINE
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
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span className="med-badge badge-pink mb-2">Step 02 &middot; 16 Clinical Filters</span>
                    <h2 className="h2 mb-1 rc-editorial-title">Image <em>Enhancement</em></h2>
                    <p className="text-muted small mb-0">Inspect ACE-ME, CLAHE, green-channel &amp; Ben Graham lesion views before vessel segmentation</p>
                </div>
                <button
                    className="btn-med btn-med-primary"
                    onClick={() => onNext(filters)}
                    disabled={filters.length === 0}
                >
                    PROCEED TO SEGMENTATION
                    <i className="bi bi-chevron-right"></i>
                </button>
            </div>

            <div className="row g-4 mb-4">
                <div className="col-lg-12">
                    <div className="med-card p-0 overflow-hidden">
                        <div className="row g-0">
                            {/* Study Selection Panel */}
                            <div className="col-md-4 col-lg-3 p-4" style={{ background: '#f4f8ff', borderRight: '2px solid #0f172a' }}>
                                <h6 className="small fw-bold text-muted mb-3 text-uppercase" style={{ letterSpacing: '0.1em' }}>
                                    Algorithm Selection
                                </h6>
                                <div className="d-flex flex-column gap-2 overflow-auto pe-1" style={{ maxHeight: '560px' }}>
                                    {filters.map((f, i) => {
                                        const isOn = selectedFilter === f.name;
                                        return (
                                            <div
                                                key={i}
                                                onClick={() => setSelectedFilter(f.name)}
                                                className="p-3 rounded-3 transition-all"
                                                style={{
                                                    cursor: 'pointer',
                                                    background: isOn ? '#e0ecff' : '#ffffff',
                                                    border: isOn ? '2px solid #0f172a' : '1.5px solid #94a3b8',
                                                    boxShadow: isOn ? '3px 3px 0 #0f172a' : 'none',
                                                    transform: isOn ? 'translate(-1px, -1px)' : 'none'
                                                }}
                                            >
                                                <div className="d-flex justify-content-between align-items-center mb-1">
                                                    <span className="small fw-bold text-main">
                                                        {f.name.replace(/_/g, ' ')}
                                                    </span>
                                                    {isOn && (
                                                        <span className="rounded-circle" style={{ width: '8px', height: '8px', background: '#0041ca' }}></span>
                                                    )}
                                                </div>
                                                <div className="text-muted fw-bold" style={{ fontSize: '10.5px' }}>
                                                    SSIM FIDELITY: {f.metrics?.SSIM?.toFixed(3)}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Viewport */}
                            <div className="col-md-8 col-lg-9 p-4 p-sm-5 bg-white">
                                <div className="text-center mb-4">
                                    <span className="med-badge badge-blue mb-2">{selectedFilter.replace(/_/g, ' ')}</span>
                                    <h4 className="fw-bold h5 mb-0">Active Enhancement Viewport</h4>
                                </div>

                                <div className="mx-auto" style={{ maxWidth: '480px' }}>
                                    <img
                                        src={`data:image/jpeg;base64,${activeFilter?.image}`}
                                        className="img-fluid rounded-4"
                                        style={{ width: '100%', height: 'auto', background: '#061331', border: '2px solid #0f172a' }}
                                        alt="Enhanced View"
                                    />
                                    <div className="mt-3 d-flex justify-content-between align-items-center px-1">
                                        <span className="small fw-bold text-muted" style={{ fontSize: '11.5px' }}>FUNDUS CONTRAST ENHANCEMENT</span>
                                        <span className="small fw-bold text-primary" style={{ fontSize: '11.5px' }}>SSIM {activeFilter?.metrics?.SSIM?.toFixed(4)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Validation Table */}
            <div className="med-card p-4">
                <div className="mb-3">
                    <h4 className="fw-bold h5 mb-1">Validation Metrics</h4>
                    <p className="text-muted small mb-0">Comparative performance analysis of all 16 enhancement algorithms</p>
                </div>

                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th className="small fw-bold py-3">Algorithm</th>
                                <th className="small fw-bold py-3 text-center">SSIM Fidelity</th>
                                <th className="small fw-bold py-3 text-center">PSNR (dB)</th>
                                <th className="small fw-bold py-3 text-center">MSE Error</th>
                                <th className="small fw-bold py-3 text-end">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filters.map((f, i) => (
                                <tr key={i} style={f?.name === selectedFilter ? { background: '#eff6ff' } : undefined}>
                                    <td className="py-3 fw-bold small text-main">{f?.name?.replace(/_/g, ' ')}</td>
                                    <td className="text-center py-3">
                                        <div className="d-flex align-items-center justify-content-center gap-3">
                                            <div className="flex-grow-1 rounded-pill overflow-hidden" style={{ maxWidth: '100px', height: '8px', background: '#e2e8f0', border: '1px solid #0f172a' }}>
                                                <div className="h-100 bg-primary" style={{ width: `${(f?.metrics?.SSIM || 0) * 100}%` }}></div>
                                            </div>
                                            <span className="small fw-bold text-main">{f?.metrics?.SSIM?.toFixed(4)}</span>
                                        </div>
                                    </td>
                                    <td className="text-center py-3 small text-muted">{f?.metrics?.PSNR?.toFixed(2)}</td>
                                    <td className="text-center py-3 small text-muted">{f?.metrics?.MSE?.toFixed(2)}</td>
                                    <td className="text-end py-3">
                                        {f?.name === selectedFilter ? (
                                            <span className="med-badge badge-pink">ACTIVE</span>
                                        ) : (
                                            <span className="small fw-bold text-muted">READY</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default FilterStep;
