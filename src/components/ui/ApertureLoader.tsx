import { useEffect, useMemo, useRef, useState } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { markLoaderRevealed } from '../../utils/loaderGate';
import { preloadImages } from '../../utils/preloadImages';

const TICK_COUNT = 60;
const TICKS = Array.from({ length: TICK_COUNT }, (_, i) => (i * 360) / TICK_COUNT);

function preloadInBackground(urls: string[]) {
  const unique = Array.from(new Set(urls.map((u) => (u || '').trim()).filter(Boolean)));
  if (unique.length === 0) return;

  const BATCH_SIZE = 4;
  let cursor = 0;

  const scheduleNext = () => {
    if (cursor >= unique.length) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    const runBatch = () => {
      const batch = unique.slice(cursor, cursor + BATCH_SIZE);
      cursor += BATCH_SIZE;
      void preloadImages(batch, undefined, 6000).then(() => {
        if (cursor < unique.length) {
          window.setTimeout(scheduleNext, 120);
        }
      });
    };

    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(runBatch, { timeout: 1000 });
    } else {
      window.setTimeout(runBatch, 180);
    }
  };

  // Let the 3D wireframe-to-textured intro finish completely before background fetches
  window.setTimeout(scheduleNext, 3200);
}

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
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        markLoaderRevealed();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  });
  const [progress, setProgress] = useState(12);
  const startedPreloadRef = useRef(false);

  // Smooth continuous trickle progress while waiting for data so the bar never
  // looks frozen at the start: moves briskly to ~78%, then finalizes cleanly to 100%.
  useEffect(() => {
    if (done || exiting) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 82) return prev;
        const step = Math.max(0.6, (82 - prev) * 0.11);
        return Math.min(82, prev + step);
      });
    }, 55);
    return () => window.clearInterval(interval);
  }, [done, exiting]);

  // Phase 1: ONLY hero-visible images block the loader so the site opens fast.
  const { heroUrls, deferredUrls } = useMemo(() => {
    if (isLoading) return { heroUrls: [] as string[], deferredUrls: [] as string[] };

    const hero: string[] = [];
    const deferred: string[] = [];

    if (site.authorImage) hero.push(site.authorImage);
    else if (mininduPhotos[3]?.src) hero.push(mininduPhotos[3].src);

    // First 12 interleaved thumbnails for the hero mosaic above the fold
    const maxLen = Math.max(
      southframePhotos.length,
      designMoodboards.length,
      mininduPhotos.length
    );
    for (let i = 0; i < maxLen; i++) {
      const candidates = [
        southframePhotos[i] ? southframePhotos[i].thumbSrc || southframePhotos[i].src : '',
        designMoodboards[i] ? designMoodboards[i].thumbSrc || designMoodboards[i].src : '',
        mininduPhotos[i] ? mininduPhotos[i].thumbSrc || mininduPhotos[i].src : '',
      ].filter(Boolean);

      for (const src of candidates) {
        if (hero.length < 12) {
          hero.push(src);
        } else {
          deferred.push(src);
        }
      }
    }

    // Division covers, contact backdrop, and project covers load in background after reveal
    if (site.divisionCovers?.design) deferred.unshift(site.divisionCovers.design);
    if (site.divisionCovers?.southframe) deferred.unshift(site.divisionCovers.southframe);
    if (site.divisionCovers?.minindu) deferred.unshift(site.divisionCovers.minindu);

    designProjects.forEach((proj) => {
      if (proj.coverImage) deferred.push(proj.coverImage);
    });

    const contactBg = southframePhotos[2]?.src || southframePhotos[0]?.src;
    if (contactBg) deferred.push(contactBg);

    const heroSet = new Set(hero);
    const uniqueDeferred = Array.from(new Set(deferred)).filter((u) => !heroSet.has(u));

    return {
      heroUrls: Array.from(heroSet),
      deferredUrls: uniqueDeferred,
    };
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
    let revealTimer = 0;
    let doneTimer = 0;

    // Glide to 100% smoothly once data is ready, then reveal straight into the 3D wireframe intro
    setProgress(100);
    revealTimer = window.setTimeout(() => {
      if (cancelled) return;
      markLoaderRevealed();
      setExiting(true);
      preloadInBackground([...heroUrls, ...deferredUrls]);
      doneTimer = window.setTimeout(() => {
        if (!cancelled) setDone(true);
      }, 420);
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(revealTimer);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [done, isLoading, heroUrls, deferredUrls]);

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

      {/* Minimal LOADING micro-label + smooth progress bar */}
      <div className="mt-4 flex flex-col items-center gap-2">
        <span className="font-archivo text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--text-secondary)]">
          Loading {Math.round(progress)}%
        </span>
        <div className="h-[1.5px] w-28 overflow-hidden bg-[var(--border-subtle)]">
          <div
            className="h-full bg-[#D12424] transition-[width] duration-150 ease-out"
            style={{ width: `${Math.round(progress)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
