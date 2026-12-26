import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { useTheme } from '../../context/ThemeContext';
import { MOODBOARD_GROUPS } from '../../data/designMoodboards';
import { assetUrl } from '../../utils/assetPath';
import { markLoaderRevealed, waitForModelReady } from '../../utils/loaderGate';
import { preloadImages, waitForVisibleDomImages } from '../../utils/preloadImages';

const DIAL_OUTER_TICK_COUNT = 37; // -90deg to +90deg in 5deg increments
const DIAL_OUTER_TICKS = Array.from({ length: DIAL_OUTER_TICK_COUNT }, (_, i) => -90 + i * 5);
const DIAL_MODE_RING_RADIUS = 62;
const LOADER_RING_RADIUS = 96;
const LOADER_RING_CIRCUMFERENCE = 2 * Math.PI * LOADER_RING_RADIUS;
const INITIAL_PROGRESS_PCT = 14;

type DialModeId =
  | 'macro'
  | 'landscape'
  | 'auto'
  | 'P'
  | 'S'
  | 'A'
  | 'M'
  | 'C1'
  | 'C2'
  | 'C3';

const DIAL_MODES: readonly { id: DialModeId; baseAngle: number }[] = [
  { id: 'macro', baseAngle: -108 },
  { id: 'landscape', baseAngle: -72 },
  { id: 'auto', baseAngle: -36 },
  { id: 'P', baseAngle: 0 },
  { id: 'S', baseAngle: 36 },
  { id: 'A', baseAngle: 72 },
  { id: 'M', baseAngle: 108 },
  { id: 'C1', baseAngle: 144 },
  { id: 'C2', baseAngle: 180 },
  { id: 'C3', baseAngle: 216 },
];

function normalizeAngleDeg(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a === -180) a = 180;
  return a;
}

function useSmoothProgressRing(active: boolean) {
  const progressBarRef = useRef<SVGCircleElement | null>(null);
  const targetPctRef = useRef<number>(INITIAL_PROGRESS_PCT);
  const displayPctRef = useRef<number>(INITIAL_PROGRESS_PCT);

  const applyOffset = (pct: number) => {
    if (progressBarRef.current) {
      progressBarRef.current.style.strokeDashoffset = `${
        LOADER_RING_CIRCUMFERENCE * (1 - pct / 100)
      }`;
    }
  };

  const setTargetPercent = (pct: number, allowReset = false) => {
    const clamped = Math.max(0, Math.min(100, pct));
    targetPctRef.current = allowReset
      ? clamped
      : Math.max(targetPctRef.current, clamped);
    if (allowReset) {
      displayPctRef.current = clamped;
      applyOffset(clamped);
    }
  };

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const target = targetPctRef.current;
      const current = displayPctRef.current;
      const diff = target - current;

      if (Math.abs(diff) > 0.05) {
        const speed = target >= 99.5 ? 14 : 9;
        const next = current + diff * (1 - Math.exp(-speed * dt));
        displayPctRef.current = next;
        applyOffset(next);
      } else if (current !== target) {
        displayPctRef.current = target;
        applyOffset(target);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  return { progressBarRef, targetPctRef, setTargetPercent };
}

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
  progressBarRef?: RefObject<SVGCircleElement | null>;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      data-lenis-prevent
      data-loader-ui
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-primary)] transition-opacity duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div
        data-loader-ui
        className={`transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          exiting ? 'scale-[1.03]' : 'scale-100'
        }`}
      >
        <ApertureSvg progressBarRef={progressBarRef} />
      </div>
      <span className="mt-2 font-archivo text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--text-secondary)]">
        {label}
      </span>
    </div>
  );
}

