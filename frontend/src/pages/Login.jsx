import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axiosConfig';

const Login = ({ onLogin, initialMode = 'login', onBackToHome }) => {
    const [mode, setMode] = useState(initialMode); // 'login' or 'signup'
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        name: ''
    });

    const [passwordStrength, setPasswordStrength] = useState(''); // 'weak', 'strong'

    const checkStrength = (pass) => {
        if (!pass) return '';
        if (pass.length < 8) return 'weak';
        const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(pass);
        const hasNumber = /[0-9]/.test(pass);
        if (hasSpecial && hasNumber) return 'strong';
        return 'weak';
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        if (name === 'password') {
            setPasswordStrength(checkStrength(value));
        }
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
            const payload = mode === 'signup'
                ? { email: formData.email, password: formData.password, name: formData.name }
                : { email: formData.email, password: formData.password };

            const res = await api.post(endpoint, payload);
            if (res.data && res.data.user) {
                onLogin({
                    ...res.data.user,
                    authenticatedAt: new Date().toISOString()
                });
            } else {
                setError('Unexpected response from authentication server.');
            }
        } catch (err) {
            const msg = err.response?.data?.error || 'Unable to connect to authentication service.';
            setError(msg);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDemoAccess = () => {
        onLogin({
            email: 'demo@retinacore.clinical',
            name: 'Demo Clinician',
            authenticatedAt: new Date().toISOString()
        });
    };

    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center p-4" style={{ background: 'var(--med-bg)' }}>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="med-card p-5 w-100 shadow-lg border-0"
                style={{ maxWidth: '480px', borderRadius: 'var(--radius-lg)' }}
            >
                {/* Brand Header */}
                {onBackToHome && (
                    <div className="text-start mb-3">
                        <button
                            type="button"
                            onClick={onBackToHome}
                            className="btn btn-sm btn-link text-decoration-none p-0 text-muted fw-bold"
                        >
                            &larr; Back to Home
                        </button>
                    </div>
                )}
                <div className="text-center mb-5">
                    <div className="d-inline-flex p-3 rounded-circle bg-primary bg-opacity-10 mb-3">
                        <i className="bi bi-activity fs-1 text-primary"></i>
                    </div>
                    <h1 className="h3 mb-1 fw-bold tracking-tighter">RETINACORE</h1>
                    <p className="text-muted small uppercase fw-800 opacity-50" style={{ letterSpacing: '1px' }}>Clinical Diagnostic Platform</p>
                </div>

                {/* Mode Toggle */}
                <div className="d-flex p-1 bg-light rounded-pill mb-5 border">
                    <button
                        type="button"
                        className={`btn flex-grow-1 rounded-pill py-2 fw-bold small ${mode === 'login' ? 'bg-white shadow-sm text-primary' : 'text-muted'}`}
                        onClick={() => { setMode('login'); setError(''); }}
                    >
                        SIGN IN
                    </button>
                    <button
                        type="button"
                        className={`btn flex-grow-1 rounded-pill py-2 fw-bold small ${mode === 'signup' ? 'bg-white shadow-sm text-pink' : 'text-muted'}`}
                        style={{ color: mode === 'signup' ? 'var(--med-secondary)' : '' }}
                        onClick={() => { setMode('signup'); setError(''); }}
                    >
                        CREATE ACCOUNT
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    <motion.form
                        key={mode}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        onSubmit={handleSubmit}
                    >
                        {error && (
                            <div className="alert alert-danger py-2 small mb-4 border-0 bg-danger bg-opacity-10 text-danger fw-bold">
                                <i className="bi bi-exclamation-triangle me-2"></i>
                                {error}
                            </div>
                        )}

                        {mode === 'signup' && (
                            <div className="mb-4">
                                <label className="smaller fw-800 text-muted mb-2 d-block tracking-widest uppercase">FULL NAME</label>
                                <input name="name" value={formData.name} onChange={handleChange} type="text" className="med-input" placeholder="Dr. John Doe" required />
                            </div>
                        )}

                        <div className="mb-4">
                            <label className="smaller fw-800 text-muted mb-2 d-block tracking-widest uppercase">EMAIL ADDRESS</label>
                            <input name="email" value={formData.email} onChange={handleChange} type="email" className="med-input" placeholder="clinician@hospital.org" required />
                        </div>

                        <div className="mb-2">
                            <label className="smaller fw-800 text-muted mb-2 d-block tracking-widest uppercase">PASSWORD</label>
                            <input name="password" value={formData.password} onChange={handleChange} type="password" className="med-input" placeholder="••••••••" required />
                        </div>

                        {mode === 'signup' && formData.password && (
                            <div className="mb-4 animate-fade-in text-start">
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <span className="smaller fw-800 opacity-50" style={{ fontSize: '9px' }}>SECURITY ANALYSIS</span>
                                    <span className={`smaller fw-800 uppercase ${passwordStrength === 'strong' ? 'text-success' : 'text-warning'}`} style={{ fontSize: '9px' }}>
                                        {passwordStrength}
                                    </span>
                                </div>
                                <div className="p-1 bg-light rounded-pill border" style={{ height: '8px' }}>
                                    <motion.div
                                        animate={{ width: passwordStrength === 'strong' ? '100%' : '50%' }}
                                        className={`h-100 rounded-pill ${passwordStrength === 'strong' ? 'bg-success' : 'bg-warning'}`}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="mt-4 d-grid gap-2">
                            <button
                                type="submit"
                                className={`btn-med w-100 py-3 justify-content-center ${mode === 'login' ? 'btn-med-primary' : 'btn-med-secondary'}`}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm" role="status"></span>
                                        <span className="ms-2">AUTHENTICATING...</span>
                                    </>
                                ) : (
                                    mode === 'login' ? 'SIGN IN TO DASHBOARD' : 'CREATE ACCOUNT & ENTER'
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={handleDemoAccess}
                                className="btn-med btn-med-outline w-100 py-2 justify-content-center small"
                            >
                                <i className="bi bi-lightning-charge me-1 text-primary"></i>
                                QUICK DEMO CLINICIAN ACCESS
                            </button>
                        </div>
                    </motion.form>
                </AnimatePresence>

                <div className="text-center pt-4 border-top mt-5">
                    <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                        <div className="p-1 rounded-circle bg-success"></div>
                        <span className="smaller fw-800 text-muted opacity-50" style={{ fontSize: '10px' }}>SECURE CLINICAL SESSION // RETINACORE</span>
                    </div>
                </div>
            </motion.div>

            {/* Decorative Palette Elements */}
            <div className="position-absolute bottom-0 start-0 p-5 opacity-20 d-none d-lg-block" style={{ pointerEvents: 'none' }}>
                <div className="rounded-circle" style={{ width: '300px', height: '300px', background: 'var(--med-primary-soft)', filter: 'blur(80px)' }}></div>
            </div>
            <div className="position-absolute top-0 end-0 p-5 opacity-20 d-none d-lg-block" style={{ pointerEvents: 'none' }}>
                <div className="rounded-circle" style={{ width: '300px', height: '300px', background: 'var(--med-secondary-soft)', filter: 'blur(80px)' }}></div>
            </div>
        </div>
    );
};

export default Login;
