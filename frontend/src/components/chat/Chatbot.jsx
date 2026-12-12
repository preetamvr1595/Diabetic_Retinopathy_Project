import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axiosConfig';
import avatarImg from '../../assets/chatbot_avatar.png';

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
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="mb-3 d-flex flex-column overflow-hidden"
                        style={{
                            width: '380px',
                            maxWidth: 'calc(100vw - 2rem)',
                            height: '540px',
                            border: '2px solid #1a1a1a',
                            borderRadius: '24px',
                            boxShadow: '6px 6px 0 #1a1a1a',
                            background: '#ffffeb'
                        }}
                    >
                        {/* Dark Editorial Clinical Header */}
                        <div
                            className="p-3 px-4 d-flex justify-content-between align-items-center"
                            style={{
                                background: '#1a1a1a',
                                color: '#ffffeb',
                                borderBottom: '2px solid #1a1a1a'
                            }}
                        >
                            <div className="d-flex align-items-center gap-3">
                                <div className="position-relative">
                                    <div className="p-1 rounded-circle" style={{ background: '#f0d7ff', border: '1.5px solid #ffffeb' }}>
                                        <img src={avatarImg} alt="AI" style={{ width: '36px', height: '36px', borderRadius: '50%' }} />
                                    </div>
                                    <span
                                        className="position-absolute bottom-0 end-0 rounded-circle"
                                        style={{ width: '11px', height: '11px', background: '#34d399', border: '2px solid #1a1a1a' }}
                                    ></span>
                                </div>
                                <div>
                                    <h6 className="mb-0 fw-bold" style={{ color: '#ffffeb', fontSize: '0.95rem' }}>
                                        RetinaCore <span style={{ fontFamily: 'var(--font-serif-italic)', fontStyle: 'italic', color: '#f0d7ff', fontWeight: 400 }}>Assistant</span>
                                    </h6>
                                    <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,235,0.68)' }}>{provider}</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="btn btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', background: '#f0d7ff', color: '#1a1a1a', border: '1.5px solid #ffffeb' }}
                                onClick={() => setIsOpen(false)}
                                aria-label="Close Assistant"
                            >
                                <i className="bi bi-x-lg fw-bold" style={{ fontSize: '0.85rem' }}></i>
                            </button>
                        </div>

                        {/* Chat Body */}
                        <div
                            ref={scrollRef}
                            className="flex-grow-1 p-3 overflow-auto"
                            style={{ scrollBehavior: 'smooth', background: '#ffffeb' }}
                        >
                            {messages.map((m, i) => (
                                <div
                                    key={i}
                                    className={`d-flex mb-3 ${m.role === 'user' ? 'justify-content-end' : 'justify-content-start'}`}
                                >
                                    {m.role === 'assistant' && (
                                        <div className="me-2 mt-auto">
                                            <img
                                                src={avatarImg}
                                                alt="Bot"
                                                style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #1a1a1a' }}
                                            />
                                        </div>
                                    )}
                                    <div
                                        className="p-3"
                                        style={{
                                            maxWidth: '82%',
                                            fontSize: '0.85rem',
                                            lineHeight: '1.5',
                                            background: m.role === 'user' ? '#0041ca' : '#ffffff',
                                            color: m.role === 'user' ? '#ffffff' : '#1a1a1a',
                                            border: '1.5px solid #1a1a1a',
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
                                    <div className="me-2 mt-auto">
                                        <img src={avatarImg} alt="Bot" style={{ width: '24px', height: '24px', borderRadius: '50%' }} />
                                    </div>
                                    <div className="px-3 py-2 bg-white rounded-4 text-muted" style={{ border: '1.5px solid #1a1a1a' }}>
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
                        <div className="px-3 py-2" style={{ background: '#f6f6e0', borderTop: '1.5px solid #1a1a1a' }}>
                            <div className="d-flex gap-2 overflow-auto pb-1 no-scrollbar">
                                {quickPrompts.map((p, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        className="btn btn-sm rounded-pill py-1 px-3 fw-bold text-nowrap"
                                        style={{
                                            fontSize: '0.73rem',
                                            background: '#ffffff',
                                            color: '#1a1a1a',
                                            border: '1.5px solid #1a1a1a'
                                        }}
                                        onClick={() => handleSend(p)}
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Input Area */}
                        <div className="p-3 bg-white" style={{ borderTop: '1.5px solid #1a1a1a' }}>
                            <div className="d-flex gap-2 align-items-center">
                                <input
                                    type="text"
                                    className="med-input py-2"
                                    style={{ fontSize: '0.88rem', borderRadius: '999px' }}
                                    placeholder="Ask clinical assistant..."
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                />
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    type="button"
                                    className="btn p-0 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                    style={{ width: '42px', height: '42px', background: '#0041ca', color: '#fff', border: '1.5px solid #1a1a1a' }}
                                    onClick={() => handleSend()}
                                    aria-label="Send message"
                                >
                                    <i className="bi bi-send-fill"></i>
                                </motion.button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Floating Avatar Button */}
            <motion.div
                initial={false}
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className={`position-relative ${isOpen ? 'd-none' : ''}`}
            >
                <motion.button
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    className="btn p-0 rounded-circle overflow-hidden"
                    style={{
                        width: '74px',
                        height: '74px',
                        border: '2.5px solid #1a1a1a',
                        boxShadow: '4px 4px 0 #1a1a1a',
                        background: '#f0d7ff'
                    }}
                    onClick={() => setIsOpen(!isOpen)}
                    aria-label="Open RetinaCore AI Assistant"
                >
                    <img src={avatarImg} alt="Chatbot" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </motion.button>
                <div
                    className="position-absolute top-0 end-0 rounded-circle"
                    style={{ width: '18px', height: '18px', background: '#34d399', border: '2px solid #1a1a1a' }}
                ></div>
            </motion.div>
        </div>
    );
};

export default Chatbot;
