import React, { useState, useCallback, useRef } from 'react';
import api from '../../api/axiosConfig';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import TactileSelect from '../common/TactileSelect';

const UploadStep = ({ onUpload, initialPatient }) => {
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState(null);
    const [rejectedUpload, setRejectedUpload] = useState(null);
    const [pendingUpload, setPendingUpload] = useState(null);
    const [patient, setPatient] = useState(initialPatient || {
        patient_name: '',
        patient_id: '',
        patient_age: '',
        eye_side: 'OD'
    });
    const fileInputRef = useRef(null);

    const handlePatientChange = (e) => {
        const { name, value } = e.target;
        setPatient(prev => ({ ...prev, [name]: value }));
    };

    const getNormalizedPatient = () => ({
        patient_name: patient.patient_name.trim() || 'Clinical Patient',
        patient_id: patient.patient_id.trim() || `PT-${Math.floor(1000 + Math.random() * 9000)}`,
        patient_age: patient.patient_age.trim(),
        eye_side: patient.eye_side || 'OD'
    });

    const onDrop = useCallback(async (acceptedFiles) => {
        if (acceptedFiles.length === 0) return;

        setIsUploading(true);
        setError(null);
        setRejectedUpload(null);
        setPendingUpload(null);
        const formData = new FormData();
        formData.append('image', acceptedFiles[0]);

        try {
            const response = await api.post('/api/upload', formData);

            if (typeof response.data === 'string' && response.data.trim().startsWith('<!')) {
                throw new Error("Misconfigured API URL: Frontend received HTML instead of JSON. Please check VITE_API_URL or Proxy settings.");
            }

            if (response.data && response.data.id) {
                const quality = response.data.quality;
                const patientData = getNormalizedPatient();
                if (quality && quality.warnings && quality.warnings.length > 0) {
                    setPendingUpload({
                        id: response.data.id,
                        quality,
                        base64: response.data.base64,
                        patientData
                    });
                    setIsUploading(false);
                } else {
                    onUpload(response.data.id, quality, patientData, response.data.base64);
                }
            } else {
                throw new Error("Server did not return Image ID. Received unexpected response format.");
            }
        } catch (err) {
            console.error('Upload failed', err);
            const data = err.response?.data;
            if (data?.rejected && data?.quality) {
                setRejectedUpload({
                    message: data.error || 'Non-retinal or invalid fundus image rejected.',
                    quality: data.quality,
                    preview: data.preview_base64
                });
            } else {
                setError(data?.error || err.message || "Connection refused by clinical engine");
            }
            setIsUploading(false);
        }
    }, [onUpload, patient]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        multiple: false
    });

    if (rejectedUpload) {
        const { message, quality, preview } = rejectedUpload;
        return (
            <div className="d-flex flex-column align-items-center justify-content-center py-4">
                <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ x: -2, y: -2 }}
                    className="med-card p-4 p-sm-5 w-100 bg-white"
                    style={{ maxWidth: '640px', borderTop: '8px solid #dc2626' }}
                >
                    <div className="text-center mb-4">
                        <div
                            className="d-inline-flex p-3 rounded-circle mb-3"
                            style={{ background: '#fee2e2', color: '#dc2626', border: '2px solid #0f172a', boxShadow: '3px 3px 0 #0f172a' }}
                        >
                            <i className="bi bi-shield-x fs-1"></i>
                        </div>
                        <h3 className="h3 mb-1 rc-editorial-title">Non-Retinal Image <em>Blocked</em></h3>
                        <p className="text-muted small mb-0">
                            Quality Score: <strong>{quality?.quality_score ?? 0}/100</strong>
                            {quality?.fundus_similarity != null && (
                                <> &middot; Retinal Match: <strong>{(quality.fundus_similarity * 100).toFixed(1)}%</strong></>
                            )}
                        </p>
                    </div>

                    {preview && (
                        <div className="text-center mb-4">
                            <img
                                src={`data:image/jpeg;base64,${preview}`}
                                alt="Rejected non-retinal input"
                                className="img-fluid rounded-4"
                                style={{ maxHeight: '210px', opacity: 0.92, border: '2px solid #0f172a' }}
                            />
                        </div>
                    )}

                    <div className="p-3 rounded-3 small mb-4" style={{ background: '#fef2f2', border: '1.5px solid #0f172a', color: '#991b1b' }}>
                        <div className="fw-bold mb-1">{message}</div>
                        {Array.isArray(quality?.warnings) && quality.warnings.length > 0 && (
                            <ul className="mb-0 ps-3 mt-1">
                                {quality.warnings.map((w, idx) => (
                                    <li key={idx}>{w}</li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <button
                        className="btn-med btn-med-primary w-100 justify-content-center"
                        onClick={() => setRejectedUpload(null)}
                    >
                        <i className="bi bi-arrow-repeat me-1"></i>
                        UPLOAD A VALID RETINAL FUNDUS IMAGE
                    </button>
                </motion.div>
            </div>
        );
    }

    if (pendingUpload) {
        const { id, quality, base64, patientData } = pendingUpload;
        return (
            <div className="d-flex flex-column align-items-center justify-content-center py-4">
                <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ x: -2, y: -2 }}
                    className="med-card p-4 p-sm-5 w-100 bg-white"
                    style={{ maxWidth: '640px' }}
                >
                    <div className="text-center mb-4">
                        <div
                            className="d-inline-flex p-3 rounded-circle mb-3"
                            style={{ background: '#ffedd5', color: '#c2410c', border: '2px solid #0f172a', boxShadow: '3px 3px 0 #0f172a' }}
                        >
                            <i className="bi bi-exclamation-triangle-fill fs-2"></i>
                        </div>
                        <h3 className="h3 mb-1 rc-editorial-title">Fundus Quality <em>Check</em></h3>
                        <p className="text-muted small mb-0">
                            Quality Score: <strong>{quality.quality_score}/100</strong> &middot; Valid fundus with minor warnings
                        </p>
                    </div>

                    {base64 && (
                        <div className="text-center mb-4">
                            <img
                                src={`data:image/jpeg;base64,${base64}`}
                                alt="Uploaded preview"
                                className="img-fluid rounded-4"
                                style={{ maxHeight: '220px', border: '2px solid #0f172a' }}
                            />
                        </div>
                    )}

                    <div className="p-3 rounded-3 small mb-4" style={{ background: '#f4f8ff', border: '1.5px solid #0f172a', color: '#0f172a' }}>
                        <ul className="mb-0 ps-3">
                            {quality.warnings.map((w, idx) => (
                                <li key={idx}>{w}</li>
                            ))}
                        </ul>
                    </div>

                    <div className="d-flex gap-3">
                        <button
                            className="btn-med btn-med-outline flex-grow-1 justify-content-center"
                            onClick={() => setPendingUpload(null)}
                        >
                            <i className="bi bi-arrow-repeat"></i>
                            UPLOAD DIFFERENT IMAGE
                        </button>
                        <button
                            className="btn-med btn-med-primary flex-grow-1 justify-content-center"
                            onClick={() => onUpload(id, quality, patientData, base64)}
                        >
                            PROCEED TO ANALYSIS
                            <i className="bi bi-chevron-right"></i>
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="d-flex flex-column align-items-center justify-content-center py-3">
            <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ x: -2, y: -2 }}
                className="med-card p-4 p-sm-5 w-100 text-center"
                style={{ maxWidth: '720px' }}
            >
                <div className="mb-4">
                    {error && (
                        <div className="p-3 rounded-3 small mb-4 fw-bold" style={{ background: '#fef2f2', border: '1.5px solid #0f172a', color: '#b91c1c' }}>
                            <i className="bi bi-exclamation-triangle me-2"></i>
                            {error.toUpperCase()}
                        </div>
                    )}
                    <div
                        className="d-inline-flex p-3 rounded-circle mb-3"
                        style={{ background: '#e0ecff', color: '#0041ca', border: '2px solid #0f172a', boxShadow: '3px 3px 0 #0f172a' }}
                    >
                        <i className="bi bi-cloud-arrow-up fs-2"></i>
                    </div>
                    <h2 className="h2 mb-1 rc-editorial-title">Source <em>Acquisition</em></h2>
                    <p className="text-muted small mb-0">Enter optional patient metadata and drop a retinal fundus image</p>
                </div>

                {/* Patient Intake Fields */}
                <div className="rounded-4 p-3 mb-4 text-start" style={{ background: '#f4f8ff', border: '1.5px solid #0f172a' }}>
                    <div className="fw-bold text-muted mb-2 text-uppercase" style={{ fontSize: '11px', letterSpacing: '0.1em' }}>
                        Patient &amp; Laterality Intake (Optional)
                    </div>
                    <div className="row g-2">
                        <div className="col-md-4">
                            <input
                                type="text"
                                name="patient_name"
                                value={patient.patient_name}
                                onChange={handlePatientChange}
                                className="med-input py-2 small"
                                placeholder="Patient Name"
                            />
                        </div>
                        <div className="col-md-3">
                            <input
                                type="text"
                                name="patient_id"
                                value={patient.patient_id}
                                onChange={handlePatientChange}
                                className="med-input py-2 small"
                                placeholder="Patient ID"
                            />
                        </div>
                        <div className="col-md-2">
                            <input
                                type="number"
                                name="patient_age"
                                value={patient.patient_age}
                                onChange={handlePatientChange}
                                className="med-input py-2 small"
                                placeholder="Age"
                                min="1"
                                max="120"
                            />
                        </div>
                        <div className="col-md-3">
                            <TactileSelect
                                name="eye_side"
                                value={patient.eye_side}
                                onChange={handlePatientChange}
                                ariaLabel="Eye Side"
                                options={[
                                    { value: 'OD', label: 'OD (Right)' },
                                    { value: 'OS', label: 'OS (Left)' },
                                    { value: 'OU', label: 'OU (Both)' }
                                ]}
                            />
                        </div>
                    </div>
                </div>

                <div
                    {...getRootProps()}
                    className="p-5 mb-4 rounded-4 rc-dropzone-tactile d-flex flex-column align-items-center justify-content-center"
                    style={{
                        cursor: 'pointer',
                        minHeight: '205px',
                        border: isDragActive ? '2px dashed #0041ca' : '2px dashed #0f172a',
                        background: isDragActive ? '#e0ecff' : '#f8fbff'
                    }}
                >
                    <input {...getInputProps({ ref: fileInputRef })} />
                    <div className="mb-2">
                        <i className={`bi bi-images h1 ${isDragActive ? 'text-primary' : 'text-main'}`}></i>
                    </div>
                    <p className="fw-bold text-main mb-1">
                        {isDragActive ? 'Drop retinal image here' : 'Drop retinal image or click to browse'}
                    </p>
                    <p className="text-muted small mb-0">Fundus gatekeeper active &middot; Non-retinal/paper photos blocked automatically</p>
                </div>

                <div className="d-flex align-items-center justify-content-center flex-wrap gap-2 mb-4">
                    <span className="med-badge badge-mint">
                        <i className="bi bi-shield-check"></i> GATEKEEPER &ge; 0.441
                    </span>
                    <span className="med-badge badge-blue">
                        <i className="bi bi-cpu"></i> 50/50 DUAL-RGB ENSEMBLE
                    </span>
                    <span className="med-badge badge-pink">
                        <i className="bi bi-layers"></i> ATTENTION U-NET + 16 FILTERS
                    </span>
                </div>

                <button
                    className="btn-med btn-med-primary w-100 justify-content-center"
                    style={{ height: '50px' }}
                    disabled={isUploading}
                    onClick={() => document.querySelector('input[type="file"]')?.click()}
                >
                    {isUploading ? (
                        <>
                            <span className="spinner-border spinner-border-sm" role="status"></span>
                            <span className="ms-2">VERIFYING RETINAL FUNDUS...</span>
                        </>
                    ) : (
                        <>
                            <i className="bi bi-plus-lg"></i>
                            SELECT RETINAL FUNDUS RECORD
                        </>
                    )}
                </button>
            </motion.div>
        </div>
    );
};

export default UploadStep;
