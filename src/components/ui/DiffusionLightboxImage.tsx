import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type DiffusionPhase = 'loading' | 'revealing' | 'settled';

interface DiffusionLightboxImageProps {
  /** Stable identifier for the current frame/item (resets diffusion state immediately on change). */
  itemKey: string;
  /** Full-resolution image URL to display. */
  src: string;
  /** Optional low-res thumbnail URL to size the stage before full-res arrives. */
  thumbSrc?: string;
  alt: string;
  /** Known item aspect ratio used to shape the stage before an uncached image loads. */
  aspect?: 'portrait' | 'landscape' | 'square' | 'wide';
  /** Navigation direction (-1 = previous, 0 = initial open, 1 = next) for subtle directional glide. */
  direction?: -1 | 0 | 1;
  /** Micro-label displayed inside the floating status pill while waiting on network load. */
  loadingLabel?: string;
  /** Optional accent hex color (kept for API compatibility). */
  accentColor?: string;
  /** Whether the viewer is currently in 1.5x zoom inspection mode. */
  zoomed?: boolean;
  /** Click handler on the stage (e.g. toggle zoom in Photography lightbox). */
  onStageClick?: () => void;
  /** Class applied to the Stage wrapper. */
  stageClassName?: string;
  /** Class applied to the rendered full-resolution <img>. */
  imgClassName: string;
  /** Callback fired once the current image has finished loading & decoding (useful to preload neighbors). */
  onReady?: () => void;
}

