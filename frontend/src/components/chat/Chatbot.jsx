import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axiosConfig';

const BotOrbSvg = ({ size = 34 }) => (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <line x1="18" y1="3" x2="18" y2="7.5" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="18" cy="3" r="2" fill="#93c5fd" />
        <rect x="6.5" y="8" width="23" height="19" rx="7.5" fill="#ffffff" />
        <rect x="3.5" y="14" width="3" height="7" rx="1.5" fill="#e0f2fe" />
        <rect x="29.5" y="14" width="3" height="7" rx="1.5" fill="#e0f2fe" />
        <rect x="10.5" y="13" width="15" height="6.5" rx="3.2" fill="#0f296b" />
        <circle cx="14.5" cy="16.2" r="1.7" fill="#38bdf8" />
        <circle cx="21.5" cy="16.2" r="1.7" fill="#38bdf8" />
        <path d="M14.5 22.8c1.1 1 5.9 1 7 0" stroke="#0041ca" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

const Chatbot = ({ initialOpen = false, analysisData = {} }) => {
    const [isOpen, setIsOpen] = useState(initialOpen);
    const [provider, setProvider] = useState('local-clinical-engine');
    const [messages, setMessages] = useState([
        { role: 'assistant', text: "Hello! I'm your RetinaCore clinical assistant. Ask me about the diagnostic status, model votes, vessel density, image quality, or DR guidance." }
    ]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const scrollRef = useRef(null);

    useEffect(() => {
        if (initialOpen) setIsOpen(true);
    }, [initialOpen]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const handleSend = async (text = input) => {
        if (!text.trim()) return;

        const newMessages = [...messages, { role: 'user', text }];
        setMessages(newMessages);
        setInput("");
        setIsTyping(true);

        try {
            const res = await api.post('/api/chat', {
                message: text,
                history: newMessages.slice(-6),
                analysisData: {
                    patient: analysisData.patient,
                    quality: analysisData.quality,
                    segmentation: analysisData.segmentation ? { metrics: analysisData.segmentation.metrics } : null,
                    diagnosis: analysisData.diagnosis ? {
                        verdict: analysisData.diagnosis.verdict,
                        label: analysisData.diagnosis.label,
                        confidence: analysisData.diagnosis.confidence,
                        consensus: analysisData.diagnosis.consensus,
                        models: analysisData.diagnosis.models
                    } : null,
                    classification: analysisData.classification ? {
                        verdict: analysisData.classification.verdict,
                        label: analysisData.classification.label,
                        confidence: analysisData.classification.confidence,
                        consensus: analysisData.classification.consensus,
                        models: analysisData.classification.models,
                        benchmark_metrics: analysisData.classification.benchmark_metrics
                    } : null
                }
            });
            const aiReply = res.data?.reply || "Unable to generate response.";
            if (res.data?.provider) setProvider(res.data.provider);
            setMessages([...newMessages, { role: 'assistant', text: aiReply }]);
        } catch (err) {
            setMessages([
                ...newMessages,
                { role: 'assistant', text: "Clinical assistant temporarily unreachable. Please check backend connection." }
            ]);
        } finally {
            setIsTyping(false);
        }
    };

    const quickPrompts = ["Diagnostic Status", "Model Votes", "Vessel Metrics", "Treatment Info"];

    return (
        <div className="position-fixed bottom-0 end-0 p-4 no-print" style={{ zIndex: 1050 }}>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.92, y: 18 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: 18 }}
                        className="mb-3 d-flex flex-column overflow-hidden"
                        style={{
                            width: '380px',
                            maxWidth: 'calc(100vw - 2rem)',
                            height: '536px',
                            border: '1px solid rgba(203, 213, 225, 0.9)',
                            borderRadius: '22px',
                            boxShadow: '0 24px 50px -12px rgba(15, 23, 42, 0.24)',
                            background: 'rgba(255, 255, 255, 0.96)',
                            backdropFilter: 'blur(14px)'
                        }}
                    >
                        {/* Sleek Sapphire Clinical Header */}
                        <div
                            className="p-3 px-4 d-flex justify-content-between align-items-center"
                            style={{
                                background: 'linear-gradient(135deg, #0a2d6e 0%, #0041ca 100%)',
                                color: '#ffffff'
                            }}
                        >
                            <div className="d-flex align-items-center gap-3">
                                <div className="position-relative">
                                    <div
                                        className="rounded-circle d-flex align-items-center justify-content-center"
                                        style={{
                                            width: '40px',
                                            height: '40px',
                                            background: 'rgba(255,255,255,0.16)',
                                            border: '1.5px solid rgba(255,255,255,0.55)'
                                        }}
                                    >
                                        <BotOrbSvg size={26} />
                                    </div>
                                    <span
                                        className="position-absolute bottom-0 end-0 rounded-circle"
                                        style={{ width: '11px', height: '11px', background: '#22c55e', border: '2px solid #0a2d6e' }}
                                    ></span>
                                </div>
                                <div>
                                    <h6 className="mb-0 fw-bold" style={{ color: '#ffffff', fontSize: '0.95rem' }}>
                                        RetinaCore Assistant
                                    </h6>
                                    <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.75)' }}>{provider}</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="btn btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center"
                                style={{
                                    width: '32px',
                                    height: '32px',
                                    background: 'rgba(255,255,255,0.16)',
                                    color: '#ffffff',
                                    border: '1px solid rgba(255,255,255,0.3)'
                                }}
                                onClick={() => setIsOpen(false)}
                                aria-label="Close Assistant"
                            >
                                <i className="bi bi-x-lg" style={{ fontSize: '0.85rem' }}></i>
                            </button>
                        </div>

                        {/* Chat Body */}
                        <div
                            ref={scrollRef}
                            className="flex-grow-1 p-3 overflow-auto"
                            style={{ scrollBehavior: 'smooth', background: '#f8fafc' }}
                        >
                            {messages.map((m, i) => (
                                <div
                                    key={i}
                                    className={`d-flex mb-3 ${m.role === 'user' ? 'justify-content-end' : 'justify-content-start'}`}
                                >
                                    {m.role === 'assistant' && (
                                        <div
                                            className="me-2 mt-auto rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                            style={{ width: '26px', height: '26px', background: '#0041ca' }}
                                        >
                                            <BotOrbSvg size={18} />
                                        </div>
                                    )}
                                    <div
                                        className="p-3"
                                        style={{
                                            maxWidth: '82%',
                                            fontSize: '0.85rem',
                                            lineHeight: '1.5',
                                            background: m.role === 'user'
                                                ? 'linear-gradient(135deg, #0041ca 0%, #2563eb 100%)'
                                                : '#ffffff',
                                            color: m.role === 'user' ? '#ffffff' : '#1e293b',
                                            border: m.role === 'user' ? 'none' : '1px solid #e2e8f0',
                                            boxShadow: m.role === 'user'
                                                ? '0 4px 12px rgba(0, 65, 202, 0.2)'
                                                : '0 2px 8px rgba(15, 23, 42, 0.05)',
                                            borderRadius: '16px',
                                            borderBottomRightRadius: m.role === 'user' ? '4px' : '16px',
                                            borderBottomLeftRadius: m.role === 'user' ? '16px' : '4px'
                                        }}
                                    >
                                        {m.text}
                                    </div>
                                </div>
                            ))}

                            {isTyping && (
                                <div className="d-flex justify-content-start mb-3">
                                    <div
                                        className="me-2 mt-auto rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                        style={{ width: '26px', height: '26px', background: '#0041ca' }}
                                    >
                                        <BotOrbSvg size={18} />
                                    </div>
                                    <div className="px-3 py-2 bg-white rounded-4 text-muted" style={{ border: '1px solid #e2e8f0' }}>
                                        <div className="d-flex gap-1 align-items-center">
                                            <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0 }} className="bg-primary rounded-circle" style={{ width: '5px', height: '5px' }} />
                                            <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="bg-primary rounded-circle" style={{ width: '5px', height: '5px' }} />
                                            <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="bg-primary rounded-circle" style={{ width: '5px', height: '5px' }} />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Quick Prompts */}
                        <div className="px-3 py-2" style={{ background: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
                            <div className="d-flex gap-2 overflow-auto pb-1 no-scrollbar">
                                {quickPrompts.map((p, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        className="btn btn-sm rounded-pill py-1 px-3 fw-semibold text-nowrap"
                                        style={{
                                            fontSize: '0.74rem',
                                            background: '#eff6ff',
                                            color: '#0041ca',
                                            border: '1px solid #bfdbfe'
                                        }}
                                        onClick={() => handleSend(p)}
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Input Area */}
                        <div className="p-3 bg-white" style={{ borderTop: '1px solid #e2e8f0' }}>
                            <div className="d-flex gap-2 align-items-center">
                                <input
                                    type="text"
                                    className="med-input py-2"
                                    style={{ fontSize: '0.88rem', borderRadius: '999px', background: '#f8fafc', borderColor: '#cbd5e1' }}
                                    placeholder="Ask RetinaCore assistant..."
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                />
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    type="button"
                                    className="btn p-0 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                    style={{
                                        width: '40px',
                                        height: '40px',
                                        background: 'linear-gradient(135deg, #0041ca 0%, #2563eb 100%)',
                                        color: '#ffffff',
                                        border: 0,
                                        boxShadow: '0 4px 12px rgba(0, 65, 202, 0.3)'
                                    }}
                                    onClick={() => handleSend()}
                                    aria-label="Send message"
                                >
                                    <i className="bi bi-send-fill" style={{ fontSize: '0.85rem' }}></i>
                                </motion.button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Luminous Royal-Blue Glowing Bot Orb Launcher (Matched to Reference Image) */}
            <motion.div
                initial={false}
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className={`position-relative ${isOpen ? 'd-none' : ''}`}
            >
                <motion.button
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    className="btn p-0 rounded-circle d-flex align-items-center justify-content-center"
                    style={{
                        width: '68px',
                        height: '68px',
                        background: 'linear-gradient(145deg, #3b82f6 0%, #0041ca 100%)',
                        border: '3px solid rgba(255, 255, 255, 0.94)',
                        boxShadow: '0 12px 28px -4px rgba(0, 65, 202, 0.45), 0 0 0 1px rgba(147, 197, 253, 0.6)'
                    }}
                    onClick={() => setIsOpen(!isOpen)}
                    aria-label="Open RetinaCore AI Assistant"
                >
                    <BotOrbSvg size={36} />
                </motion.button>
                <div
                    className="position-absolute top-0 end-0 rounded-circle"
                    style={{
                        width: '17px',
                        height: '17px',
                        background: '#22c55e',
                        border: '2.5px solid #ffffff',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                    }}
                ></div>
            </motion.div>
        </div>
    );
};

export default Chatbot;
