import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { markLoaderRevealed, waitForModelReady } from '../../utils/loaderGate';
import { preloadImages } from '../../utils/preloadImages';

const TICK_COUNT = 60;
const TICKS = Array.from({ length: TICK_COUNT }, (_, i) => (i * 360) / TICK_COUNT);

export function ApertureLoader() {
  const { pathname } = useLocation();
  const isHomeRoute = pathname === '/' || pathname === '';
  const { isLoading, site, southframePhotos, mininduPhotos, designMoodboards } = usePortfolio();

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

  const hasRevealedRef = useRef(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressTextRef = useRef<HTMLSpanElement | null>(null);
  const visualPctRef = useRef(15);

  const setBarPercent = (pct: number) => {
    const clamped = Math.max(visualPctRef.current, Math.min(100, Math.round(pct)));
    visualPctRef.current = clamped;
    if (progressBarRef.current) {
      progressBarRef.current.style.width = `${clamped}%`;
    }
    if (progressTextRef.current) {
      progressTextRef.current.textContent = `LOADING ${clamped}%`;
    }
  };

  // Match UnifiedCameraHome's exact 32-tile hero mosaic pool + hero portrait
  const heroUrls = useMemo(() => {
    if (isLoading) return [] as string[];

    const urls: string[] = [];
    if (site.authorImage) urls.push(site.authorImage);
    else if (mininduPhotos[3]?.src) urls.push(mininduPhotos[3].src);

    const mosaicPool: string[] = [];
    const maxLen = Math.max(
      southframePhotos.length,
      designMoodboards.length,
      mininduPhotos.length
    );
    for (let i = 0; i < maxLen && mosaicPool.length < 32; i++) {
      if (southframePhotos[i]) {
        const src = southframePhotos[i].thumbSrc || southframePhotos[i].src;
        if (src) {
          mosaicPool.push(src);
          urls.push(src);
        }
      }
      if (designMoodboards[i] && mosaicPool.length < 32) {
        const src = designMoodboards[i].thumbSrc || designMoodboards[i].src;
        if (src) {
          mosaicPool.push(src);
          urls.push(src);
        }
      }
      if (mininduPhotos[i] && mosaicPool.length < 32) {
        const src = mininduPhotos[i].thumbSrc || mininduPhotos[i].src;
        if (src) {
          mosaicPool.push(src);
          urls.push(src);
        }
      }
    }

    return Array.from(new Set(urls.filter(Boolean)));
  }, [isLoading, site.authorImage, southframePhotos, mininduPhotos, designMoodboards]);

  const heroUrlsRef = useRef<string[]>([]);
  heroUrlsRef.current = heroUrls;

  // Zero-re-render DOM-only progress nudge while waiting for Supabase
  useEffect(() => {
    if (done || exiting) return;
    const timer = window.setInterval(() => {
      const cur = visualPctRef.current;
      if (cur >= 78) return;
      setBarPercent(cur + Math.max(1, (78 - cur) * 0.14));
    }, 80);
    return () => window.clearInterval(timer);
  }, [done, exiting]);

  // StrictMode-safe reveal: waits for Supabase + hero mosaic images + 3D GLB (on home),
  // with zero post-reveal background preload storms.
  useEffect(() => {
    if (done || isLoading || hasRevealedRef.current) return;

    let cancelled = false;
    let revealTimer = 0;
    let doneTimer = 0;

    const heroTask = preloadImages(
      heroUrlsRef.current,
      (loaded, total) => {
        if (cancelled || hasRevealedRef.current || total <= 0) return;
        setBarPercent(30 + (loaded / total) * 66);
      },
      5000
    );

    const readyTasks: Promise<void>[] = [heroTask];
    if (isHomeRoute) {
      readyTasks.push(waitForModelReady(2600));
    }

    void Promise.all(readyTasks).then(() => {
      if (cancelled || hasRevealedRef.current) return;
      setBarPercent(100);
      revealTimer = window.setTimeout(() => {
        if (cancelled || hasRevealedRef.current) return;
        hasRevealedRef.current = true;
        markLoaderRevealed();
        setExiting(true);
        doneTimer = window.setTimeout(() => {
          setDone(true);
        }, 420);
      }, 120);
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

      {/* Zero-re-render DOM-driven LOADING micro-label + hairline bar */}
      <div className="mt-4 flex flex-col items-center gap-2">
        <span
          ref={progressTextRef}
          className="font-archivo text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--text-secondary)]"
        >
          LOADING 15%
        </span>
        <div className="h-[1.5px] w-28 overflow-hidden bg-[var(--border-subtle)]">
          <div
            ref={progressBarRef}
            className="h-full bg-[#D12424] transition-[width] duration-200 ease-out"
            style={{ width: '15%' }}
          />
        </div>
      </div>
    </div>
  );
}