interface WaveComponent {
  kx: number;
  ky: number;
  speed: number;
  amp: number;
  phase: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createMulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function DotWaveCanvas({
  seedKey,
  colorSrc,
  accentColor,
}: {
  seedKey: string;
  colorSrc?: string;
  accentColor?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const waves = useMemo<WaveComponent[]>(() => {
    const rand = createMulberry32(hashSeed(seedKey));
    const baseAngles = [0.28, 1.05, 1.92, -0.62, 2.68, -1.48, 0.78];
    const baseFreqs = [0.048, 0.068, 0.092, 0.038, 0.118, 0.056, 0.142];
    const baseAmps = [1.15, 0.85, 0.52, 0.95, 0.3, 0.65, 0.2];
    const baseSpeeds = [0.22, -0.18, 0.27, 0.14, -0.24, 0.19, -0.29];

    return baseAngles.map((angle, idx) => {
      const jitteredAngle = angle + (rand() - 0.5) * 0.55;
      const freq = baseFreqs[idx] * (0.88 + rand() * 0.24);
      return {
        kx: Math.cos(jitteredAngle) * freq,
        ky: Math.sin(jitteredAngle) * freq,
        speed: baseSpeeds[idx] * (0.85 + rand() * 0.3),
        amp: baseAmps[idx] * (0.88 + rand() * 0.24),
        phase: rand() * Math.PI * 2,
      };
    });
  }, [seedKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let disposed = false;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      const nextW = Math.max(1, Math.round(width * dpr));
      const nextH = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    updateSize();

    // Load thumbnail/image into a small softened offscreen canvas for smooth per-dot color tinting
    let colorSource: CanvasImageSource | null = null;
    let colorImg: HTMLImageElement | null = null;
    if (colorSrc) {
      colorImg = new Image();
      colorImg.decoding = 'async';
      colorImg.onload = () => {
        if (disposed || !colorImg || colorImg.naturalWidth <= 0) return;
        const off = document.createElement('canvas');
        off.width = 64;
        off.height = 64;
        const octx = off.getContext('2d');
        if (octx) {
          if ('filter' in octx) {
            octx.filter = 'saturate(1.45) brightness(1.22) blur(2px)';
          }
          octx.drawImage(colorImg, 0, 0, 64, 64);
          colorSource = off;
        } else {
          colorSource = colorImg;
        }
        if (prefersReducedMotion) {
          drawFrame(0);
        }
      };
      colorImg.src = colorSrc;
      if (colorImg.complete && colorImg.naturalWidth > 0) {
        colorImg.onload(new Event('load'));
      }
    }

    const validAccent =
      accentColor && /^#[0-9a-f]{6}$/i.test(accentColor) ? accentColor : null;

    // Pre-build 24 monochrome metallic shade buckets for zero-allocation batched rendering
    const BUCKET_COUNT = 24;
    const bucketStyles: string[] = [];
    const bucketX: number[][] = [];
    const bucketY: number[][] = [];
    const bucketR: number[][] = [];

    for (let b = 0; b < BUCKET_COUNT; b += 1) {
      const t = b / (BUCKET_COUNT - 1);
      const lum = Math.round(68 + t * 187);
      const alpha = Math.min(0.96, 0.08 + t * 0.88);
      bucketStyles.push(
        `rgba(${lum}, ${Math.min(255, lum + 3)}, ${Math.min(255, lum + 8)}, ${alpha.toFixed(3)})`
      );
      bucketX.push([]);
      bucketY.push([]);
      bucketR.push([]);
    }

    // Light direction (upper-right/front key light for smooth specular crests)
    const lx = 0.4;
    const ly = -0.58;
    const lz = 0.708;
    const hx = lx;
    const hy = ly;
    const hz = lz + 1;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const hnx = hx / hLen;
    const hny = hy / hLen;
    const hnz = hz / hLen;

    const drawFrame = (timeSec: number) => {
      if (width <= 0 || height <= 0) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#06070a';
      ctx.fillRect(0, 0, width, height);

      for (let b = 0; b < BUCKET_COUNT; b += 1) {
        bucketX[b].length = 0;
        bucketY[b].length = 0;
        bucketR[b].length = 0;
      }

      // High-density 3D dot-matrix field
      const cols = Math.max(88, Math.min(138, Math.round(width / 5.2)));
      const rows = Math.max(76, Math.min(120, Math.round(height / 4.8)));
      const spacingX = (width * 1.78) / cols;
      const spacingY = (height * 1.98) / rows;

      const tiltCos = 0.78;
      const tiltSin = 0.626;
      const fov = Math.max(width, height) * 1.95;
      const camDist = fov * 1.1;
      const centerX = width * 0.5;
      const centerY = height * 0.52;
      const waveHeightScale = Math.min(width, height) * 0.052;

      const halfCols = (cols - 1) * 0.5;
      const halfRows = (rows - 1) * 0.5;

      for (let r = 0; r < rows; r += 1) {
        const gy = r - halfRows;
        const worldYBase = gy * spacingY;

        for (let c = 0; c < cols; c += 1) {
          const gx = c - halfCols;
          const worldX = gx * spacingX;

          // Subtle domain warp so the multi-wave surface flows organically without repeating
          const warpX =
            gx + Math.sin(gy * 0.045 + timeSec * 0.16) * 5.5;
          const warpY =
            gy + Math.cos(gx * 0.042 - timeSec * 0.14) * 5.5;

          let h = 0;
          let dhdx = 0;
          let dhdy = 0;

          for (let w = 0; w < waves.length; w += 1) {
            const wave = waves[w];
            const theta =
              wave.kx * warpX + wave.ky * warpY - timeSec * wave.speed + wave.phase;
            const s = Math.sin(theta);
            const cs = Math.cos(theta);
            h += wave.amp * s;
            dhdx += wave.amp * wave.kx * cs;
            dhdy += wave.amp * wave.ky * cs;
          }

          const worldZ = h * waveHeightScale;

          const rotY = worldYBase * tiltCos - worldZ * tiltSin;
          const rotZ = worldYBase * tiltSin + worldZ * tiltCos;

          const depth = camDist + rotZ;
          if (depth <= 40) continue;

          const scale = fov / depth;
          const sx = centerX + worldX * scale;
          const sy = centerY + rotY * scale;

          if (sx < -4 || sx > width + 4 || sy < -4 || sy > height + 4) continue;

          const nx = -dhdx * 3.1;
          const ny = -dhdy * 3.1;
          const nz = 1;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const nnx = nx / nLen;
          const nny = ny / nLen;
          const nnz = nz / nLen;

          const diffuse = Math.max(0, nnx * lx + nny * ly + nnz * lz);
          const ndoth = Math.max(0, nnx * hnx + nny * hny + nnz * hnz);
          const specular = Math.pow(ndoth, 9);
          const crest = Math.max(0, Math.min(1, (h + 2.6) / 5.2));

          const vx = (sx - centerX) / (width * 0.56);
          const vy = (sy - centerY) / (height * 0.56);
          const vignette = Math.max(0, 1 - (vx * vx + vy * vy) * 0.58);
          const depthFade = Math.max(0.35, Math.min(1.12, scale * 0.96));

          const intensity = Math.min(
            1,
            (0.05 + diffuse * 0.4 + specular * 0.92 + crest * 0.14) * vignette * depthFade
          );

          if (intensity < 0.02) continue;

          const radius = Math.max(
            0.45,
            (0.52 + intensity * 0.72 + specular * 0.36) * Math.min(1.12, scale)
          );

          const bucket = Math.min(
            BUCKET_COUNT - 1,
            Math.max(0, Math.floor(intensity * (BUCKET_COUNT - 1)))
          );
          bucketX[bucket].push(sx);
          bucketY[bucket].push(sy);
          bucketR[bucket].push(radius);
        }
      }

      const twoPi = Math.PI * 2;
      for (let b = 0; b < BUCKET_COUNT; b += 1) {
        const xs = bucketX[b];
        const count = xs.length;
        if (count === 0) continue;

        const ys = bucketY[b];
        const rs = bucketR[b];
        ctx.fillStyle = bucketStyles[b];
        ctx.beginPath();
        for (let i = 0; i < count; i += 1) {
          const x = xs[i];
          const y = ys[i];
          const r = rs[i];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, twoPi);
        }
        ctx.fill();
      }

      // Tint the dots with the image's spatial colors (or accentColor fallback)
      if (colorSource) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(colorSource, 0, 0, width, height);

        // Preserve subtle luminous specular glints on the highest wave crests
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.24;
        for (let b = BUCKET_COUNT - 3; b < BUCKET_COUNT; b += 1) {
          const xs = bucketX[b];
          const count = xs.length;
          if (count === 0) continue;
          const ys = bucketY[b];
          const rs = bucketR[b];
          ctx.fillStyle = bucketStyles[b];
          ctx.beginPath();
          for (let i = 0; i < count; i += 1) {
            const x = xs[i];
            const y = ys[i];
            const r = rs[i] * 0.72;
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, twoPi);
          }
          ctx.fill();
        }
        ctx.restore();
      } else if (validAccent) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = validAccent;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            updateSize();
            if (prefersReducedMotion) {
              drawFrame(0);
            }
          })
        : null;