function renderDialModeSymbol(id: DialModeId) {
  switch (id) {
    case 'macro':
      return (
        <g data-dial-fill>
          {/* Tulip / macro flower silhouette */}
          <path d="M-4.6 -5.4 C-4.6 -1.4 -2.8 0.9 0 1.4 C2.8 0.9 4.6 -1.4 4.6 -5.4 C3.4 -4.3 2.3 -3.7 1.4 -3.6 L0 -6.4 L-1.4 -3.6 C-2.3 -3.7 -3.4 -4.3 -4.6 -5.4 Z" />
          <rect x="-0.8" y="1.2" width="1.6" height="5.4" rx="0.8" />
          <path d="M-0.4 4.6 C-2.8 4.4 -4.6 3.1 -5.2 1.2 C-3.2 1.6 -1.6 2.6 -0.4 4.6 Z" />
          <path d="M0.4 4.6 C2.8 4.4 4.6 3.1 5.2 1.2 C3.2 1.6 1.6 2.6 0.4 4.6 Z" />
        </g>
      );
    case 'landscape':
      return (
        <g data-dial-fill>
          {/* Mountain peaks + sun */}
          <circle cx="3.8" cy="-4.1" r="1.65" />
          <path d="M-6.4 4.8 L-1.4 -4.2 L2.4 2.4 L4.1 -0.3 L7.0 4.8 Z" />
        </g>
      );
    case 'auto':
      return (
        <g>
          <rect
            data-dial-stroke
            x="-13"
            y="-6.8"
            width="26"
            height="13.6"
            rx="6.8"
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="1.6"
          />
          <text
            data-dial-fill
            x="0"
            y="0.3"
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="var(--font-mono)"
            fontSize="7"
            fontWeight="700"
            letterSpacing="0.06em"
          >
            AUTO
          </text>
        </g>
      );
    case 'P':
    case 'S':
    case 'A':
    case 'M':
      return (
        <g>
          <circle data-dial-fill cx="0" cy="0" r="8.6" />
          <text
            x="0"
            y="0.3"
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--bg-primary)"
            fontFamily="var(--font-space)"
            fontSize="9.4"
            fontWeight="700"
          >
            {id}
          </text>
        </g>
      );
    case 'C1':
    case 'C2':
    case 'C3':
      return (
        <text
          data-dial-fill
          x="0"
          y="0.3"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="var(--font-mono)"
          fontSize="8.8"
          fontWeight="600"
          letterSpacing="0.04em"
        >
          {id}
        </text>
      );
  }
}

