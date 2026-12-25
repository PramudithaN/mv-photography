import { useEffect, useMemo, useRef, useState } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { preloadImages } from '../../utils/preloadImages';

const TICK_COUNT = 60;
const TICKS = Array.from({ length: TICK_COUNT }, (_, i) => (i * 360) / TICK_COUNT);

export function ApertureLoader() {
  const {
    isLoading,
    site,
    southframePhotos,
    mininduPhotos,
    designMoodboards,
    designProjects,
  } = usePortfolio();

  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [progress, setProgress] = useState(0);
  const startedPreloadRef = useRef(false);

  // Collect all critical images visible across the homepage so they are fully
  // downloaded & decoded before the loader reveals the site.
  const criticalUrls = useMemo(() => {
    if (isLoading) return [];
    const urls: string[] = [];

    if (site.authorImage) urls.push(site.authorImage);
    if (site.divisionCovers?.design) urls.push(site.divisionCovers.design);
    if (site.divisionCovers?.southframe) urls.push(site.divisionCovers.southframe);
    if (site.divisionCovers?.minindu) urls.push(site.divisionCovers.minindu);

    // Hero mosaic + contact sheet tiles + division leads
    const maxLen = Math.max(
      southframePhotos.length,
      designMoodboards.length,
      mininduPhotos.length
    );
    for (let i = 0; i < maxLen && i < 16; i++) {
      if (southframePhotos[i]) {
        urls.push(southframePhotos[i].thumbSrc || southframePhotos[i].src);
      }
      if (designMoodboards[i]) {
        urls.push(designMoodboards[i].thumbSrc || designMoodboards[i].src);
      }
      if (mininduPhotos[i]) {
        urls.push(mininduPhotos[i].thumbSrc || mininduPhotos[i].src);
      }
    }

    if (designProjects[0]?.coverImage) {
      urls.push(designProjects[0].coverImage);
    }

    // Contact section full background image
    const contactBg = southframePhotos[2]?.src || southframePhotos[0]?.src;
    if (contactBg) urls.push(contactBg);

    // Bio portrait fallback
    if (!site.authorImage && mininduPhotos[3]?.src) {
      urls.push(mininduPhotos[3].src);
    }

    return Array.from(new Set(urls.filter(Boolean)));
  }, [
    isLoading,
    site.authorImage,
    site.divisionCovers,
    southframePhotos,
    mininduPhotos,
    designMoodboards,
    designProjects,
  ]);

  useEffect(() => {
    if (done || isLoading || startedPreloadRef.current) return;
    startedPreloadRef.current = true;

    let cancelled = false;
    let doneTimer = 0;

    void preloadImages(
      criticalUrls,
      (loaded, total) => {
        if (cancelled) return;
        setProgress(total > 0 ? Math.round((loaded / total) * 100) : 100);
      },
      9000
    ).then(() => {
      if (cancelled) return;
      setProgress(100);
      setExiting(true);
      doneTimer = window.setTimeout(() => {
        if (!cancelled) setDone(true);
      }, 460);
    });

    return () => {
      cancelled = true;
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [done, isLoading, criticalUrls]);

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

      {/* Minimal LOADING micro-label + real image preload progress */}
      <div className="mt-4 flex flex-col items-center gap-2">
        <span className="font-archivo text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--text-secondary)]">
          {isLoading ? 'Loading' : `Loading ${progress}%`}
        </span>
        <div className="h-[1.5px] w-28 overflow-hidden bg-[var(--border-subtle)]">
          <div
            className="h-full bg-[#D12424] transition-[width] duration-200 ease-out"
            style={{ width: `${isLoading ? 8 : Math.max(8, progress)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
