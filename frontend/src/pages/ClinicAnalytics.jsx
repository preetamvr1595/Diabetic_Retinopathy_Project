import React, { useEffect, useState } from 'react';
import api from '../api/axiosConfig';
import { downloadSavedCaseReport } from '../utils/reportExport';
import TactileSelect from '../components/common/TactileSelect';

const ClinicAnalytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [cases, setCases] = useState([]);
    const [search, setSearch] = useState('');
    const [stageFilter, setStageFilter] = useState('ALL');
    const [selectedCase, setSelectedCase] = useState(null);
    const [loading, setLoading] = useState(true);
    const [downloadingId, setDownloadingId] = useState(null);

    const loadData = async () => {
        setLoading(true);
        try {
            const [aRes, cRes] = await Promise.all([
                api.get('/api/analytics'),
                api.get('/api/cases', { params: { q: search, stage: stageFilter } })
            ]);
            setAnalytics(aRes.data);
            setCases(Array.isArray(cRes.data) ? cRes.data : []);
        } catch (err) {
            console.error('Failed to load clinic analytics', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [stageFilter]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        loadData();
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/api/cases/${id}`);
            if (selectedCase?.id === id) setSelectedCase(null);
            loadData();
        } catch (err) {
            console.error('Delete failed', err);
        }
    };

    const openCaseDetail = async (id) => {
        try {
            const res = await api.get(`/api/cases/${id}`);
            setSelectedCase(res.data);
        } catch (err) {
            console.error('Failed to fetch case detail', err);
        }
    };

    const exportCasesCsv = () => {
        if (!cases.length) return;
        const headers = ['Case Code', 'Patient Name', 'Patient ID', 'Age', 'Eye', 'Stage', 'Verdict', 'Confidence (%)', 'Quality', 'Vessel Density (%)', 'Created At'];
        const rows = cases.map((c) => [
            c.case_code,
            `"${(c.patient_name || '').replace(/"/g, '""')}"`,
            `"${(c.patient_id || '').replace(/"/g, '""')}"`,
            c.patient_age || '',
            c.eye_side || '',
            c.label || '',
            `"${(c.verdict || '').replace(/"/g, '""')}"`,
            c.confidence != null ? (c.confidence * 100).toFixed(1) : '',
            c.quality_score ?? '',
            c.vessel_density_pct ?? '',
            c.created_at || ''
        ]);
        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `retinacore-cases-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const stageDist = analytics?.stage_distribution || {};
    const total = analytics?.total_cases || 0;

    return (
        <div className="animate-fade-in py-3">
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span className="med-badge badge-pink mb-2">Clinical Registry &middot; Population Trends</span>
                    <h2 className="h2 mb-1 rc-editorial-title">Clinic <em>Analytics</em> &amp; Case History</h2>
                    <p className="text-muted small mb-0">Persistent database of patient retinal screenings and population risk metrics</p>
                </div>
                <div className="d-flex gap-2">
                    <button className="btn-med btn-med-outline" onClick={loadData}>
                        <i className="bi bi-arrow-clockwise me-1"></i> REFRESH
                    </button>
                    <button className="btn-med btn-med-primary" onClick={exportCasesCsv} disabled={!cases.length}>
                        <i className="bi bi-download me-1"></i> EXPORT CSV
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="row g-3 mb-4">
                <div className="col-md-3">
                    <div className="med-card p-4 text-center" style={{ background: '#f5f3ff' }}>
                        <div className="h1 fw-bold text-main mb-1">{analytics?.total_cases ?? 0}</div>
                        <div className="small fw-bold text-muted" style={{ fontSize: '11px', letterSpacing: '0.08em' }}>TOTAL SCREENINGS</div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="med-card p-4 text-center" style={{ background: '#fff7ed' }}>
                        <div className="h1 fw-bold mb-1" style={{ color: '#c2410c' }}>{analytics?.high_risk_count ?? 0}</div>
                        <div className="small fw-bold text-muted" style={{ fontSize: '11px', letterSpacing: '0.08em' }}>URGENT (SEVERE / PDR)</div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="med-card p-4 text-center" style={{ background: '#eff6ff' }}>
                        <div className="h1 fw-bold text-primary mb-1">
                            {analytics?.avg_confidence != null ? `${(analytics.avg_confidence * 100).toFixed(1)}%` : '—'}
                        </div>
                        <div className="small fw-bold text-muted" style={{ fontSize: '11px', letterSpacing: '0.08em' }}>AVG ENSEMBLE CONFIDENCE</div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="med-card p-4 text-center" style={{ background: '#ecfdf5' }}>
                        <div className="h1 fw-bold mb-1" style={{ color: '#059669' }}>
                            {analytics?.avg_vessel_density != null ? `${analytics.avg_vessel_density}%` : '—'}
                        </div>
                        <div className="small fw-bold text-muted" style={{ fontSize: '11px', letterSpacing: '0.08em' }}>AVG VESSEL DENSITY</div>
                    </div>
                </div>
            </div>

            {/* Stage Distribution Bar */}
            {total > 0 && (
                <div className="med-card p-4 mb-4">
                    <h6 className="small fw-bold text-muted mb-3">DR SEVERITY DISTRIBUTION</h6>
                    <div className="d-flex flex-column gap-3">
                        {Object.entries(stageDist).map(([stage, count]) => {
                            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                            return (
                                <div key={stage}>
                                    <div className="d-flex justify-content-between small mb-1">
                                        <span className="fw-bold text-main">{stage.replace(/_/g, ' ')}</span>
                                        <span className="text-muted fw-semibold">{count} ({pct}%)</span>
                                    </div>
                                    <div className="rounded-pill overflow-hidden" style={{ height: '10px', background: '#eff6ff', border: '1px solid #0f172a' }}>
                                        <div className="h-100 bg-primary rounded-pill" style={{ width: `${pct}%` }}></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Selected Case Detail Card */}
            {selectedCase && (
                <div className="med-card p-4 mb-4" style={{ background: '#f4f8ff' }}>
                    <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                        <div>
                            <span className="med-badge badge-blue me-2">{selectedCase.case_code}</span>
                            <strong className="h5 mb-0">{selectedCase.patient_name}</strong>
                            <span className="text-muted small ms-2">
                                ID: {selectedCase.patient_id} &middot; Eye: {selectedCase.eye_side}
                            </span>
                        </div>
                        <div className="d-flex gap-2 flex-wrap">
                            <button
                                className="btn-med btn-med-primary"
                                style={{ height: '36px', padding: '0 14px', fontSize: '12px' }}
                                disabled={downloadingId === `${selectedCase.id}-pdf`}
                                onClick={async () => {
                                    setDownloadingId(`${selectedCase.id}-pdf`);
                                    try {
                                        await downloadSavedCaseReport({
                                            caseId: selectedCase.id,
                                            caseCode: selectedCase.case_code,
                                            format: 'pdf',
                                            reportType: 'doctor'
                                        });
                                    } finally {
                                        setDownloadingId(null);
                                    }
                                }}
                            >
                                <i className="bi bi-file-earmark-pdf-fill"></i>
                                {downloadingId === `${selectedCase.id}-pdf` ? 'Generating...' : 'Official PDF'}
                            </button>
                            <button
                                className="btn-med btn-med-secondary"
                                style={{ height: '36px', padding: '0 14px', fontSize: '12px' }}
                                disabled={downloadingId === `${selectedCase.id}-docx`}
                                onClick={async () => {
                                    setDownloadingId(`${selectedCase.id}-docx`);
                                    try {
                                        await downloadSavedCaseReport({
                                            caseId: selectedCase.id,
                                            caseCode: selectedCase.case_code,
                                            format: 'docx',
                                            reportType: 'doctor'
                                        });
                                    } finally {
                                        setDownloadingId(null);
                                    }
                                }}
                            >
                                <i className="bi bi-file-earmark-word-fill"></i>
                                {downloadingId === `${selectedCase.id}-docx` ? 'Generating...' : 'Word (.docx)'}
                            </button>
                            <button className="btn-med btn-med-outline" style={{ height: '36px', padding: '0 14px', fontSize: '12.5px' }} onClick={() => setSelectedCase(null)}>
                                Close
                            </button>
                        </div>
                    </div>
                    <div className="row g-3 align-items-center">
                        {selectedCase.image_base64 && (
                            <div className="col-md-3 text-center">
                                <img
                                    src={`data:image/jpeg;base64,${selectedCase.image_base64}`}
                                    alt="Fundus"
                                    className="img-fluid rounded-3"
                                    style={{ maxHeight: '160px', border: '2px solid #0f172a' }}
                                />
                            </div>
                        )}
                        {selectedCase.overlay_base64 && (
                            <div className="col-md-3 text-center">
                                <img
                                    src={`data:image/jpeg;base64,${selectedCase.overlay_base64}`}
                                    alt="Vessel Overlay"
                                    className="img-fluid rounded-3"
                                    style={{ maxHeight: '160px', border: '2px solid #0f172a' }}
                                />
                            </div>
                        )}
                        <div className="col-md-6 small">
                            <p className="mb-1"><strong>Verdict:</strong> {selectedCase.verdict} ({(selectedCase.confidence * 100).toFixed(1)}%)</p>
                            <p className="mb-1"><strong>Consensus:</strong> {selectedCase.consensus || '—'}</p>
                            <p className="mb-1"><strong>Quality Score:</strong> {selectedCase.quality_score ?? '—'}/100</p>
                            <p className="mb-1"><strong>Vessel Density:</strong> {selectedCase.vessel_density_pct != null ? `${selectedCase.vessel_density_pct}%` : '—'}</p>
                            {selectedCase.notes && <p className="mb-0"><strong>Clinician Notes:</strong> {selectedCase.notes}</p>}
                        </div>
                    </div>
                </div>
            )}

            {/* Case History Table */}
            <div className="med-card p-4">
                <form className="row g-2 mb-4" onSubmit={handleSearchSubmit}>
                    <div className="col-md-6">
                        <input
                            type="text"
                            className="med-input py-2 small"
                            placeholder="Search by patient name, patient ID, or case code..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="col-md-4">
                        <TactileSelect
                            name="stageFilter"
                            value={stageFilter}
                            onChange={(e) => setStageFilter(e.target.value)}
                            ariaLabel="Filter by DR Stage"
                            options={[
                                { value: 'ALL', label: 'All DR Stages' },
                                { value: 'No_DR', label: 'No DR' },
                                { value: 'Mild_DR', label: 'Mild DR' },
                                { value: 'Moderate_DR', label: 'Moderate DR' },
                                { value: 'Severe_DR', label: 'Severe DR' },
                                { value: 'Proliferative_DR', label: 'Proliferative DR' }
                            ]}
                        />
                    </div>
                    <div className="col-md-2">
                        <button type="submit" className="btn-med btn-med-primary w-100 justify-content-center" style={{ height: '42px' }}>
                            SEARCH
                        </button>
                    </div>
                </form>

                {loading ? (
                    <div className="text-center py-4 text-muted small">Loading saved patient cases...</div>
                ) : cases.length === 0 ? (
                    <div className="text-center py-4 text-muted small">
                        No saved cases yet. Complete a Single Scan or Batch Screening to store records here.
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="small fw-bold">Case Code</th>
                                    <th className="small fw-bold">Patient</th>
                                    <th className="small fw-bold text-center">Eye</th>
                                    <th className="small fw-bold">Verdict</th>
                                    <th className="small fw-bold text-center">Confidence</th>
                                    <th className="small fw-bold text-center">Vessel %</th>
                                    <th className="small fw-bold text-end">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cases.map((c) => (
                                    <tr key={c.id}>
                                        <td className="small fw-bold text-primary">{c.case_code}</td>
                                        <td className="small">
                                            <div className="fw-bold text-main">{c.patient_name}</div>
                                            <div className="small text-muted" style={{ fontSize: '11.5px' }}>{c.patient_id}</div>
                                        </td>
                                        <td className="text-center small fw-bold">{c.eye_side}</td>
                                        <td className="small fw-bold">
                                            <span style={{ color: c.label === 'No_DR' ? '#059669' : '#dc2626' }}>
                                                {c.verdict}
                                            </span>
                                        </td>
                                        <td className="text-center small fw-bold text-primary">
                                            {(c.confidence * 100).toFixed(1)}%
                                        </td>
                                        <td className="text-center small text-muted">
                                            {c.vessel_density_pct != null ? `${c.vessel_density_pct}%` : '—'}
                                        </td>
                                        <td className="text-end">
                                            <button
                                                className="btn btn-sm rounded-pill px-3 fw-bold me-2 rc-btn-pill-3d"
                                                style={{ background: '#eff6ff', color: '#0041ca' }}
                                                onClick={() => openCaseDetail(c.id)}
                                            >
                                                View
                                            </button>
                                            <button
                                                className="btn btn-sm rounded-pill px-3 fw-bold rc-btn-pill-3d"
                                                style={{ background: '#fef2f2', color: '#b91c1c' }}
                                                onClick={() => handleDelete(c.id)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ClinicAnalytics;
