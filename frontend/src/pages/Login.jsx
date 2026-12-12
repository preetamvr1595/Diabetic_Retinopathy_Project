import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axiosConfig';
import RetinalMotionBackground from '../components/background/RetinalMotionBackground';
import retinacoreLogo from '../assets/retinacore_logo.png';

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
        <div className="min-vh-100 d-flex align-items-center justify-content-center p-4 position-relative">
            <RetinalMotionBackground />
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ x: -2, y: -2 }}
                className="w-100 bg-white overflow-hidden position-relative"
                style={{
                    zIndex: 1,
                    maxWidth: '490px',
                    borderRadius: '26px',
                    border: '2px solid #0f172a',
                    boxShadow: '6px 6px 0 #0f172a',
                    background: 'rgba(255, 255, 255, 0.96)'
                }}
            >
                {/* Top Official Brand Banner Strip */}
                <div
                    className="d-flex justify-content-between align-items-center px-4 py-3"
                    style={{
                        background: '#ffffff',
                        borderBottom: '2px solid #0f172a'
                    }}
                >
                    <img
                        src={retinacoreLogo}
                        alt="RetinaCore - Smart Screening. Healthier Tomorrow."
                        style={{ height: '38px', width: 'auto', display: 'block' }}
                    />
                    {onBackToHome && (
                        <button
                            type="button"
                            onClick={onBackToHome}
                            className="btn btn-sm rounded-pill px-3 fw-bold rc-btn-pill-3d"
                            style={{
                                background: '#eff6ff',
                                color: '#0041ca',
                                fontSize: '12px'
                            }}
                        >
                            &larr; Back to Home
                        </button>
                    )}
                </div>

                <div className="p-4 p-sm-5">
                    <div className="text-center mb-4">
                        <span className="med-badge badge-blue mb-3">
                            <span className="rounded-circle d-inline-block" style={{ width: '7px', height: '7px', background: '#0041ca' }}></span>
                            CLINICAL WORKSPACE ACCESS
                        </span>
                        <h1 className="h2 mb-1 rc-editorial-title">
                            Clinician <em>Portal.</em>
                        </h1>
                        <p className="text-muted small mb-0">Sign in to run fundus validation, ensemble staging &amp; PDF reports.</p>
                    </div>

                    {/* Mode Toggle */}
                    <div
                        className="d-flex p-1 rounded-pill mb-4"
                        style={{ background: '#eff6ff', border: '1.5px solid #0f172a' }}
                    >
                        <button
                            type="button"
                            className="btn flex-grow-1 rounded-pill py-2 fw-bold small"
                            style={mode === 'login' ? { background: '#0041ca', color: '#ffffff' } : { color: '#475569', background: 'transparent', border: 0 }}
                            onClick={() => { setMode('login'); setError(''); }}
                        >
                            SIGN IN
                        </button>
                        <button
                            type="button"
                            className="btn flex-grow-1 rounded-pill py-2 fw-bold small"
                            style={mode === 'signup' ? { background: '#0041ca', color: '#ffffff' } : { color: '#475569', background: 'transparent', border: 0 }}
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
                                <div className="p-3 rounded-3 mb-4 small fw-bold" style={{ background: '#fef2f2', border: '1.5px solid #0f172a', color: '#b91c1c' }}>
                                    <i className="bi bi-exclamation-triangle me-2"></i>
                                    {error}
                                </div>
                            )}

                            {mode === 'signup' && (
                                <div className="mb-3">
                                    <label className="small fw-bold text-muted mb-1 d-block text-uppercase" style={{ letterSpacing: '0.1em', fontSize: '11px' }}>
                                        FULL NAME
                                    </label>
                                    <input name="name" value={formData.name} onChange={handleChange} type="text" className="med-input" placeholder="Dr. John Doe" required />
                                </div>
                            )}

                            <div className="mb-3">
                                <label className="small fw-bold text-muted mb-1 d-block text-uppercase" style={{ letterSpacing: '0.1em', fontSize: '11px' }}>
                                    EMAIL ADDRESS
                                </label>
                                <input name="email" value={formData.email} onChange={handleChange} type="email" className="med-input" placeholder="clinician@hospital.org" required />
                            </div>

                            <div className="mb-2">
                                <label className="small fw-bold text-muted mb-1 d-block text-uppercase" style={{ letterSpacing: '0.1em', fontSize: '11px' }}>
                                    PASSWORD
                                </label>
                                <input name="password" value={formData.password} onChange={handleChange} type="password" className="med-input" placeholder="••••••••" required />
                            </div>

                            {mode === 'signup' && formData.password && (
                                <div className="mb-3 mt-2 text-start">
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="fw-bold text-muted" style={{ fontSize: '10px', letterSpacing: '0.08em' }}>PASSWORD STRENGTH</span>
                                        <span className={`fw-bold text-uppercase ${passwordStrength === 'strong' ? 'text-success' : 'text-warning'}`} style={{ fontSize: '10px' }}>
                                            {passwordStrength}
                                        </span>
                                    </div>
                                    <div className="p-1 rounded-pill" style={{ height: '9px', background: '#eff6ff', border: '1px solid #0f172a' }}>
                                        <motion.div
                                            animate={{ width: passwordStrength === 'strong' ? '100%' : '50%' }}
                                            className="h-100 rounded-pill"
                                            style={{ background: passwordStrength === 'strong' ? '#10b981' : '#f59e0b' }}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="mt-4 d-grid gap-2">
                                <button
                                    type="submit"
                                    className="btn-med btn-med-primary w-100"
                                    style={{ height: '50px' }}
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm" role="status"></span>
                                            <span className="ms-2">AUTHENTICATING...</span>
                                        </>
                                    ) : (
                                        mode === 'login' ? 'Sign In to Console →' : 'Create Account & Enter →'
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleDemoAccess}
                                    className="btn-med btn-med-secondary w-100"
                                    style={{ height: '48px' }}
                                >
                                    <i className="bi bi-lightning-charge"></i>
                                    Quick Demo Clinician Access
                                </button>
                            </div>
                        </motion.form>
                    </AnimatePresence>

                    <div className="text-center pt-3 mt-4" style={{ borderTop: '1px solid #e2e8f0' }}>
                        <span className="fw-bold text-muted" style={{ fontSize: '10.5px', letterSpacing: '0.12em' }}>
                            93.01% ENSEMBLE BENCHMARK // SECURE CLINICAL SESSION
                        </span>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default Login;
