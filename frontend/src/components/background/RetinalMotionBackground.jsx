import React from 'react';
import './RetinalMotionBackground.css';

const MOTES = [
  { left: '16%', top: '26%', size: 10, dur: '11s', delay: '0s', dx: '10px', dy: '-18px' },
  { left: '24%', top: '76%', size: 14, dur: '14s', delay: '1.2s', dx: '-8px', dy: '-22px' },
  { left: '77%', top: '22%', size: 12, dur: '12s', delay: '0.6s', dx: '-12px', dy: '-16px' },
  { left: '84%', top: '74%', size: 15, dur: '15s', delay: '2.0s', dx: '10px', dy: '-24px' }
];

/**
 * Full-screen GPU-animated clinical retinal background matching the frosted ice-blue
 * ocular reticle motif: soft photographic-grade fundus orb (left), cool cyan optical
 * HUD orb (right), tapered + crosshairs, expanding telemetry ripples, and flowing
 * translucent corner silk ribbons.
 */
const RetinalMotionBackground = () => {
  return (
    <div className="rc-motion-bg no-print" aria-hidden="true">
      {/* LEFT SIDE: Soft Translucent Retinal Fundus Orb + Frosted Concentric HUD */}
      <div className="rc-bg-orb-left">
        <svg viewBox="0 0 600 600" fill="none" style={{ width: '100%', height: '100%' }}>
          <defs>
            <radialGradient id="rcLeftOuterAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.72" />
              <stop offset="56%" stopColor="#bfdbfe" stopOpacity="0.34" />
              <stop offset="86%" stopColor="#dbeafe" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#e8f1ff" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="rcLeftFundusFill" cx="46%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fde6da" stopOpacity="0.86" />
              <stop offset="38%" stopColor="#f8cbb8" stopOpacity="0.72" />
              <stop offset="68%" stopColor="#eab7c8" stopOpacity="0.52" />
              <stop offset="88%" stopColor="#c7d8fa" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#dbeafe" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="rcLeftFoveaBlur" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6b3e5b" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#a45d72" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#f3c5b8" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="rcLeftOpticFlare" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="42%" stopColor="#fff7e6" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="rcCrossFadeH" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="22%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.82" />
              <stop offset="78%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="rcCrossFadeV" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="22%" stopColor="#ffffff" stopOpacity="0.62" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.82" />
              <stop offset="78%" stopColor="#ffffff" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <filter id="rcTissueBlur" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="2.4" />
            </filter>

            <filter id="rcVesselSoft" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="0.65" />
            </filter>

            <clipPath id="rcLeftFundusClip">
              <circle cx="300" cy="300" r="144" />
            </clipPath>
          </defs>

          {/* Soft Outer Frosted Bloom */}
          <circle cx="300" cy="300" r="286" fill="url(#rcLeftOuterAura)" />

          {/* Tapered Optical Calibration Crosshairs */}
          <line x1="12" y1="300" x2="588" y2="300" stroke="url(#rcCrossFadeHR)" strokeWidth="1.2" />
          <line x1="300" y1="12" x2="300" y2="588" stroke="url(#rcCrossFadeVR)" strokeWidth="1.2" />

          {/* Multi-layered Translucent Glass Bezel Rings */}
          <circle cx="300" cy="300" r="264" stroke="#ffffff" strokeOpacity="0.46" strokeWidth="1.2" />
          <circle cx="300" cy="300" r="242" stroke="#bfdbfe" strokeOpacity="0.42" strokeWidth="8" />
          <circle cx="300" cy="300" r="222" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1.6" />
          <circle cx="300" cy="300" r="188" stroke="#dbeafe" strokeOpacity="0.6" strokeWidth="10" />
          <circle cx="300" cy="300" r="168" stroke="#ffffff" strokeOpacity="0.82" strokeWidth="1.8" />

          {/* Expanding Sonar Pulse Ring */}
          <circle cx="300" cy="300" r="164" className="rc-optic-ripple" stroke="#ffffff" strokeWidth="1.8" />

          {/* Smooth Rotating Precision Ring Segments (Zero Triangle Wedges) */}
          <g className="rc-spin-cw-slow">
            <circle
              cx="300"
              cy="300"
              r="252"
              stroke="#93c5fd"
              strokeOpacity="0.55"
              strokeWidth="1.5"
              strokeDasharray="44 26 8 26"
            />
            <circle cx="552" cy="300" r="3.5" fill="#ffffff" fillOpacity="0.9" />
            <circle cx="48" cy="300" r="3.5" fill="#93c5fd" fillOpacity="0.85" />
          </g>

          <g className="rc-spin-ccw-med">
            <circle
              cx="300"
              cy="300"
              r="204"
              stroke="#60a5fa"
              strokeOpacity="0.45"
              strokeWidth="1.8"
              strokeDasharray="64 32 14 32"
            />
            <circle cx="300" cy="96" r="3.5" fill="#ffffff" stroke="#60a5fa" strokeWidth="1.5" />
            <circle cx="300" cy="504" r="3.5" fill="#ffffff" stroke="#60a5fa" strokeWidth="1.5" />
          </g>

          {/* Soft Feathered Retinal Fundus Core */}
          <g clipPath="url(#rcLeftFundusClip)" className="rc-pulse-soft" style={{ opacity: 0.78 }}>
            <circle cx="300" cy="300" r="144" fill="url(#rcLeftFundusFill)" filter="url(#rcTissueBlur)" />

            {/* Soft Macula & Foveal Shadow */}
            <circle cx="288" cy="298" r="54" fill="url(#rcLeftFoveaBlur)" filter="url(#rcTissueBlur)" />
            <circle cx="284" cy="296" r="18" fill="#582c4d" fillOpacity="0.48" filter="url(#rcTissueBlur)" />

            {/* Luminous Optic Disc Flare (~2 o'clock) */}
            <circle cx="372" cy="256" r="38" fill="url(#rcLeftOpticFlare)" filter="url(#rcTissueBlur)" />

            {/* Branching Delicate Vascular Tree */}
            <g filter="url(#rcVesselSoft)" strokeLinecap="round">
              <path
                d="M352 264 C324 222 276 196 210 198 M352 264 C308 238 258 232 192 252 M352 264 C322 308 274 352 204 374 M352 264 C372 308 380 356 356 410"
                stroke="#9f4d5e"
                strokeOpacity="0.48"
                strokeWidth="2.4"
              />
              <path
                d="M284 214 C258 184 228 172 192 174 M254 240 C222 256 192 274 168 292 M296 328 C272 364 242 390 212 406 M358 242 C384 216 408 204 432 204"
                stroke="#b55d63"
                strokeOpacity="0.42"
                strokeWidth="1.6"
              />
              <path
                d="M286 296 C264 276 236 270 206 274 M286 296 C262 318 238 336 208 344 M352 264 C388 268 418 286 438 318 M322 232 C336 202 356 180 386 168"
                stroke="#c26b6e"
                strokeOpacity="0.34"
                strokeWidth="1.25"
              />
              <path
                d="M236 198 C218 214 202 222 180 228 M246 346 C228 364 210 376 186 382 M370 324 C396 338 416 354 428 378"
                stroke="#a44f60"
                strokeOpacity="0.3"
                strokeWidth="1.05"
              />
            </g>
          </g>

          {/* Inner Precision Aperture Rim */}
          <circle cx="300" cy="300" r="144" stroke="#ffffff" strokeOpacity="0.92" strokeWidth="2.6" />
          <circle cx="300" cy="300" r="72" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="5 7" />
        </svg>
      </div>

      {/* RIGHT SIDE: Cool Icy-Blue Holographic Ocular Twin HUD */}
      <div className="rc-bg-orb-right">
        <svg viewBox="0 0 600 600" fill="none" style={{ width: '100%', height: '100%' }}>
          <defs>
            <radialGradient id="rcRightOuterAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.44" />
              <stop offset="56%" stopColor="#bfdbfe" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#dbeafe" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="rcRightIrisFill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#eff6ff" stopOpacity="0.88" />
              <stop offset="38%" stopColor="#bfdbfe" stopOpacity="0.62" />
              <stop offset="72%" stopColor="#93c5fd" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.08" />
            </radialGradient>

            <radialGradient id="rcRightMaculaGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
              <stop offset="60%" stopColor="#60a5fa" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#dbeafe" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="rcCrossFadeHR" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="22%" stopColor="#ffffff" stopOpacity="0.68" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.86" />
              <stop offset="78%" stopColor="#ffffff" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="rcCrossFadeVR" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="22%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.86" />
              <stop offset="78%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <filter id="rcRightSoftBlur" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="1.8" />
            </filter>

            <clipPath id="rcRightFundusClip">
              <circle cx="300" cy="300" r="144" />
            </clipPath>
          </defs>

          <circle cx="300" cy="300" r="286" fill="url(#rcRightOuterAura)" />

          {/* Tapered Optical Calibration Crosshairs */}
          <line x1="12" y1="300" x2="588" y2="300" stroke="url(#rcCrossFadeHR)" strokeWidth="1.2" />
          <line x1="300" y1="12" x2="300" y2="588" stroke="url(#rcCrossFadeVR)" strokeWidth="1.2" />

          {/* Translucent Frosted Concentric Glass Rings */}
          <circle cx="300" cy="300" r="264" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.2" />
          <circle cx="300" cy="300" r="242" stroke="#bfdbfe" strokeOpacity="0.45" strokeWidth="9" />
          <circle cx="300" cy="300" r="222" stroke="#ffffff" strokeOpacity="0.78" strokeWidth="1.6" />
          <circle cx="300" cy="300" r="186" stroke="#e0f2fe" strokeOpacity="0.65" strokeWidth="12" />
          <circle cx="300" cy="300" r="166" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="2" />

          {/* Expanding Sonar Pulse Ring */}
          <circle cx="300" cy="300" r="164" className="rc-optic-ripple rc-optic-ripple-delay" stroke="#ffffff" strokeWidth="1.8" />

          {/* Counter-Rotating Precision Gauge Arcs */}
          <g className="rc-spin-ccw-med">
            <circle
              cx="300"
              cy="300"
              r="252"
              stroke="#60a5fa"
              strokeOpacity="0.48"
              strokeWidth="1.5"
              strokeDasharray="36 22 8 22"
            />
            <circle cx="552" cy="300" r="3.5" fill="#ffffff" fillOpacity="0.9" />
            <circle cx="48" cy="300" r="3.5" fill="#60a5fa" fillOpacity="0.85" />
          </g>

          <g className="rc-spin-cw-slow">
            <circle
              cx="300"
              cy="300"
              r="204"
              stroke="#ffffff"
              strokeOpacity="0.65"
              strokeWidth="2.2"
              strokeDasharray="58 28 12 28"
            />
          </g>

          {/* Cool Ice-Blue Monochromatic Optical Mirror Interior */}
          <g clipPath="url(#rcRightFundusClip)" className="rc-pulse-soft" style={{ opacity: 0.72 }}>
            <circle cx="300" cy="300" r="144" fill="url(#rcRightIrisFill)" />
            <circle cx="300" cy="300" r="56" fill="url(#rcRightMaculaGlow)" filter="url(#rcRightSoftBlur)" />
            <circle cx="242" cy="256" r="24" fill="#ffffff" fillOpacity="0.62" filter="url(#rcRightSoftBlur)" />

            <g filter="url(#rcRightSoftBlur)" strokeLinecap="round">
              <path
                d="M254 264 C282 222 326 198 392 204 M254 264 C298 236 346 234 408 258 M254 264 C284 310 330 352 396 374 M254 264 C236 310 232 356 254 406"
                stroke="#60a5fa"
                strokeOpacity="0.34"
                strokeWidth="2.2"
              />
              <path
                d="M322 214 C346 188 378 178 408 180 M344 246 C376 260 402 276 426 296 M312 328 C336 364 366 388 396 402"
                stroke="#3b82f6"
                strokeOpacity="0.28"
                strokeWidth="1.5"
              />
            </g>
          </g>

          {/* Inner Precision Focus Circles */}
          <circle cx="300" cy="300" r="144" stroke="#ffffff" strokeOpacity="0.92" strokeWidth="2.6" />
          <circle cx="300" cy="300" r="88" stroke="#ffffff" strokeOpacity="0.58" strokeWidth="1.2" />
          <circle cx="300" cy="300" r="46" stroke="#93c5fd" strokeOpacity="0.52" strokeWidth="1.4" />
        </svg>
      </div>

      {/* SWEEPING BOTTOM CORNER TRANSLUCENT SILK RIBBONS */}
      <svg
        className="rc-motion-waves"
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="rcSilkLeft" x1="0%" y1="100%" x2="75%" y2="0%">
            <stop offset="0%" stopColor="#c7deff" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#e8f2ff" stopOpacity="0.36" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="rcSilkRight" x1="100%" y1="100%" x2="25%" y2="0%">
            <stop offset="0%" stopColor="#bed8ff" stopOpacity="0.72" />
            <stop offset="52%" stopColor="#e2eeff" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="rcSilkRimL" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="70%" stopColor="#ffffff" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="rcSilkRimR" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="68%" stopColor="#e0f2fe" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Left corner sweeping translucent silk wave */}
        <g className="rc-wave-layer-1">
          <path
            d="M-60,210 C180,255 370,315 620,360 L-60,360 Z"
            fill="url(#rcSilkLeft)"
          />
          <path
            d="M-60,210 C180,255 370,315 620,360"
            stroke="url(#rcSilkRimL)"
            strokeWidth="2.5"
            fill="none"
          />
          <path
            d="M-40,264 C160,295 320,335 480,360 L-40,360 Z"
            fill="url(#rcSilkLeft)"
            opacity="0.72"
          />
        </g>

        {/* Right corner sweeping translucent silk wave */}
        <g className="rc-wave-layer-2">
          <path
            d="M1500,155 C1240,210 1030,285 740,360 L1500,360 Z"
            fill="url(#rcSilkRight)"
          />
          <path
            d="M1500,155 C1240,210 1030,285 740,360"
            stroke="url(#rcSilkRimR)"
            strokeWidth="2.5"
            fill="none"
          />
          <path
            d="M1500,224 C1280,265 1100,318 890,360 L1500,360 Z"
            fill="url(#rcSilkRight)"
            opacity="0.68"
          />
        </g>
      </svg>

      {/* SUBTLE LUMINOUS AMBIENT MOTES */}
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
