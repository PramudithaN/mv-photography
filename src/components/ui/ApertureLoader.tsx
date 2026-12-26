import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { useTheme } from '../../context/ThemeContext';
import { MOODBOARD_GROUPS } from '../../data/designMoodboards';
import { assetUrl } from '../../utils/assetPath';
import { markLoaderRevealed, waitForModelReady } from '../../utils/loaderGate';
import { preloadImages, waitForVisibleDomImages } from '../../utils/preloadImages';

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
      void preloadImages(batch, undefined, 8000).then(() => {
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

  // Warm below-the-fold frames only after the 3D wireframe-to-solid camera intro settles
  window.setTimeout(scheduleNext, 2200);
}

function isPortfolioInnerRoute(pathname: string): boolean {
  return (
    pathname === '/design' ||
    pathname.startsWith('/design/') ||
    pathname.startsWith('/photography')
  );
}

function getRouteLoaderLabel(pathname: string): string {
  if (pathname === '/design') return 'Loading Design Archive';
  if (pathname.startsWith('/design/')) return 'Loading Case Study';
  if (pathname.startsWith('/photography/southframe')) return 'Loading Southframes';
  if (pathname.startsWith('/photography/minindu')) return 'Loading Photography';
  return 'Loading';
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

/**
 * Reusable spinning aperture overlay WITHOUT percentage numbers.
 * Used for React Suspense fallbacks and smooth in-site navigation transitions.
 */
export function ApertureOverlay({
  exiting = false,
  label = 'Loading',
  progressBarRef,
}: {
  exiting?: boolean;
  label?: string;
  progressBarRef?: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      data-lenis-prevent
      data-loader-ui
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-primary)] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div
        data-loader-ui
        className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          exiting ? 'scale-105' : 'scale-100'
        }`}
      >
        <ApertureSvg />
      </div>
      <span className="mt-4 font-archivo text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--text-secondary)]">
        {label}
      </span>
      {progressBarRef && (
        <div className="mt-2.5 h-[1.5px] w-32 overflow-hidden bg-[var(--border-subtle)]">
          <div
            ref={progressBarRef}
            data-loader-ui
            className="h-full bg-[#D12424] transition-[width] duration-200 ease-out"
            style={{ width: '14%' }}
          />
        </div>
      )}
    </div>
  );
}

function ApertureSvg() {
  return (
    <svg
      width="88"
      height="88"
      viewBox="-72 -72 144 144"
      aria-hidden="true"
      className="overflow-visible"
    >
      {/* Ring 1 (r=64): Outermost strictly concentric rotating arcs (counter-clockwise) */}
      <g
        data-loader-ring
        className="animate-[spin_6s_linear_infinite_reverse]"
        style={{ transformOrigin: '0px 0px' }}
      >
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
      <g
        data-loader-ring
        className="animate-[spin_4s_linear_infinite]"
        style={{ transformOrigin: '0px 0px' }}
      >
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
      <g
        data-loader-ring
        className="animate-[spin_3.2s_linear_infinite_reverse]"
        style={{ transformOrigin: '0px 0px' }}
      >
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
      <g
        data-loader-ring
        className="animate-[spin_7s_linear_infinite]"
        style={{ transformOrigin: '0px 0px' }}
      >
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
  );
}

/**
 * Synchronously covers the viewport with the aperture loader whenever the user
 * enters or switches between Design (/design, /design/:slug) or Photography
 * (/photography/*) screens, holding until data, division branding, and visible
 * screen images have fully downloaded and decoded before revealing the page.
 */
export function RouteTransitionLoader() {
  const { pathname } = useLocation();
  const { theme } = useTheme();
  const {
    isLoading,
    site,
    albums,
    southframePhotos,
    mininduPhotos,
    designMoodboards,
    designProjects,
  } = usePortfolio();

  const isInnerSection = isPortfolioInnerRoute(pathname);

  const [routeGate, setRouteGate] = useState<{
    trackedPath: string;
    visible: boolean;
    exiting: boolean;
    runId: number;
  }>(() => ({
    trackedPath: pathname,
    visible: isInnerSection,
    exiting: false,
    runId: isInnerSection ? 1 : 0,
  }));

  // Synchronously activate on the exact render where pathname changes (0-frame gap)
  if (routeGate.trackedPath !== pathname) {
    setRouteGate((prev) => ({
      trackedPath: pathname,
      visible: isInnerSection,
      exiting: false,
      runId: isInnerSection ? prev.runId + 1 : prev.runId,
    }));
  }

  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const visualPctRef = useRef<number>(14);

  const setBarPercent = (pct: number, allowReset = false) => {
    const next = allowReset
      ? Math.max(0, Math.min(100, Math.round(pct)))
      : Math.max(visualPctRef.current, Math.min(100, Math.round(pct)));
    visualPctRef.current = next;
    if (progressBarRef.current) {
      progressBarRef.current.style.width = `${next}%`;
    }
  };

  const targetUrls = useMemo(() => {
    if (!isInnerSection || isLoading) return [] as string[];

    if (pathname === '/design') {
      const allGroups = [
        ...MOODBOARD_GROUPS,
        ...(site.designSettings?.customCategories ?? []),
      ];
      const orderedUrls: string[] = [];
      for (const group of allGroups) {
        for (const item of designMoodboards) {
          if (item.category === group.id) {
            const url = item.thumbSrc || item.src;
            if (url) orderedUrls.push(url);
          }
        }
      }
      for (const item of designMoodboards) {
        const url = item.thumbSrc || item.src;
        if (url) orderedUrls.push(url);
      }
      return Array.from(new Set(orderedUrls)).slice(0, 24);
    }

    if (pathname.startsWith('/design/')) {
      const slug = pathname.slice('/design/'.length);
      const proj = designProjects.find((p) => p.slug === slug) ?? designProjects[0];
      if (!proj) return [];
      const urls = [
        proj.coverImage,
        ...proj.plates.slice(0, 4).map((plate) => plate.src),
      ];
      return Array.from(new Set(urls.filter(Boolean)));
    }

    if (pathname.startsWith('/photography/southframe')) {
      const activeLogo = assetUrl(
        theme === 'dark'
          ? 'images/southframe/southframes-logo-white.avif'
          : 'images/southframe/southframes-logo.avif'
      );
      const sfAlbumCovers = albums
        .filter((a) => a.division === 'southframe')
        .map((album) => {
          const albumPhotos = southframePhotos.filter((p) => p.albumId === album.id);
          const cover =
            albumPhotos.find((p) => p.id === album.coverPhotoId) ?? albumPhotos[0];
          return cover ? cover.thumbSrc || cover.src : '';
        });
      const gridUrls = southframePhotos.slice(0, 16).map((p) => p.thumbSrc || p.src);
      return Array.from(new Set([activeLogo, ...gridUrls, ...sfAlbumCovers].filter(Boolean)));
    }

    if (pathname.startsWith('/photography/minindu')) {
      const activeLogo = assetUrl(
        theme === 'dark'
          ? 'images/minindu/minindu-logo-white.avif'
          : 'images/minindu/minindu-logo.avif'
      );
      const mvAlbumCovers = albums
        .filter((a) => a.division === 'minindu')
        .map((album) => {
          const albumPhotos = mininduPhotos.filter((p) => p.albumId === album.id);
          const cover =
            albumPhotos.find((p) => p.id === album.coverPhotoId) ?? albumPhotos[0];
          return cover ? cover.thumbSrc || cover.src : '';
        });
      const gridUrls = mininduPhotos.slice(0, 16).map((p) => p.thumbSrc || p.src);
      return Array.from(new Set([activeLogo, ...gridUrls, ...mvAlbumCovers].filter(Boolean)));
    }

    return [];
  }, [
    isInnerSection,
    isLoading,
    pathname,
    theme,
    site.designSettings?.customCategories,
    albums,
    designMoodboards,
    designProjects,
    southframePhotos,
    mininduPhotos,
  ]);

  const targetUrlsRef = useRef<string[]>([]);
  targetUrlsRef.current = targetUrls;

  // Reset progress bar and pin scroll position at top whenever a new route load starts
  useEffect(() => {
    if (!routeGate.visible) return;
    setBarPercent(14, true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [routeGate.runId, routeGate.visible]);

  // Prevent accidental background scrolling behind the opaque loader overlay
  useEffect(() => {
    if (!routeGate.visible || routeGate.exiting) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [routeGate.visible, routeGate.exiting]);

  // Smooth baseline progress creep so the indicator always feels alive during network waits
  useEffect(() => {
    if (!routeGate.visible || routeGate.exiting) return;
    const cap = isLoading ? 34 : 82;
    const timer = window.setInterval(() => {
      const cur = visualPctRef.current;
      if (cur >= cap) return;
      setBarPercent(cur + Math.max(1, (cap - cur) * 0.12));
    }, 90);
    return () => window.clearInterval(timer);
  }, [routeGate.visible, routeGate.exiting, routeGate.runId, isLoading]);

  // Wait for Supabase hydration + preloaded/decoded assets + live DOM <img> readiness
  useEffect(() => {
    if (!routeGate.visible || isLoading) return;

    let cancelled = false;
    let fadeTimer = 0;
    let exitStartTimer = 0;
    let finishExitTimer = 0;
    const activeRunId = routeGate.runId;
    const startedAt = performance.now();

    const run = async () => {
      await preloadImages(
        targetUrlsRef.current,
        (loaded, total) => {
          if (cancelled || total <= 0) return;
          setBarPercent(24 + (loaded / total) * 64);
        },
        15000
      );
      if (cancelled) return;

      // Allow the mounted screen underneath to commit layout, then verify all visible DOM images
      await nextFrame();
      await nextFrame();
      if (cancelled) return;

      setBarPercent(92);
      await waitForVisibleDomImages(document.querySelector('main'), 10000);
      if (cancelled) return;

      const elapsed = performance.now() - startedAt;
      const minHoldMs = Math.max(0, 420 - elapsed);

      fadeTimer = window.setTimeout(() => {
        if (cancelled) return;
        setBarPercent(100);
        markLoaderRevealed();

        exitStartTimer = window.setTimeout(() => {
          if (cancelled) return;
          setRouteGate((prev) =>
            prev.runId === activeRunId ? { ...prev, exiting: true } : prev
          );
          finishExitTimer = window.setTimeout(() => {
            if (cancelled) return;
            setRouteGate((prev) =>
              prev.runId === activeRunId
                ? { ...prev, visible: false, exiting: false }
                : prev
            );
          }, 300);
        }, 80);
      }, minHoldMs);
    };

    void run();

    return () => {
      cancelled = true;
      window.clearTimeout(fadeTimer);
      window.clearTimeout(exitStartTimer);
      window.clearTimeout(finishExitTimer);
    };
  }, [routeGate.visible, routeGate.runId, isLoading]);

  const effectiveVisible =
    routeGate.trackedPath !== pathname ? isInnerSection : routeGate.visible;

  if (!effectiveVisible) return null;

  return (
    <ApertureOverlay
      exiting={routeGate.trackedPath === pathname ? routeGate.exiting : false}
      label={getRouteLoaderLabel(pathname)}
      progressBarRef={progressBarRef}
    />
  );
}

/**
 * Unified initial app boot loader across Chromium, Safari/WebKit, and Firefox:
 * - Inner routes (/design*, /photography*): Handled directly by RouteTransitionLoader.
 * - Home (/): Holds the opaque aperture screen until Supabase data, all 32 hero mosaic
 *   grid tiles, the liquid-glass lens grid, author portrait, live hero DOM <img> elements,
 *   and the 3D camera GLB model are downloaded and GPU-decoded before revealing the site.
 */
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
      return isPortfolioInnerRoute(window.location.pathname);
    } catch {
      return false;
    }
  });

  const hasRevealedRef = useRef(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const visualPctRef = useRef(14);

  const setBarPercent = (pct: number) => {
    const clamped = Math.max(visualPctRef.current, Math.min(100, Math.round(pct)));
    visualPctRef.current = clamped;
    if (progressBarRef.current) {
      progressBarRef.current.style.width = `${clamped}%`;
    }
  };

  const { heroUrls, deferredUrls } = useMemo(() => {
    if (isLoading) return { heroUrls: [] as string[], deferredUrls: [] as string[] };

    const hero: string[] = [];
    const deferred: string[] = [];

    if (site.authorImage) hero.push(site.authorImage);
    else if (mininduPhotos[3]?.src) hero.push(mininduPhotos[3].src);

    // Match UnifiedCameraHome's exact 32-tile hero mosaic pool so every single tile
    // in both the background mosaic and the liquid-glass lens dome is ready before reveal.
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

    // Include custom division portal covers so Act 02 cards are immediately warm on first scroll
    const designLead =
      site.divisionCovers?.design ||
      designMoodboards[0]?.thumbSrc ||
      designMoodboards[0]?.src ||
      designProjects[0]?.coverImage ||
      '';
    const sfLead =
      site.divisionCovers?.southframe ||
      southframePhotos[0]?.thumbSrc ||
      southframePhotos[0]?.src ||
      '';
    const mvLead =
      site.divisionCovers?.minindu ||
      mininduPhotos[0]?.thumbSrc ||
      mininduPhotos[0]?.src ||
      '';
    if (designLead) hero.push(designLead);
    if (sfLead) hero.push(sfLead);
    if (mvLead) hero.push(mvLead);

    designProjects.forEach((proj) => {
      if (proj.coverImage) deferred.push(proj.coverImage);
    });

    const contactBg = southframePhotos[2]?.src || southframePhotos[0]?.src;
    if (contactBg) deferred.push(contactBg);

    const heroSet = new Set(hero.filter(Boolean));
    const uniqueDeferred = Array.from(new Set(deferred.filter(Boolean))).filter(
      (u) => !heroSet.has(u)
    );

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

  const heroUrlsRef = useRef<string[]>([]);
  heroUrlsRef.current = heroUrls;
  const deferredUrlsRef = useRef<string[]>([]);
  deferredUrlsRef.current = deferredUrls;

  // Prevent background scrolling while the initial opaque loader is active
  useEffect(() => {
    if (done || exiting) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [done, exiting]);

  // Smooth baseline progress creep during Supabase & network handshake
  useEffect(() => {
    if (done || exiting) return;
    if (isPortfolioInnerRoute(pathname)) {
      setDone(true);
      return;
    }
    const cap = isLoading ? 32 : 80;
    const timer = window.setInterval(() => {
      const cur = visualPctRef.current;
      if (cur >= cap) return;
      setBarPercent(cur + Math.max(1, (cap - cur) * 0.12));
    }, 85);
    return () => window.clearInterval(timer);
  }, [done, exiting, pathname, isLoading]);

  // Gate reveal on Supabase hydration + hero mosaic preload + 3D GLB + live hero DOM <img> decode
  useEffect(() => {
    if (done || isLoading || hasRevealedRef.current) return;

    let cancelled = false;
    let exitStartTimer = 0;
    let doneTimer = 0;

    const run = async () => {
      const heroTask = preloadImages(
        heroUrlsRef.current,
        (loaded, total) => {
          if (cancelled || hasRevealedRef.current || total <= 0) return;
          setBarPercent(28 + (loaded / total) * 60);
        },
        18000
      );

      const readyTasks: Promise<void>[] = [heroTask];
      if (isHomeRoute) {
        readyTasks.push(waitForModelReady(8000));
      }

      await Promise.all(readyTasks);
      if (cancelled || hasRevealedRef.current) return;

      // Let React commit the hydrated hero mosaic & magnifying lens DOM, then verify all visible <img>s
      await nextFrame();
      await nextFrame();
      if (cancelled || hasRevealedRef.current) return;

      setBarPercent(93);
      await waitForVisibleDomImages(document.querySelector('main'), 10000);
      if (cancelled || hasRevealedRef.current) return;

      setBarPercent(100);
      exitStartTimer = window.setTimeout(() => {
        if (cancelled || hasRevealedRef.current) return;
        hasRevealedRef.current = true;
        markLoaderRevealed();
        setExiting(true);
        preloadInBackground(deferredUrlsRef.current);

        doneTimer = window.setTimeout(() => {
          setDone(true);
        }, 320);
      }, 90);
    };

    void run();

    return () => {
      cancelled = true;
      window.clearTimeout(exitStartTimer);
      window.clearTimeout(doneTimer);
    };
  }, [done, isLoading, isHomeRoute]);

  if (done) return null;

  return (
    <ApertureOverlay
      exiting={exiting}
      label="Loading"
      progressBarRef={progressBarRef}
    />
  );
}
