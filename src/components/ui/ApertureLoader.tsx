import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { markLoaderRevealed, waitForModelReady } from '../../utils/loaderGate';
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
          window.setTimeout(scheduleNext, 160);
        }
      });
    };

    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(runBatch, { timeout: 1000 });
    } else {
      window.setTimeout(runBatch, 220);
    }
  };

  // Start background warming only after the 3D wireframe-to-solid intro has completely settled
  window.setTimeout(scheduleNext, 2400);
}

export function ApertureLoader() {
  const { pathname } = useLocation();
  const isHomeRoute = pathname === '/' || pathname === '';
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
  const [progress, setProgress] = useState(14);
  const hasRevealedRef = useRef(false);

  // Split image URLs into hero-only (fast preload before reveal) vs deferred (silent background load)
  const { heroUrls, deferredUrls } = useMemo(() => {
    if (isLoading) return { heroUrls: [] as string[], deferredUrls: [] as string[] };

    const hero: string[] = [];
    const deferred: string[] = [];

    if (site.authorImage) hero.push(site.authorImage);
    else if (mininduPhotos[3]?.src) hero.push(mininduPhotos[3].src);

    // Match UnifiedCameraHome's exact 32-tile hero mosaic pool so EVERY image
    // visible in the hero grid is already loaded before the loader finishes.
    const mosaicPool: string[] = [];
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
        if (mosaicPool.length < 32) {
          mosaicPool.push(src);
          hero.push(src);
        } else {
          deferred.push(src);
        }
      }
    }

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

  const deferredRef = useRef<string[]>([]);
  deferredRef.current = deferredUrls;
  const heroUrlsRef = useRef<string[]>([]);
  heroUrlsRef.current = heroUrls;

  // Smooth continuous trickle progress while loading so the bar never looks frozen
  useEffect(() => {
    if (done || exiting) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 84) return prev;
        const step = Math.max(0.7, (84 - prev) * 0.12);
        return Math.min(84, prev + step);
      });
    }, 55);
    return () => window.clearInterval(interval);
  }, [done, exiting]);

  // StrictMode-safe reveal: only sets hasRevealedRef when actually revealing (never before cleanup)
  useEffect(() => {
    if (done || isLoading || hasRevealedRef.current) return;

    let cancelled = false;
    let revealTimer = 0;
    let doneTimer = 0;

    // Preload ALL hero mosaic grid images + wait for the 3D camera GLB (on home)
    // so every hero image is already rendered and ready the moment the loader finishes.
    const heroProgressTask = preloadImages(
      heroUrlsRef.current,
      (loaded, total) => {
        if (cancelled || hasRevealedRef.current || total <= 0) return;
        const pct = 35 + Math.round((loaded / total) * 60);
        setProgress((prev) => Math.max(prev, Math.min(96, pct)));
      },
      6000
    );
    const readyTasks: Promise<void>[] = [heroProgressTask];
    if (isHomeRoute) {
      readyTasks.push(waitForModelReady(3500));
    }

    void Promise.all(readyTasks).then(() => {
      if (cancelled || hasRevealedRef.current) return;
      setProgress(100);
      revealTimer = window.setTimeout(() => {
        if (cancelled || hasRevealedRef.current) return;
        hasRevealedRef.current = true;
        markLoaderRevealed();
        setExiting(true);
        preloadInBackground(deferredRef.current);
        doneTimer = window.setTimeout(() => {
          setDone(true);
        }, 540);
      }, 180);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(revealTimer);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [done, isLoading, isHomeRoute]);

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
            className="h-full bg-[#D12424] transition-[width] duration-300 ease-out"
            style={{ width: `${Math.round(progress)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
