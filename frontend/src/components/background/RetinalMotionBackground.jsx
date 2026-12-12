import React from 'react';
import retinacoreBgPlate from '../../assets/retinacore_bg_plate.webp';
import './RetinalMotionBackground.css';

const LEFT_CX = 107;
const LEFT_CY = 351;
const RIGHT_CX = 1230;
const RIGHT_CY = 337;

const MOTES = [
  { left: '20%', top: '26%', size: 11, dur: '11s', delay: '0s', dx: '12px', dy: '-20px' },
  { left: '28%', top: '76%', size: 14, dur: '14s', delay: '1.4s', dx: '-10px', dy: '-24px' },
  { left: '74%', top: '22%', size: 12, dur: '12s', delay: '0.8s', dx: '-12px', dy: '-18px' },
  { left: '82%', top: '74%', size: 15, dur: '15s', delay: '2.2s', dx: '10px', dy: '-22px' }
];

/**
 * Renders the RetinaCore reference optical backdrop layered with coordinate-locked
 * SVG motion graphics (orbital bezel rotation, sonar pulse ripples, optic-disc breath,
 * intraocular laser sweep, and bottom silk ribbon light glints).
 */
const RetinalMotionBackground = () => {
  return (
    <div className="rc-motion-bg no-print" aria-hidden="true">
      <div className="rc-bg-stage">
        <img
          src={retinacoreBgPlate}
          alt=""
          className="rc-bg-plate-img"
          decoding="async"
        />

        <svg
          className="rc-bg-hud-svg"
          viewBox="0 0 1344 756"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            {/* Left optic glow & intraocular scan mask */}
            <radialGradient id="rcLeftPulseGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
              <stop offset="48%" stopColor="#fde68a" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="rcRightIrisGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#60a5fa" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="rcBeamV" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="rcOrbitArcL" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="rcOrbitArcR" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="rcWaveSheenL" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="rcWaveSheenR" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <clipPath id="rcLeftApertureClip">
              <circle cx={LEFT_CX} cy={LEFT_CY} r="168" />
            </clipPath>

            <clipPath id="rcRightApertureClip">
              <circle cx={RIGHT_CX} cy={RIGHT_CY} r="118" />
            </clipPath>
          </defs>

          {/* ================= LEFT FUNDUS EYE MOTION LAYER ================= */}
          <g>
            {/* Subtle luminous optic disc + macula respiration glow */}
            <circle
              cx="183"
              cy="327"
              r="46"
              fill="url(#rcLeftPulseGlow)"
              className="rc-hud-breathe"
              style={{ transformOrigin: '183px 327px' }}
            />

            {/* Expanding sonar telemetry pulse ring */}
            <circle
              cx={LEFT_CX}
              cy={LEFT_CY}
              r="176"
              stroke="#ffffff"
              strokeWidth="2"
              className="rc-optic-ripple"
              style={{ transformOrigin: `${LEFT_CX}px ${LEFT_CY}px` }}
            />

            {/* Soft intraocular optical scan line clipped strictly inside circular iris */}
            <g clipPath="url(#rcLeftApertureClip)">
              <rect
                x={LEFT_CX - 180}
                y={LEFT_CY - 168}
                width="360"
                height="48"
                fill="url(#rcBeamV)"
                className="rc-scan-sweep-left"
              />
            </g>

            {/* Outer rotating dashed ring + glowing node aligned cleanly to (107, 351) */}
            <g className="rc-spin-cw-slow" style={{ transformOrigin: `${LEFT_CX}px ${LEFT_CY}px` }}>
              <circle
                cx={LEFT_CX}
                cy={LEFT_CY}
                r="285"
                stroke="#60a5fa"
                strokeOpacity="0.4"
                strokeWidth="1.4"
                strokeDasharray="14 14 4 14"
              />
              <path
                d={`M ${LEFT_CX} ${LEFT_CY - 214} A 214 214 0 0 1 ${LEFT_CX + 185.3} ${LEFT_CY - 107}`}
                stroke="url(#rcOrbitArcL)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx={LEFT_CX + 285} cy={LEFT_CY} r="3.5" fill="#ffffff" fillOpacity="0.92" />
            </g>

            {/* Counter-rotating frosted bezel ring segments */}
            <g className="rc-spin-ccw-med" style={{ transformOrigin: `${LEFT_CX}px ${LEFT_CY}px` }}>
              <circle
                cx={LEFT_CX}
                cy={LEFT_CY}
                r="242"
                stroke="#ffffff"
                strokeOpacity="0.58"
                strokeWidth="1.6"
                strokeDasharray="72 48 18 48"
              />
              <circle cx={LEFT_CX} cy={LEFT_CY - 242} r="3.5" fill="#ffffff" stroke="#38bdf8" strokeWidth="1.5" />
            </g>
          </g>

          {/* ================= RIGHT ICY-BLUE OCULAR TWIN LAYER ================= */}
          <g>
            <circle
              cx={RIGHT_CX}
              cy={RIGHT_CY}
              r="116"
              fill="url(#rcRightIrisGlow)"
              className="rc-hud-breathe"
              style={{ transformOrigin: `${RIGHT_CX}px ${RIGHT_CY}px` }}
            />

            <circle
              cx={RIGHT_CX}
              cy={RIGHT_CY}
              r="124"
              stroke="#ffffff"
              strokeWidth="1.8"
              className="rc-optic-ripple rc-optic-ripple-delay"
              style={{ transformOrigin: `${RIGHT_CX}px ${RIGHT_CY}px` }}
            />

            <g clipPath="url(#rcRightApertureClip)">
              <rect
                x={RIGHT_CX - 130}
                y={RIGHT_CY - 120}
                width="260"
                height="36"
                fill="url(#rcBeamV)"
                className="rc-scan-sweep-right"
              />
            </g>

            <g className="rc-spin-ccw-med" style={{ transformOrigin: `${RIGHT_CX}px ${RIGHT_CY}px` }}>
              <circle
                cx={RIGHT_CX}
                cy={RIGHT_CY}
                r="214"
                stroke="#ffffff"
                strokeOpacity="0.62"
                strokeWidth="1.5"
                strokeDasharray="16 14 4 14"
              />
              <path
                d={`M ${RIGHT_CX - 148} ${RIGHT_CY} A 148 148 0 0 1 ${RIGHT_CX} ${RIGHT_CY - 148}`}
                stroke="url(#rcOrbitArcR)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx={RIGHT_CX - 214} cy={RIGHT_CY} r="3.2" fill="#ffffff" fillOpacity="0.9" />
            </g>

            <g className="rc-spin-cw-slow" style={{ transformOrigin: `${RIGHT_CX}px ${RIGHT_CY}px` }}>
              <circle
                cx={RIGHT_CX}
                cy={RIGHT_CY}
                r="176"
                stroke="#ffffff"
                strokeOpacity="0.54"
                strokeWidth="1.8"
                strokeDasharray="56 36 14 36"
              />
              <circle cx={RIGHT_CX} cy={RIGHT_CY + 176} r="3.2" fill="#ffffff" stroke="#60a5fa" strokeWidth="1.5" />
            </g>
          </g>

          {/* ================= SWEEPING BOTTOM SILK LIGHT SHIMMER ================= */}
          <path
            d="M -10 592 C 78 686 196 718 395 738"
            stroke="url(#rcWaveSheenL)"
            strokeWidth="2.6"
            strokeDasharray="150 620"
            strokeLinecap="round"
            className="rc-silk-glint-left"
          />
          <path
            d="M 835 752 C 995 712 1150 658 1350 595"
            stroke="url(#rcWaveSheenR)"
            strokeWidth="2.8"
            strokeDasharray="180 680"
            strokeLinecap="round"
            className="rc-silk-glint-right"
          />
        </svg>
      </div>

      {/* Subtle Floating Optical Motes */}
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
