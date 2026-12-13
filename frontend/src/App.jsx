import React, { useState } from 'react';
import UploadStep from './components/pipeline/UploadStep';
import FilterStep from './components/pipeline/FilterStep';
import SegmentationStep from './components/pipeline/SegmentationStep';
import DiagnosisStep from './components/pipeline/DiagnosisStep';
import ClassificationStep from './components/pipeline/ClassificationStep';
import BatchScreening from './pages/BatchScreening';
import ClinicAnalytics from './pages/ClinicAnalytics';
import Chatbot from './components/chat/Chatbot';
import PrescriptionSection from './components/report/PrescriptionSection';
import RetinalMotionBackground from './components/background/RetinalMotionBackground';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import TopBar from './layouts/TopBar';
import api from './api/axiosConfig';
import { downloadOfficialReport } from './utils/reportExport';
import { motion, AnimatePresence } from 'framer-motion';

function App() {
    const [user, setUser] = useState(null);
    const [authView, setAuthView] = useState('landing'); // 'landing' | 'login' | 'signup'
    const isAuthenticated = !!user;
    const [activeTab, setActiveTab] = useState('scan'); // 'scan' | 'batch' | 'analytics'
    const [step, setStep] = useState(1);
    const [imageId, setImageId] = useState(null);
    const [imageBase64, setImageBase64] = useState(null);
    const [reportNotes, setReportNotes] = useState('');
    const [reportView, setReportView] = useState('doctor'); // 'doctor' | 'patient'
    const [downloadingFmt, setDownloadingFmt] = useState(null);
    const [exportError, setExportError] = useState('');
    const [analysisData, setAnalysisData] = useState({
        patient: null,
        quality: null,
        filters: null,
        segmentation: null,
        diagnosis: null,
        classification: null,
        savedCase: null
    });

    const nextStep = () => setStep(s => Math.min(s + 1, 6));
    const setStepManually = (s) => setStep(s);

    const reset = () => {
        setStep(1);
        setImageId(null);
        setImageBase64(null);
        setReportNotes('');
        setReportView('doctor');
        setExportError('');
        setAnalysisData({
            patient: null,
            quality: null,
            filters: null,
            segmentation: null,
            diagnosis: null,
            classification: null,
            savedCase: null
        });
    };

    const updateAnalysis = (key, data) => {
        setAnalysisData(prev => ({ ...prev, [key]: data }));
    };

    const handleCommitClassification = async (clsResult) => {
        updateAnalysis('classification', clsResult);
        nextStep();

        if (!analysisData.savedCase) {
            try {
                const payload = {
                    patient_name: analysisData.patient?.patient_name || 'Clinical Patient',
                    patient_id: analysisData.patient?.patient_id || 'N/A',
                    patient_age: analysisData.patient?.patient_age || '',
                    eye_side: analysisData.patient?.eye_side || 'OD',
                    clinician_email: user?.email,
                    clinician_name: user?.name,
                    image_id: imageId,
                    quality_score: analysisData.quality?.quality_score ?? null,
                    vessel_density_pct: analysisData.segmentation?.metrics?.vessel_density_pct ?? null,
                    seg_engine: analysisData.segmentation?.metrics?.engine ?? null,
                    verdict: clsResult?.verdict || clsResult?.label,
                    label: clsResult?.label || 'No_DR',
                    confidence: clsResult?.confidence ?? 0,
                    consensus: clsResult?.consensus || null,
                    models: clsResult?.models || []
                };
                const res = await api.post('/api/cases', payload);
                if (res.data?.case) {
                    updateAnalysis('savedCase', res.data.case);
                }
            } catch (err) {
                console.error('Could not auto-save case:', err);
            }
        }
    };

    const handleDemoLogin = () => {
        setUser({
            email: 'demo@retinacore.clinical',
            name: 'Demo Clinician',
            authenticatedAt: new Date().toISOString()
        });
    };

    if (!isAuthenticated) {
        if (authView === 'landing') {
            return (
                <LandingPage
                    onNavigateAuth={(mode) => setAuthView(mode)}
                    onDemoLogin={handleDemoLogin}
                />
            );
        }
        return (
            <Login
                initialMode={authView === 'signup' ? 'signup' : 'login'}
                onLogin={(userData) => setUser(userData)}
                onBackToHome={() => setAuthView('landing')}
            />
        );
    }

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <UploadStep
                        initialPatient={analysisData.patient}
                        onUpload={(id, quality, patientData, uploadedB64) => {
                            setImageId(id);
                            setImageBase64(uploadedB64 || null);
                            setAnalysisData(prev => ({
                                ...prev,
                                quality: quality || null,
                                patient: patientData || null,
                                savedCase: null
                            }));
                            nextStep();
                        }}
                    />
                );
            case 2:
                return <FilterStep imageId={imageId} imageBase64={imageBase64} onReset={reset} onNext={(data) => { updateAnalysis('filters', data); nextStep(); }} />;
            case 3:
                return <SegmentationStep imageId={imageId} imageBase64={imageBase64} onReset={reset} onNext={(data) => { updateAnalysis('segmentation', data); nextStep(); }} />;
            case 4:
                return <DiagnosisStep imageId={imageId} imageBase64={imageBase64} onReset={reset} onNext={(data) => { updateAnalysis('diagnosis', data); nextStep(); }} />;
            case 5:
                return <ClassificationStep imageId={imageId} imageBase64={imageBase64} onReset={reset} onNext={handleCommitClassification} />;
            case 6: {
                const cls = analysisData.classification;
                const isDR = cls?.is_diabetic_retinopathy ?? (cls?.label !== 'No_DR');
                const drBinary = cls?.dr_binary || (isDR ? 'YES' : 'NO');
                const confPct = ((cls?.confidence || 0) * 100).toFixed(1);
                const handleExport = async (fmt, customType) => {
                    const targetType = customType || reportView;
                    setDownloadingFmt(fmt);
                    setExportError('');
                    try {
                        await downloadOfficialReport({
                            format: fmt,
                            reportType: targetType,
                            analysisData,
                            imageId,
                            user,
                            notes: reportNotes
                        });
                    } catch (err) {
                        console.error('Official report export failed:', err);
                        setExportError('Could not generate official report file. Please verify the backend API is running.');
                    } finally {
                        setDownloadingFmt(null);
                    }
                };
                return (
                    <div className="animate-fade-in text-center pb-5">
                        <motion.div
                            initial={{ scale: 0.94, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            whileHover={{ x: -2, y: -2 }}
                            className="med-card p-5 mb-4 no-print"
                            style={{ background: isDR ? '#fff7f5' : '#f4fdf8' }}
                        >
                            <div
                                className="mb-3 d-inline-flex p-4 rounded-circle"
                                style={{
                                    background: isDR ? '#fee2e2' : '#dcfce7',
                                    color: isDR ? '#dc2626' : '#059669',
                                    border: '2px solid #0f172a',
                                    boxShadow: '3px 3px 0 #0f172a'
                                }}
                            >
                                <i className={`bi ${isDR ? 'bi-exclamation-octagon-fill' : 'bi-shield-check'} display-4`}></i>
                            </div>
                            <div className="mb-3">
                                <span
                                    className="med-badge px-4 py-2"
                                    style={{
                                        fontSize: '0.85rem',
                                        background: isDR ? '#fee2e2' : '#dcfce7',
                                        borderColor: '#0f172a',
                                        color: isDR ? '#b91c1c' : '#065f46'
                                    }}
                                >
                                    DIABETIC RETINOPATHY: {drBinary} ({isDR ? 'POSITIVE' : 'NEGATIVE'})
                                </span>
                            </div>
                            <h1 className="h2 mb-2 rc-editorial-title">
                                {isDR ? (
                                    <>DR Detected &mdash; <em>{(cls?.verdict || cls?.label || '').replace(/_/g, ' ')}</em></>
                                ) : (
                                    <>No Diabetic Retinopathy <em>Detected</em></>
                                )}
                            </h1>
                            <p className="text-muted mb-3 small fw-bold">
                                Ensemble Confidence: <span className="text-primary">{confPct}%</span> &middot; Consensus: <span>{cls?.consensus || 'Multi-Model'}</span>
                            </p>
                            {analysisData.savedCase && (
                                <div className="mb-4">
                                    <span className="med-badge badge-pink px-3 py-2">
                                        <i className="bi bi-database-check me-1"></i>
                                        SAVED TO CLINIC DB: {analysisData.savedCase.case_code}
                                    </span>
                                </div>
                            )}

                            {/* Report Format & Edition Export Box */}
                            <div className="p-3 rounded-4 mb-4 mx-auto" style={{ maxWidth: '720px', background: '#f4f8ff', border: '1.5px solid #0f172a' }}>
                                <div className="small fw-bold text-uppercase text-muted mb-2" style={{ fontSize: '11px', letterSpacing: '0.08em' }}>
                                    Official Diagnostic Report Format &amp; Edition
                                </div>
                                <div className="d-flex justify-content-center gap-2 flex-wrap mb-3">
                                    {[
                                        { id: 'doctor', label: 'Doctor Clinical Report' },
                                        { id: 'patient', label: 'Patient Guidance Report' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setReportView(opt.id)}
                                            className={`btn btn-sm rounded-pill px-3 fw-bold rc-btn-pill-3d`}
                                            style={{
                                                background: reportView === opt.id ? '#0041ca' : '#ffffff',
                                                color: reportView === opt.id ? '#ffffff' : '#0f172a',
                                                fontSize: '12px'
                                            }}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="d-flex justify-content-center gap-3 flex-wrap">
                                    <button
                                        className="btn-med btn-med-primary px-4"
                                        disabled={!!downloadingFmt}
                                        onClick={() => handleExport('pdf')}
                                    >
                                        <i className="bi bi-file-earmark-pdf-fill me-1"></i>
                                        {downloadingFmt === 'pdf' ? 'GENERATING PDF...' : 'DOWNLOAD OFFICIAL PDF'}
                                    </button>
                                    <button
                                        className="btn-med btn-med-secondary px-4"
                                        disabled={!!downloadingFmt}
                                        onClick={() => handleExport('docx')}
                                    >
                                        <i className="bi bi-file-earmark-word-fill me-1"></i>
                                        {downloadingFmt === 'docx' ? 'GENERATING WORD...' : 'DOWNLOAD WORD (.DOCX)'}
                                    </button>
                                </div>
                                {exportError && (
                                    <div className="text-danger small fw-bold mt-2">{exportError}</div>
                                )}
                            </div>

                            <div className="d-flex justify-content-center gap-3 flex-wrap">
                                <button className="btn-med btn-med-outline px-4" onClick={() => setActiveTab('analytics')}>
                                    <i className="bi bi-clock-history me-1"></i>
                                    VIEW CASE HISTORY
                                </button>
                                <button className="btn-med btn-med-primary px-4" onClick={reset}>
                                    <i className="bi bi-plus-lg me-1"></i>
                                    NEW CASE STUDY
                                </button>
                            </div>
                        </motion.div>

                        <PrescriptionSection
                            analysisData={analysisData}
                            user={user}
                            view={reportView}
                            onViewChange={setReportView}
                            notes={reportNotes}
                            onNotesChange={setReportNotes}
                            onExportReport={handleExport}
                            downloadingFmt={downloadingFmt}
                        />
                    </div>
                );
            }
            default:
                return <UploadStep />;
        }
    };

    const renderContent = () => {
        if (activeTab === 'batch') return <BatchScreening user={user} />;
        if (activeTab === 'analytics') return <ClinicAnalytics />;
        return renderStep();
    };

    return (
        <div className="app-container">
            <RetinalMotionBackground />
            <TopBar
                currentStep={step}
                activeTab={activeTab}
                onChangeTab={setActiveTab}
                onLogout={() => { setUser(null); setAuthView('landing'); }}
                onNavigate={(s) => { setActiveTab('scan'); setStepManually(s); }}
                user={user}
            />

            {/* Mobile Tab Switcher */}
            <div className="d-flex d-md-none justify-content-center p-2 border-bottom no-print position-relative" style={{ background: 'rgba(255,255,255,0.9)', borderColor: '#cbd5e1', zIndex: 999 }}>
                <div className="rc-tab-well">
                    <button
                        type="button"
                        className={`rc-nav-tab ${activeTab === 'scan' ? 'active' : ''}`}
                        onClick={() => setActiveTab('scan')}
                    >
                        Single Scan
                    </button>
                    <button
                        type="button"
                        className={`rc-nav-tab ${activeTab === 'batch' ? 'active' : ''}`}
                        onClick={() => setActiveTab('batch')}
                    >
                        Batch
                    </button>
                    <button
                        type="button"
                        className={`rc-nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
                        onClick={() => setActiveTab('analytics')}
                    >
                        Analytics
                    </button>
                </div>
            </div>

            <main className="main-content">
                <AnimatePresence mode='wait'>
                    <motion.div
                        key={`${activeTab}-${step}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3 }}
                    >
                        {renderContent()}
                    </motion.div>
                </AnimatePresence>
            </main>

            <Chatbot
                initialOpen={activeTab === 'scan' && step === 6}
                analysisData={analysisData}
            />

            <footer className="py-4 text-center border-top border-light mt-auto no-print position-relative" style={{ zIndex: 1 }}>
                <p className="text-muted small mb-0">
                    &copy; 2026 RETINACORE CLINICAL SYSTEMS // MULTI-MODEL AI DECISION SUPPORT
                </p>
            </footer>
        </div>
    );
}

export default App;
