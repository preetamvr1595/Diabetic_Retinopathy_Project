import React from 'react';
import './RetinalMotionBackground.css';

const MOTES = [
  { left: '14%', top: '24%', size: 12, dur: '10s', delay: '0s', dx: '12px', dy: '-24px' },
  { left: '22%', top: '76%', size: 16, dur: '13s', delay: '1.4s', dx: '-10px', dy: '-28px' },
  { left: '78%', top: '22%', size: 14, dur: '11s', delay: '0.8s', dx: '-14px', dy: '-20px' },
  { left: '84%', top: '74%', size: 18, dur: '14s', delay: '2.2s', dx: '12px', dy: '-30px' },
  { left: '6%', top: '58%', size: 9, dur: '9s', delay: '1.1s', dx: '8px', dy: '-18px' },
  { left: '92%', top: '54%', size: 10, dur: '12s', delay: '0.4s', dx: '-10px', dy: '-22px' }
];

const RetinalMotionBackground = () => {
  return (
    <div className="rc-motion-bg no-print" aria-hidden="true">
      <div className="rc-motion-grid" />

      {/* LEFT SIDE: Animated Retinal Fundus + Concentric Scanner HUD */}
      <div className="rc-bg-orb-left">
        <svg viewBox="0 0 560 560" fill="none" style={{ width: '100%', height: '100%' }}>
          <defs>
            <radialGradient id="rcBgFundusHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.48" />
              <stop offset="68%" stopColor="#bfdbfe" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#e5f0ff" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="rcBgFundusSphere" cx="44%" cy="46%" r="50%">
              <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.92" />
              <stop offset="32%" stopColor="#fdba74" stopOpacity="0.72" />
              <stop offset="66%" stopColor="#f97316" stopOpacity="0.34" />
              <stop offset="92%" stopColor="#60a5fa" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="rcBgOpticDisc" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#fde68a" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#fdba74" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="rcSweepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0041ca" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>

            <clipPath id="rcFundusClip">
              <circle cx="280" cy="280" r="144" />
            </clipPath>
          </defs>

          {/* Outer optical bloom */}
          <circle cx="280" cy="280" r="270" fill="url(#rcBgFundusHalo)" />

          {/* Concentric glass rings */}
          <circle cx="280" cy="280" r="236" stroke="#60a5fa" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="280" cy="280" r="204" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2.2" />
          <circle cx="280" cy="280" r="172" stroke="#3b82f6" strokeOpacity="0.25" strokeWidth="1.2" />

          {/* Crosshair Calibration Lines */}
          <line x1="20" y1="280" x2="540" y2="280" stroke="#60a5fa" strokeOpacity="0.28" strokeWidth="1" />
          <line x1="280" y1="20" x2="280" y2="540" stroke="#60a5fa" strokeOpacity="0.28" strokeWidth="1" />

          {/* Slowly Rotating Outer Telemetry Ring */}
          <g className="rc-spin-cw-slow">
            <circle
              cx="280"
              cy="280"
              r="220"
              stroke="#0041ca"
              strokeOpacity="0.3"
              strokeWidth="2"
              strokeDasharray="18 14 4 14"
            />
            <circle cx="500" cy="280" r="4.5" fill="#0041ca" fillOpacity="0.65" />
            <circle cx="60" cy="280" r="4.5" fill="#38bdf8" fillOpacity="0.75" />
          </g>

          {/* Counter-Rotating Mid Diagnostic Ring */}
          <g className="rc-spin-ccw-med">
            <circle
              cx="280"
              cy="280"
              r="186"
              stroke="#38bdf8"
              strokeOpacity="0.55"
              strokeWidth="2.5"
              strokeDasharray="48 22 10 22"
            />
            <circle cx="280" cy="94" r="5" fill="#ffffff" stroke="#0041ca" strokeWidth="2" />
            <circle cx="280" cy="466" r="5" fill="#ffffff" stroke="#0041ca" strokeWidth="2" />
          </g>

          {/* Warm Fundus Retina Interior */}
          <g clipPath="url(#rcFundusClip)" className="rc-pulse-soft">
            <circle cx="280" cy="280" r="144" fill="url(#rcBgFundusSphere)" />

            {/* Optic Disc & Macula Glow */}
            <circle cx="322" cy="242" r="34" fill="url(#rcBgOpticDisc)" />
            <circle cx="268" cy="286" r="28" fill="#ea580c" fillOpacity="0.26" />
            <circle cx="268" cy="286" r="14" fill="#9a3412" fillOpacity="0.38" />

            {/* Delicate Branching Retinal Vascular Tree */}
            <path
              d="M322 242C290 198 242 178 186 196M322 242C276 218 226 220 172 246M322 242C298 294 248 336 184 344M322 242C344 288 352 336 322 388"
              stroke="#dc2626"
              strokeOpacity="0.48"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M242 198C222 176 198 164 170 162M232 232C206 254 186 266 154 274M278 308C258 344 236 368 206 382M336 216C358 188 384 174 412 168"
              stroke="#ea580c"
              strokeOpacity="0.42"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M322 242C362 252 392 276 416 312M298 212C312 180 334 156 362 142"
              stroke="#b91c1c"
              strokeOpacity="0.34"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>

          {/* Rotating Optical Radar Sweep Wedge */}
          <g className="rc-sweep-wedge">
            <path
              d="M280 280 L280 120 A160 160 0 0 1 418 200 Z"
              fill="url(#rcSweepGrad)"
            />
          </g>

          {/* Inner Precision Iris Reticle Ring */}
          <circle cx="280" cy="280" r="144" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="3" />
          <circle cx="280" cy="280" r="64" stroke="#0041ca" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="6 6" />
        </svg>
      </div>

      {/* RIGHT SIDE: Precision Cyan-Blue Ocular Lens HUD */}
      <div className="rc-bg-orb-right">
        <svg viewBox="0 0 560 560" fill="none" style={{ width: '100%', height: '100%' }}>
          <defs>
            <radialGradient id="rcRightGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#60a5fa" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#dbeafe" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="rcLensCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="32%" stopColor="#bae6fd" stopOpacity="0.58" />
              <stop offset="72%" stopColor="#38bdf8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.06" />
            </radialGradient>
          </defs>

          <circle cx="280" cy="280" r="270" fill="url(#rcRightGlow)" />

          {/* Symmetrical calibration crosshairs */}
          <line x1="16" y1="280" x2="544" y2="280" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="280" y1="16" x2="280" y2="544" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1.2" />

          {/* Frosted outer circles */}
          <circle cx="280" cy="280" r="238" stroke="#60a5fa" strokeOpacity="0.32" strokeWidth="1.5" />
          <circle cx="280" cy="280" r="204" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="2.4" />

          {/* Outer Counter-Rotating Telemetry Arcs */}
          <g className="rc-spin-ccw-med">
            <circle
              cx="280"
              cy="280"
              r="222"
              stroke="#0284c7"
              strokeOpacity="0.34"
              strokeWidth="2.2"
              strokeDasharray="32 18 8 18"
            />
            <circle cx="502" cy="280" r="4.5" fill="#0041ca" fillOpacity="0.65" />
            <circle cx="58" cy="280" r="4.5" fill="#38bdf8" fillOpacity="0.8" />
          </g>

          {/* Mid Rotating Segmented Dial */}
          <g className="rc-spin-cw-slow">
            <circle
              cx="280"
              cy="280"
              r="168"
              stroke="#0041ca"
              strokeOpacity="0.28"
              strokeWidth="4"
              strokeDasharray="16 12"
            />
          </g>

          {/* Translucent Optical Lens Body */}
          <g className="rc-pulse-soft">
            <circle cx="280" cy="280" r="142" fill="url(#rcLensCore)" stroke="#ffffff" strokeOpacity="0.92" strokeWidth="3" />
            <circle cx="280" cy="280" r="96" stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="1.8" />
            <circle cx="280" cy="280" r="52" stroke="#0041ca" strokeOpacity="0.35" strokeWidth="2.2" />
          </g>

          {/* Fast Inner Focus Reticle */}
          <g className="rc-spin-cw-fast">
            <path d="M280 212 A68 68 0 0 1 348 280" stroke="#0041ca" strokeOpacity="0.58" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M280 348 A68 68 0 0 1 212 280" stroke="#0284c7" strokeOpacity="0.58" strokeWidth="2.5" strokeLinecap="round" />
          </g>

          {/* Specular optical flare dots */}
          <circle cx="246" cy="244" r="10" fill="#ffffff" fillOpacity="0.8" />
          <circle cx="312" cy="316" r="5" fill="#bae6fd" fillOpacity="0.65" />
        </svg>
      </div>

      {/* BOTTOM FLUID SILK WAVES */}
      <svg
        className="rc-motion-waves"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="rcWaveFill1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="rcWaveFill2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#c7d2fe" stopOpacity="0.38" />
          </linearGradient>
        </defs>

        <path
          className="rc-wave-layer-1"
          d="M0,192 C280,272 560,118 860,186 C1110,242 1290,148 1440,172 L1440,320 L0,320 Z"
          fill="url(#rcWaveFill1)"
        />
        <path
          className="rc-wave-layer-2"
          d="M0,236 C310,164 620,282 940,214 C1160,168 1310,236 1440,212 L1440,320 L0,320 Z"
          fill="url(#rcWaveFill2)"
        />
      </svg>

      {/* FLOATING LUMINOUS MOTES */}
      <div className="rc-motes">
        {MOTES.map((m, idx) => (
          <span
            key={idx}
            className="rc-mote"
            style={{
              left: m.left,
              top: m.top,
              width: `${m.size}px`,
              height: `${m.size}px`,
              '--dur': m.dur,
              '--delay': m.delay,
              '--dx': m.dx,
              '--dy': m.dy
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default RetinalMotionBackground;
