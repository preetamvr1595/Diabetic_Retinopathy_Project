import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../api/axiosConfig';
import TactileSelect from '../components/common/TactileSelect';

const BatchScreening = ({ user }) => {
    const [files, setFiles] = useState([]);
    const [eyeSide, setEyeSide] = useState('OU');
    const [saveCases, setSaveCases] = useState(true);
    const [loading, setLoading] = useState(false);
    const [batchResult, setBatchResult] = useState(null);
    const [error, setError] = useState('');

    const onDrop = useCallback((acceptedFiles) => {
        setFiles(acceptedFiles);
        setError('');
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        multiple: true
    });

    const runBatch = async () => {
        if (files.length === 0) return;
        setLoading(true);
        setError('');
        setBatchResult(null);

        const formData = new FormData();
        files.forEach((f) => formData.append('images', f));
        formData.append('save_cases', String(saveCases));
        formData.append('eye_side', eyeSide);
        formData.append('clinician_email', user?.email || '');
        formData.append('clinician_name', user?.name || 'Screening Clinician');

        try {
            const res = await api.post('/api/batch-screen', formData);
            setBatchResult(res.data);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Batch screening failed.');
        } finally {
            setLoading(false);
        }
    };

    const downloadCsv = () => {
        if (!batchResult?.results?.length) return;
        const headers = ['Filename', 'Case Code', 'Quality Score', 'Valid Fundus', 'Verdict', 'Stage', 'Confidence (%)', 'Consensus'];
        const rows = batchResult.results.map((r) => [
            `"${(r.filename || '').replace(/"/g, '""')}"`,
            r.case_code || '',
            r.quality_score ?? '',
            r.is_valid_fundus ?? '',
            `"${(r.verdict || r.error || '').replace(/"/g, '""')}"`,
            r.label || '',
            r.confidence != null ? (r.confidence * 100).toFixed(1) : '',
            r.consensus || ''
        ]);
        const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `retinacore-batch-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="animate-fade-in py-3">
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span className="med-badge badge-orange mb-2">Clinic Queue &middot; Multi-Image Runner</span>
                    <h2 className="h2 mb-1 rc-editorial-title">Batch <em>Screening</em></h2>
                    <p className="text-muted small mb-0">Screen multiple retinal fundus scans simultaneously with automatic non-retinal filtering</p>
                </div>
                {batchResult && (
                    <button className="btn-med btn-med-outline" onClick={downloadCsv}>
                        <i className="bi bi-download me-1"></i>
                        EXPORT CSV REPORT
                    </button>
                )}
            </div>

            <div className="med-card p-4 mb-4">
                {error && (
                    <div className="p-3 rounded-3 small fw-bold mb-3" style={{ background: '#fef2f2', border: '1.5px solid #0f172a', color: '#b91c1c' }}>
                        {error}
                    </div>
                )}

                <div className="row g-3 align-items-center mb-3">
                    <div className="col-md-4">
                        <label className="small fw-bold text-muted d-block mb-1" style={{ fontSize: '11px', letterSpacing: '0.08em' }}>EYE LATERALITY</label>
                        <TactileSelect
                            name="eye_side"
                            value={eyeSide}
                            onChange={(e) => setEyeSide(e.target.value)}
                            ariaLabel="Eye Laterality"
                            options={[
                                { value: 'OU', label: 'OU (Mixed / Both Eyes)' },
                                { value: 'OD', label: 'OD (Right Eye)' },
                                { value: 'OS', label: 'OS (Left Eye)' }
                            ]}
                        />
                    </div>
                    <div className="col-md-4">
                        <label className="small fw-bold text-muted d-block mb-1" style={{ fontSize: '11px', letterSpacing: '0.08em' }}>CLINIC PERSISTENCE</label>
                        <div className="form-check form-switch mt-2">
                            <input
                                className="form-check-input"
                                type="checkbox"
                                id="saveBatchSwitch"
                                checked={saveCases}
                                onChange={(e) => setSaveCases(e.target.checked)}
                            />
                            <label className="form-check-label small fw-semibold" htmlFor="saveBatchSwitch">
                                Auto-save scans to Case History DB
                            </label>
                        </div>
                    </div>
                    <div className="col-md-4 text-md-end">
                        <button
                            className="btn-med btn-med-primary w-100 justify-content-center"
                            style={{ height: '48px' }}
                            disabled={loading || files.length === 0}
                            onClick={runBatch}
                        >
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm"></span>
                                    <span className="ms-2">SCREENING {files.length} IMAGES...</span>
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-play-fill"></i>
                                    RUN BATCH ({files.length} SELECTED)
                                </>
                            )}
                        </button>
                    </div>
                </div>

                <div
                    {...getRootProps()}
                    className="p-4 rounded-4 text-center rc-dropzone-tactile"
                    style={{
                        cursor: 'pointer',
                        border: isDragActive ? '2px dashed #0041ca' : '2px dashed #0f172a',
                        background: isDragActive ? '#e0ecff' : '#f8fbff'
                    }}
                >
                    <input {...getInputProps()} />
                    <i className="bi bi-folder-plus fs-1 text-primary mb-2 d-block"></i>
                    <div className="fw-bold text-main">
                        {files.length > 0 ? `${files.length} retinal image(s) queued` : 'Drop multiple fundus images here or click to select'}
                    </div>
                    <div className="small text-muted">Ideal for screening camps and clinic batch workflows</div>
                </div>
            </div>

            {batchResult && (
                <div className="med-card p-4">
                    <div className="row g-3 mb-4">
                        <div className="col-md-3">
                            <div className="p-3 rounded-4 text-center" style={{ background: '#eff6ff', border: '1.5px solid #0f172a' }}>
                                <div className="h2 fw-bold text-primary mb-0">{batchResult.total_processed}</div>
                                <div className="small fw-bold text-muted" style={{ fontSize: '11px' }}>TOTAL SCREENED</div>
                            </div>
                        </div>
                        {Object.entries(batchResult.stage_counts || {}).map(([stage, count], idx) => {
                            const tints = ['#ecfdf5', '#fff7ed', '#f5f3ff', '#eff6ff', '#f1f5f9'];
                            return (
                                <div key={stage} className="col-md-3">
                                    <div className="p-3 rounded-4 text-center" style={{ background: tints[idx % tints.length], border: '1.5px solid #0f172a' }}>
                                        <div className="h2 fw-bold text-main mb-0">{count}</div>
                                        <div className="small fw-bold text-muted" style={{ fontSize: '11px' }}>{stage.replace(/_/g, ' ').toUpperCase()}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="small fw-bold">File</th>
                                    <th className="small fw-bold">Case Code</th>
                                    <th className="small fw-bold text-center">Quality</th>
                                    <th className="small fw-bold">Verdict</th>
                                    <th className="small fw-bold text-center">Confidence</th>
                                    <th className="small fw-bold text-end">Consensus</th>
                                </tr>
                            </thead>
                            <tbody>
                                {batchResult.results.map((r, i) => (
                                    <tr key={i}>
                                        <td className="small fw-bold text-main">{r.filename}</td>
                                        <td className="small text-muted">{r.case_code || '—'}</td>
                                        <td className="text-center small">
                                            {r.quality_score != null ? (
                                                <span className={`med-badge ${r.is_valid_fundus ? 'badge-blue' : 'badge-pink'}`}>
                                                    {r.quality_score}/100
                                                </span>
                                            ) : 'Error'}
                                        </td>
                                        <td className="small fw-bold">
                                            {r.status === 'rejected' ? (
                                                <span style={{ color: '#c2410c' }}>REJECTED: {r.error}</span>
                                            ) : r.status === 'error' ? (
                                                <span className="text-danger">{r.error}</span>
                                            ) : (
                                                <span style={{ color: r.label === 'No_DR' ? '#059669' : '#c2410c' }}>
                                                    {r.dr_binary ? `${r.dr_binary} — ` : ''}{r.verdict}
                                                </span>
                                            )}
                                        </td>
                                        <td className="text-center small fw-bold text-primary">
                                            {r.confidence != null ? `${(r.confidence * 100).toFixed(1)}%` : '—'}
                                        </td>
                                        <td className="text-end small fw-bold text-muted">{r.consensus || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BatchScreening;
