import { useCallback, useEffect, useRef, useState } from 'react';

type DiffusionPhase = 'loading' | 'revealing' | 'settled';

interface DiffusionLightboxImageProps {
  /** Stable identifier for the current frame/item (resets diffusion state immediately on change). */
  itemKey: string;
  /** Full-resolution image URL to display. */
  src: string;
  /** Optional low-res thumbnail URL to tint and size the aurora mist before full-res arrives. */
  thumbSrc?: string;
  alt: string;
  /** Known item aspect ratio used to shape the aurora canvas before an uncached image loads. */
  aspect?: 'portrait' | 'landscape' | 'square' | 'wide';
  /** Navigation direction (-1 = previous, 0 = initial open, 1 = next) for subtle directional glide. */
  direction?: -1 | 0 | 1;
  /** Micro-label displayed inside the floating diffusion pill while waiting on network load. */
  loadingLabel?: string;
  /** Optional accent hex color (e.g. from Design Archive swatches) to harmonize one aurora blob. */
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

function GeminiFourPointStar() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="gemini-sparkle-icon shrink-0"
    >
      <defs>
        <linearGradient id="mv-gemini-star-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DA6FF" />
          <stop offset="52%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#FF5E7E" />
        </linearGradient>
      </defs>
      <path
        d="M12 1.75C12.55 7.45 16.55 11.45 22.25 12C16.55 12.55 12.55 16.55 12 22.25C11.45 16.55 7.45 12.55 1.75 12C7.45 11.45 11.45 7.45 12 1.75Z"
        fill="url(#mv-gemini-star-grad)"
      />
    </svg>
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
 * Gemini-inspired image viewer stage:
 * 1. While waiting for full-res image download/decode, displays an aspect-matched
 *    drifting aurora mesh canvas with a sweeping diagonal specular sheen and 4-point star pill.
 * 2. When the image arrives (or on swipe between cached frames), smoothly pulls optical focus
 *    from a saturated Gaussian blur (`blur(22px) scale(1.045)`) to razor-sharp native pixels,
 *    then unmounts all filter/aurora layers once settled so zoom inspection stays 100% crisp.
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
        // Double-rAF guarantees the browser paints the initial blurred/aurora frame first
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
  const showAurora = activePhase !== 'settled';

  const slideOffsetPx = direction > 0 ? 16 : direction < 0 ? -16 : 0;
  const loadingTransform =
    slideOffsetPx !== 0
      ? `translate3d(${slideOffsetPx}px, 0, 0) scale(1.04)`
      : 'translate3d(0, 0, 0) scale(1.045)';

  const coralStop =
    accentColor && /^#[0-9a-f]{6}$/i.test(accentColor)
      ? `${accentColor}8c`
      : 'rgba(225, 49, 91, 0.54)';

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
      {hasDistinctThumb && showAurora && (
        <img
          key={`thumb-${itemKey}`}
          src={thumbSrc}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none select-none ${imgClassName} ${
            isLoading ? 'relative' : 'absolute inset-0 h-full w-full'
          } scale-110 blur-2xl brightness-75 saturate-125 transition-opacity duration-500 ${
            isRevealing ? 'opacity-0' : 'opacity-55'
          }`}
        />
      )}

      {/* Gemini Aurora Mesh-Gradient + Diagonal Sheen Overlay */}
      {showAurora && (
        <div
          role={isLoading ? 'status' : undefined}
          aria-live={isLoading ? 'polite' : undefined}
          aria-label={isLoading ? loadingLabel : undefined}
          data-loader-ui
          className={`pointer-events-none absolute inset-0 z-10 overflow-hidden border border-white/12 transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] ${
            hasDistinctThumb ? 'bg-[#111218]/60' : 'bg-[#101117]'
          } ${
            isRevealing
              ? activeWasCached
                ? 'opacity-0 duration-450'
                : 'opacity-0 duration-650'
              : 'opacity-100 duration-200'
          }`}
        >
          {/* Drifting blurred multi-stop aurora color blobs */}
          <div
            aria-hidden="true"
            className="gemini-aurora-blob-a absolute -left-[18%] -top-[22%] h-[78%] w-[78%] rounded-full opacity-90 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(77, 132, 255, 0.58) 0%, rgba(99, 102, 241, 0.24) 52%, transparent 74%)',
            }}
          />
          <div
            aria-hidden="true"
            className="gemini-aurora-blob-b absolute -bottom-[24%] -right-[16%] h-[80%] w-[80%] rounded-full opacity-90 blur-3xl"
            style={{
              background: `radial-gradient(circle, ${coralStop} 0%, rgba(168, 85, 247, 0.34) 48%, transparent 74%)`,
            }}
          />
          <div
            aria-hidden="true"
            className="gemini-aurora-blob-c absolute left-[18%] top-[18%] h-[64%] w-[64%] rounded-full opacity-85 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(168, 85, 247, 0.46) 0%, rgba(56, 189, 248, 0.3) 48%, transparent 74%)',
            }}
          />

          {/* Continuous diagonal specular light sheen while waiting */}
          {isLoading && (
            <div
              aria-hidden="true"
              className="gemini-sheen-loop absolute -inset-y-8 left-0 w-[56%]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.08) 38%, rgba(255, 255, 255, 0.22) 50%, rgba(255, 255, 255, 0.07) 62%, transparent 100%)',
              }}
            />
          )}

          {/* Subtle frosted film grain so gradients stay organic */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.045]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")",
            }}
          />

          {/* Centered Gemini 4-point star + micro-label status pill while loading */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="inline-flex items-center gap-2.5 border border-white/18 bg-[#0B0C10]/65 px-3.5 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md">
                <GeminiFourPointStar />
                <span className="font-archivo text-[10px] font-medium tracking-[0.18em] uppercase text-white/90">
                  {loadingLabel}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* One-shot specular reveal sheen gliding across as the image pulls into sharp focus */}
      {isRevealing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        >
          <div
            className="gemini-sheen-once absolute -inset-y-8 left-0 w-[48%]"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.14) 45%, rgba(255, 255, 255, 0.28) 50%, rgba(255, 255, 255, 0.1) 56%, transparent 100%)',
            }}
          />
        </div>
      )}

      {/* Full-Resolution Target Image with Latent Diffusion Unblur Transition */}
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
                  filter: 'blur(22px) saturate(1.18) brightness(1.08)',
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