function ApertureSvg({
  progressBarRef,
}: {
  progressBarRef?: RefObject<SVGCircleElement | null>;
}) {
  const modeRefs = useRef<(SVGGElement | null)[]>([]);
  const needleRef = useRef<SVGLineElement | null>(null);
  const needleDotRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const modeCount = DIAL_MODES.length;
    const stepDeg = 360 / modeCount; // 36deg per mode
    // Angular velocity: ~1 full revolution every 11s for a calm, deliberate mechanical feel
    const degPerSec = 360 / 11;
    const startTime = performance.now();
    let rafId = 0;

    const updateDial = (now: number) => {
      const elapsedSec = prefersReducedMotion ? 0 : (now - startTime) / 1000;
      const baseTheta = elapsedSec * degPerSec;
      // Modulated rotation: gently lingers as each mode passes 0deg, glides between detents
      // Derivative: 1 - 0.36 * cos(...) > 0 always -> strictly forward, C-infinity seamless loop
      const phaseRad = ((baseTheta % stepDeg) / stepDeg) * Math.PI * 2;
      const modulatedOffset =
        baseTheta - (stepDeg / (2 * Math.PI)) * 0.36 * Math.sin(phaseRad);

      let maxFocus = 0;

      for (let i = 0; i < modeCount; i++) {
        const el = modeRefs.current[i];
        if (!el) continue;

        const worldAngle = normalizeAngleDeg(DIAL_MODES[i].baseAngle - modulatedOffset);
        const absAngle = Math.abs(worldAngle);
        const rad = (worldAngle * Math.PI) / 180;

        // Smooth arc visibility: full presence in upper semicircle, graceful fade at bottom
        const arcOpacity = Math.max(0.1, 0.56 + 0.44 * Math.cos(rad));
        // Active focus window around 12 o'clock (-16deg to +16deg)
        const focus =
          absAngle < 16 ? Math.pow(Math.cos((absAngle / 16) * (Math.PI / 2)), 1.6) : 0;
        if (focus > maxFocus) maxFocus = focus;

        const scale = 1 + focus * 0.1;
        const opacity = Math.min(1, arcOpacity + focus * 0.45);
        // AUTO pill is oriented radially along the dial; others stay upright-radial
        const radialTilt =
          DIAL_MODES[i].id === 'auto' ? worldAngle + 90 : worldAngle;

        el.setAttribute(
          'transform',
          `rotate(${worldAngle.toFixed(3)}) translate(0 ${-DIAL_MODE_RING_RADIUS}) rotate(${(
            radialTilt - worldAngle
          ).toFixed(3)}) scale(${scale.toFixed(4)})`
        );
        el.style.opacity = opacity.toFixed(3);

        const isActive = focus > 0.55;
        const activeColor = isActive ? 'var(--accent-primary)' : 'var(--text-primary)';
        const fills = el.querySelectorAll<SVGElement>('[data-dial-fill]');
        fills.forEach((node) => {
          node.setAttribute('fill', activeColor);
        });
        const strokes = el.querySelectorAll<SVGElement>('[data-dial-stroke]');
        strokes.forEach((node) => {
          node.setAttribute('stroke', activeColor);
        });
      }

      if (needleRef.current) {
        needleRef.current.style.opacity = (0.72 + maxFocus * 0.28).toFixed(3);
      }
      if (needleDotRef.current) {
        needleDotRef.current.setAttribute(
          'r',
          (1.6 + maxFocus * 0.9).toFixed(2)
        );
        needleDotRef.current.style.opacity = (0.55 + maxFocus * 0.45).toFixed(3);
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(updateDial);
      }
    };

    rafId = window.requestAnimationFrame(updateDial);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <svg
      width="116"
      height="116"
      viewBox="-108 -108 216 216"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      className="overflow-visible select-none"
    >
      {progressBarRef && (
        <>
          {/* Outer curved progress track */}
          <circle
            cx="0"
            cy="0"
            r={LOADER_RING_RADIUS}
            fill="none"
            stroke="var(--text-primary)"
            strokeOpacity="0.12"
            strokeWidth="2.4"
          />
          {/* Curved progress bar around the camera mode dial */}
          <circle
            ref={progressBarRef}
            data-loader-ui
            cx="0"
            cy="0"
            r={LOADER_RING_RADIUS}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeDasharray={LOADER_RING_CIRCUMFERENCE}
            strokeDashoffset={
              LOADER_RING_CIRCUMFERENCE * (1 - INITIAL_PROGRESS_PCT / 100)
            }
            transform="rotate(-90)"
            style={{ filter: 'drop-shadow(0 0 6px var(--accent-glow))' }}
          />
        </>
      )}

      {/* Fixed upper semicircular tick-mark scale (-90deg to +90deg) */}
      <g>
        {DIAL_OUTER_TICKS.map((deg) => {
          const isCenter = deg === 0;
          const isMajor = deg % 15 === 0;
          const innerR = isCenter ? 74 : isMajor ? 77.5 : 79.5;
          const outerR = 85;
          return (
            <line
              key={deg}
              ref={isCenter ? needleRef : undefined}
              x1="0"
              y1={-innerR}
              x2="0"
              y2={-outerR}
              stroke={isCenter ? 'var(--accent-primary)' : 'var(--text-primary)'}
              strokeOpacity={isCenter ? 1 : isMajor ? 0.52 : 0.28}
              strokeWidth={isCenter ? '2.2' : isMajor ? '1.45' : '1.1'}
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          );
        })}
      </g>

      {/* Subtle hairline orbit guide */}
      <circle
        cx="0"
        cy="0"
        r={DIAL_MODE_RING_RADIUS}
        fill="none"
        stroke="var(--text-primary)"
        strokeOpacity="0.06"
        strokeWidth="0.75"
        strokeDasharray="2 4"
      />

      {/* Rotating camera mode dial ring */}
      <g data-loader-ring>
        {DIAL_MODES.map((mode, idx) => (
          <g
            key={mode.id}
            ref={(el) => {
              modeRefs.current[idx] = el;
            }}
          >
            {renderDialModeSymbol(mode.id)}
          </g>
        ))}
      </g>

      {/* Minimal optical center crosshair & active pulse dot */}
      <circle
        cx="0"
        cy="0"
        r="10"
        fill="none"
        stroke="var(--text-primary)"
        strokeOpacity="0.14"
        strokeWidth="0.75"
      />
      <line
        x1="-4"
        y1="0"
        x2="4"
        y2="0"
        stroke="var(--text-primary)"
        strokeOpacity="0.24"
        strokeWidth="0.75"
      />
      <line
        x1="0"
        y1="-4"
        x2="0"
        y2="4"
        stroke="var(--text-primary)"
        strokeOpacity="0.24"
        strokeWidth="0.75"
      />
      <circle
        ref={needleDotRef}
        cx="0"
        cy="0"
        r="1.8"
        fill="var(--accent-primary)"
      />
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

  const {
    progressBarRef,
    targetPctRef: visualPctRef,
    setTargetPercent: setBarPercent,
  } = useSmoothProgressRing(routeGate.visible);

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
          }, 420);
        }, 260);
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
  const {
    progressBarRef,
    targetPctRef: visualPctRef,
    setTargetPercent: setBarPercent,
  } = useSmoothProgressRing(!done);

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
        }, 420);
      }, 260);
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
