import { useEffect, useState } from 'react';

const TICK_COUNT = 60;
const TICKS = Array.from({ length: TICK_COUNT }, (_, i) => (i * 360) / TICK_COUNT);
const SESSION_KEY = 'mv_aperture_intro_seen';

export function ApertureLoader() {
  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      return window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (done) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 320);

    const doneTimer = window.setTimeout(() => {
      setDone(true);
    }, 640);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [done]);

  if (done) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-primary)] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          exiting ? 'scale-105' : 'scale-100'
        }`}
      >
        <svg
          width="88"
          height="88"
          viewBox="-72 -72 144 144"
          aria-hidden="true"
          className="overflow-visible"
        >
          {/* Ring 1 (r=64): Outermost strictly concentric rotating arcs (counter-clockwise) */}
          <g className="animate-[spin_6s_linear_infinite_reverse]" style={{ transformOrigin: '0px 0px' }}>
            <circle
              cx="0"
              cy="0"
              r="64"
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeDasharray="68 134 44 156"
            />
          </g>

          {/* Ring 2 (r=57): Middle strictly concentric rotating arcs (clockwise) */}
          <g className="animate-[spin_4s_linear_infinite]" style={{ transformOrigin: '0px 0px' }}>
            <circle
              cx="0"
              cy="0"
              r="57"
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.72"
              strokeDasharray="52 98 38 170"
            />
          </g>

          {/* Ring 3 (r=50): Inner accent arc (fast counter-clockwise, crimson highlight) */}
          <g className="animate-[spin_3.2s_linear_infinite_reverse]" style={{ transformOrigin: '0px 0px' }}>
            <circle
              cx="0"
              cy="0"
              r="50"
              fill="none"
              stroke="#D12424"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray="34 118 22 140"
            />
          </g>

          {/* Tick Ring (r=36 to 43): Dense radial lens-knurl ticks (clockwise) */}
          <g className="animate-[spin_7s_linear_infinite]" style={{ transformOrigin: '0px 0px' }}>
            {TICKS.map((deg) => (
              <rect
                key={deg}
                x="-0.95"
                y="-43"
                width="1.9"
                height="7"
                fill={deg === 0 ? '#D12424' : 'var(--text-primary)'}
                transform={`rotate(${deg})`}
              />
            ))}
          </g>

          {/* Fine concentric inner hairline */}
          <circle cx="0" cy="0" r="33.5" fill="none" stroke="var(--text-primary)" strokeWidth="0.75" strokeOpacity="0.35" />

          {/* Center double-ring optical core */}
          <circle cx="0" cy="0" r="5.5" fill="none" stroke="var(--text-primary)" strokeWidth="1" strokeOpacity="0.55" />
          <circle cx="0" cy="0" r="2.2" fill="var(--text-primary)" />
        </svg>
      </div>

      {/* Plain minimal LOADING micro-label */}
      <span className="mt-4 font-archivo text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--text-secondary)]">
        Loading
      </span>
    </div>
  );
}
