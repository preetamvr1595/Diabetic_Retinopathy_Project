import React, { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

const ClinicAnalytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [cases, setCases] = useState([]);
    const [search, setSearch] = useState('');
    const [stageFilter, setStageFilter] = useState('ALL');
    const [selectedCase, setSelectedCase] = useState(null);
    const [loading, setLoading] = useState(true);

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
        <div className="animate-fade-in py-4">
            <div className="d-flex justify-content-between align-items-end mb-4">
                <div>
                    <h2 className="fw-bold h3 mb-1">CLINIC ANALYTICS &amp; CASE HISTORY</h2>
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
                    <div className="med-card p-4 text-center border-0 shadow-sm">
                        <div className="h2 fw-bold text-primary mb-1">{analytics?.total_cases ?? 0}</div>
                        <div className="smaller fw-bold text-muted">TOTAL SCREENINGS</div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="med-card p-4 text-center border-0 shadow-sm">
                        <div className="h2 fw-bold text-danger mb-1">{analytics?.high_risk_count ?? 0}</div>
                        <div className="smaller fw-bold text-muted">URGENT (SEVERE / PDR)</div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="med-card p-4 text-center border-0 shadow-sm">
                        <div className="h2 fw-bold text-main mb-1">
                            {analytics?.avg_confidence != null ? `${(analytics.avg_confidence * 100).toFixed(1)}%` : '—'}
                        </div>
                        <div className="smaller fw-bold text-muted">AVG ENSEMBLE CONFIDENCE</div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="med-card p-4 text-center border-0 shadow-sm">
                        <div className="h2 fw-bold text-main mb-1">
                            {analytics?.avg_vessel_density != null ? `${analytics.avg_vessel_density}%` : '—'}
                        </div>
                        <div className="smaller fw-bold text-muted">AVG VESSEL DENSITY</div>
                    </div>
                </div>
            </div>

            {/* Stage Distribution Bar */}
            {total > 0 && (
                <div className="med-card p-4 border-0 shadow-sm mb-4">
                    <h6 className="small fw-bold text-muted mb-3">DR SEVERITY DISTRIBUTION</h6>
                    <div className="d-flex flex-column gap-2">
                        {Object.entries(stageDist).map(([stage, count]) => {
                            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                            return (
                                <div key={stage}>
                                    <div className="d-flex justify-content-between smaller mb-1">
                                        <span className="fw-bold text-main">{stage.replace(/_/g, ' ')}</span>
                                        <span className="text-muted">{count} ({pct}%)</span>
                                    </div>
                                    <div className="bg-light rounded-pill overflow-hidden" style={{ height: '8px' }}>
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
                <div className="med-card p-4 border-0 shadow-lg mb-4 bg-white">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <div>
                            <span className="med-badge badge-blue me-2">{selectedCase.case_code}</span>
                            <strong className="h5 mb-0">{selectedCase.patient_name}</strong>
                            <span className="text-muted small ms-2">
                                ID: {selectedCase.patient_id} &middot; Eye: {selectedCase.eye_side}
                            </span>
                        </div>
                        <button className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => setSelectedCase(null)}>
                            Close
                        </button>
                    </div>
                    <div className="row g-3 align-items-center">
                        {selectedCase.image_base64 && (
                            <div className="col-md-3 text-center">
                                <img
                                    src={`data:image/jpeg;base64,${selectedCase.image_base64}`}
                                    alt="Fundus"
                                    className="img-fluid rounded-3 border"
                                    style={{ maxHeight: '160px' }}
                                />
                            </div>
                        )}
                        {selectedCase.overlay_base64 && (
                            <div className="col-md-3 text-center">
                                <img
                                    src={`data:image/jpeg;base64,${selectedCase.overlay_base64}`}
                                    alt="Vessel Overlay"
                                    className="img-fluid rounded-3 border"
                                    style={{ maxHeight: '160px' }}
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
            <div className="med-card p-4 border-0 shadow-lg">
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
                        <select
                            className="med-input py-2 small"
                            value={stageFilter}
                            onChange={(e) => setStageFilter(e.target.value)}
                        >
                            <option value="ALL">All DR Stages</option>
                            <option value="No_DR">No DR</option>
                            <option value="Mild_DR">Mild DR</option>
                            <option value="Moderate_DR">Moderate DR</option>
                            <option value="Severe_DR">Severe DR</option>
                            <option value="Proliferative_DR">Proliferative DR</option>
                        </select>
                    </div>
                    <div className="col-md-2">
                        <button type="submit" className="btn-med btn-med-primary w-100 py-2 justify-content-center">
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
                            <thead className="bg-light">
                                <tr>
                                    <th className="border-0 small fw-bold text-muted">CASE CODE</th>
                                    <th className="border-0 small fw-bold text-muted">PATIENT</th>
                                    <th className="border-0 small fw-bold text-muted text-center">EYE</th>
                                    <th className="border-0 small fw-bold text-muted">VERDICT</th>
                                    <th className="border-0 small fw-bold text-muted text-center">CONFIDENCE</th>
                                    <th className="border-0 small fw-bold text-muted text-center">VESSEL %</th>
                                    <th className="border-0 small fw-bold text-muted text-end">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cases.map((c) => (
                                    <tr key={c.id}>
                                        <td className="smaller fw-bold text-primary">{c.case_code}</td>
                                        <td className="small">
                                            <div className="fw-bold text-main">{c.patient_name}</div>
                                            <div className="smaller text-muted">{c.patient_id}</div>
                                        </td>
                                        <td className="text-center smaller fw-bold">{c.eye_side}</td>
                                        <td className="small fw-bold">
                                            <span className={c.label === 'No_DR' ? 'text-success' : 'text-danger'}>
                                                {c.verdict}
                                            </span>
                                        </td>
                                        <td className="text-center small fw-bold text-primary">
                                            {(c.confidence * 100).toFixed(1)}%
                                        </td>
                                        <td className="text-center smaller text-muted">
                                            {c.vessel_density_pct != null ? `${c.vessel_density_pct}%` : '—'}
                                        </td>
                                        <td className="text-end">
                                            <button
                                                className="btn btn-sm btn-outline-primary rounded-pill me-2"
                                                onClick={() => openCaseDetail(c.id)}
                                            >
                                                View
                                            </button>
                                            <button
                                                className="btn btn-sm btn-outline-danger rounded-pill"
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