    if (resizeObserver) {
      resizeObserver.observe(canvas);
    }

    if (prefersReducedMotion) {
      drawFrame(0);
      return () => {
        disposed = true;
        resizeObserver?.disconnect();
      };
    }

    const startTime = performance.now();
    const renderLoop = (now: number) => {
      if (disposed) return;
      const elapsed = (now - startTime) * 0.001;
      drawFrame(elapsed);
      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      disposed = true;
      if (colorImg) {
        colorImg.onload = null;
      }
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, [waves, colorSrc, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-full w-full block"
    />
  );
}

function getFallbackBoxClass(
  aspect: 'portrait' | 'landscape' | 'square' | 'wide'
): string {
  if (aspect === 'portrait') {
    return 'aspect-[4/5] h-[min(64vh,560px)] w-auto max-w-[84vw]';
  }
  if (aspect === 'square') {
    return 'aspect-square h-[min(60vh,520px)] w-auto max-w-[84vw]';
  }
  if (aspect === 'wide') {
    return 'aspect-[16/10] w-[min(82vw,840px)] max-h-[64vh]';
  }
  return 'aspect-[4/3] w-[min(80vw,780px)] max-h-[64vh]';
}

/**
 * Image viewer stage:
 * 1. While waiting for full-res image download/decode, displays an aspect-matched
 *    3D undulating dot-wave field with smooth organic motion and specular crest highlights.
 * 2. When the image arrives (or on swipe between cached frames), smoothly pulls optical focus
 *    from a Gaussian blur (`blur(22px) scale(1.045)`) to razor-sharp native pixels,
 *    then unmounts the dot-wave layer once settled so zoom inspection stays 100% crisp.
 */
export function DiffusionLightboxImage({
  itemKey,
  src,
  thumbSrc,
  alt,
  aspect = 'landscape',
  direction = 0,
  loadingLabel = 'Loading frame',
  accentColor,
  zoomed = false,
  onStageClick,
  stageClassName = '',
  imgClassName,
  onReady,
}: DiffusionLightboxImageProps) {
  const [state, setState] = useState<{
    trackedKey: string;
    phase: DiffusionPhase;
    wasCached: boolean;
  }>(() => ({
    trackedKey: itemKey,
    phase: 'loading',
    wasCached: false,
  }));

  // Reset synchronously during render on click/swipe so the previous frame never flashes
  if (state.trackedKey !== itemKey) {
    setState({
      trackedKey: itemKey,
      phase: 'loading',
      wasCached: false,
    });
  }

  const activePhase: DiffusionPhase =
    state.trackedKey !== itemKey ? 'loading' : state.phase;
  const activeWasCached = state.trackedKey !== itemKey ? false : state.wasCached;

  const imgRef = useRef<HTMLImageElement | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const revealFnRef = useRef<((cachedFastPath: boolean) => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    let triggered = false;
    let raf1 = 0;
    let raf2 = 0;
    let settleTimer = 0;
    const targetKey = itemKey;

    const beginReveal = (cachedFastPath: boolean) => {
      if (cancelled || triggered) return;
      triggered = true;

      const el = imgRef.current;
      const decodeTask =
        el && el.naturalWidth > 0 && typeof el.decode === 'function'
          ? el.decode().catch(() => undefined)
          : Promise.resolve();

      void decodeTask.finally(() => {
        if (cancelled) return;
        // Double-rAF guarantees the browser paints the initial frame first
        // so even cached swipe transitions animate smoothly instead of cutting hard.
        raf1 = window.requestAnimationFrame(() => {
          if (cancelled) return;
          raf2 = window.requestAnimationFrame(() => {
            if (cancelled) return;
            setState((prev) =>
              prev.trackedKey === targetKey
                ? { trackedKey: targetKey, phase: 'revealing', wasCached: cachedFastPath }
                : prev
            );
            onReadyRef.current?.();

            const revealDurationMs = cachedFastPath ? 520 : 720;
            settleTimer = window.setTimeout(() => {
              if (cancelled) return;
              setState((prev) =>
                prev.trackedKey === targetKey
                  ? { ...prev, phase: 'settled' }
                  : prev
              );
            }, revealDurationMs);
          });
        });
      });
    };

    revealFnRef.current = beginReveal;

    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      beginReveal(true);
    }

    return () => {
      cancelled = true;
      revealFnRef.current = null;
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [itemKey, src]);

  const handleLoad = useCallback(() => {
    revealFnRef.current?.(false);
  }, []);

  const handleError = useCallback(() => {
    revealFnRef.current?.(true);
  }, []);

  const hasDistinctThumb = Boolean(thumbSrc && thumbSrc !== src);
  const isLoading = activePhase === 'loading';
  const isRevealing = activePhase === 'revealing';
  const showDotWave = activePhase !== 'settled';

  const slideOffsetPx = direction > 0 ? 16 : direction < 0 ? -16 : 0;
  const loadingTransform =
    slideOffsetPx !== 0
      ? `translate3d(${slideOffsetPx}px, 0, 0) scale(1.04)`
      : 'translate3d(0, 0, 0) scale(1.045)';

  return (
    <div
      onClick={onStageClick}
      className={`relative flex items-center justify-center overflow-hidden ${
        !hasDistinctThumb && isLoading ? getFallbackBoxClass(aspect) : ''
      } ${
        onStageClick
          ? zoomed
            ? 'cursor-zoom-out'
            : 'max-h-full max-w-full cursor-zoom-in'
          : 'max-h-full max-w-full'
      } ${stageClassName}`}
    >
      {/* Sizing silhouette from already-loaded thumbnail while full-res downloads */}
      {hasDistinctThumb && showDotWave && (
        <img
          key={`thumb-${itemKey}`}
          src={thumbSrc}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none select-none ${imgClassName} ${
            isLoading ? 'relative' : 'absolute inset-0 h-full w-full'
          } opacity-0`}
        />
      )}

      {/* 3D Undulating Dot-Wave Canvas Overlay */}
      {showDotWave && (
        <div
          role={isLoading ? 'status' : undefined}
          aria-live={isLoading ? 'polite' : undefined}
          aria-label={isLoading ? loadingLabel : undefined}
          data-loader-ui
          className={`pointer-events-none absolute inset-0 z-10 overflow-hidden border border-white/10 bg-[#07080b] transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isRevealing
              ? activeWasCached
                ? 'opacity-0 duration-450'
                : 'opacity-0 duration-650'
              : 'opacity-100 duration-200'
          }`}
        >
          <DotWaveCanvas
            seedKey={itemKey}
            colorSrc={thumbSrc || src}
            accentColor={accentColor}
          />
        </div>
      )}

      {/* Full-Resolution Target Image with Smooth Focus Reveal */}
      <img
        key={itemKey}
        ref={imgRef}
        src={src}
        alt={alt}
        decoding="async"
        onLoad={handleLoad}
        onError={handleError}
        data-loader-ui
        style={
          activePhase === 'settled'
            ? undefined
            : isLoading
              ? {
                  opacity: 0,
                  filter: 'blur(22px) saturate(1.08) brightness(1.04)',
                  transform: loadingTransform,
                  willChange: 'opacity, filter, transform',
                }
              : {
                  opacity: 1,
                  filter: 'blur(0px) saturate(1) brightness(1)',
                  transform: 'translate3d(0, 0, 0) scale(1)',
                  transition: activeWasCached
                    ? 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1), filter 500ms cubic-bezier(0.22, 1, 0.36, 1), transform 500ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'opacity 460ms cubic-bezier(0.22, 1, 0.36, 1), filter 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                  willChange: 'opacity, filter, transform',
                }
        }
        className={`${imgClassName} ${
          isLoading ? 'pointer-events-none absolute' : 'relative'
        }`}
      />
    </div>
  );
}
