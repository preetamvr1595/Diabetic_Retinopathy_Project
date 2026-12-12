import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * Custom RetinaCore tactile 3D dropdown replacing native browser <select> popups.
 * Accepts options as [{ value, label }] or plain strings.
 */
const TactileSelect = ({
    name,
    value,
    onChange,
    options = [],
    ariaLabel,
    className = '',
    size = 'sm'
}) => {
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);

    const normalized = options.map((opt) =>
        typeof opt === 'string' ? { value: opt, label: opt } : opt
    );
    const activeOption = normalized.find((o) => o.value === value) || normalized[0];

    useEffect(() => {
        if (!open) return undefined;
        const onOutside = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const onEsc = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onOutside);
        document.addEventListener('keydown', onEsc);
        return () => {
            document.removeEventListener('mousedown', onOutside);
            document.removeEventListener('keydown', onEsc);
        };
    }, [open]);

    const handleSelect = (nextValue) => {
        setOpen(false);
        if (typeof onChange === 'function') {
            onChange({ target: { name, value: nextValue } });
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) {
                setOpen(true);
                return;
            }
            const idx = normalized.findIndex((o) => o.value === value);
            const delta = e.key === 'ArrowDown' ? 1 : -1;
            const nextIdx = (idx + delta + normalized.length) % normalized.length;
            if (typeof onChange === 'function') {
                onChange({ target: { name, value: normalized[nextIdx].value } });
            }
        }
    };

    return (
        <div
            ref={rootRef}
            className={`rc-select-wrap ${open ? 'is-open' : ''} ${className}`}
        >
            <button
                type="button"
                className={`rc-select-trigger ${size === 'sm' ? 'rc-select-sm' : ''}`}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={ariaLabel || name}
                onClick={() => setOpen((o) => !o)}
                onKeyDown={handleKeyDown}
            >
                <span className="rc-select-val">{activeOption?.label || ''}</span>
                <i className={`bi bi-chevron-down rc-select-chev ${open ? 'open' : ''}`}></i>
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        role="listbox"
                        aria-label={ariaLabel || name}
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="rc-select-menu"
                    >
                        {normalized.map((opt) => {
                            const selected = opt.value === value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    role="option"
                                    aria-selected={selected}
                                    className={`rc-select-opt ${selected ? 'selected' : ''}`}
                                    onClick={() => handleSelect(opt.value)}
                                >
                                    <span>{opt.label}</span>
                                    {selected && <i className="bi bi-check-lg"></i>}
                                </button>
                            );
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TactileSelect;
