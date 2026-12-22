import { useEffect, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  Camera,
  Aperture,
  MapPin,
  Calendar,
  Loader2,
} from 'lucide-react';
import type { PhotoItem } from '../../types/portfolio';

interface ExifLightboxProps {
  photos: PhotoItem[];
  currentIndex: number | null;
  onClose: () => void;
  onNavigate: (newIndex: number) => void;
  divisionLabel: string;
}

export function ExifLightbox({
  photos,
  currentIndex,
  onClose,
  onNavigate,
  divisionLabel,
}: ExifLightboxProps) {
  const [zoomed, setZoomed] = useState(false);
  const [exifExpanded, setExifExpanded] = useState(false);
  // URL of the frame that has fully decoded. Loading is derived from this, so the
  // spinner is shown on the very first render after navigating (no stale frame).
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const isOpen = currentIndex !== null && currentIndex >= 0 && currentIndex < photos.length;
  const current = isOpen ? photos[currentIndex] : null;
  const imageLoading = Boolean(current && loadedSrc !== current.src);
  const placeholderSrc = current?.thumbSrc && current.thumbSrc !== current.src ? current.thumbSrc : null;

  useEffect(() => {
    setZoomed(false);
    setExifExpanded(false);
  }, [currentIndex]);

  // Preload adjacent frames for smoother switching
  useEffect(() => {
    if (!isOpen || currentIndex === null || photos.length <= 1) return;
    const prev = photos[(currentIndex - 1 + photos.length) % photos.length];
    const next = photos[(currentIndex + 1) % photos.length];
    [prev?.src, next?.src].forEach((url) => {
      if (!url) return;
      const preload = new Image();
      preload.src = url;
    });
  }, [isOpen, currentIndex, photos]);

  useEffect(() => {
    if (!isOpen || currentIndex === null) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onNavigate((currentIndex + 1) % photos.length);
      } else if (e.key === 'ArrowLeft') {
        onNavigate((currentIndex - 1 + photos.length) % photos.length);
      } else if (e.key.toLowerCase() === 'z') {
        setZoomed((z) => !z);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, currentIndex, photos.length, onClose, onNavigate]);

  if (!isOpen || !current || currentIndex === null) return null;

  const goPrev = () => onNavigate((currentIndex - 1 + photos.length) % photos.length);
  const goNext = () => onNavigate((currentIndex + 1) % photos.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${current.title} full screen inspection`}
      data-lenis-prevent
      data-cursor-invert="true"
      className="fixed inset-0 z-[80] flex flex-col justify-between overscroll-contain bg-[#0D0D0B]/98 text-[#EFEEEB] backdrop-blur-xl"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 sm:px-8 sm:py-4">
        <div className="flex min-w-0 items-center gap-2.5 font-mono text-[10px] tracking-[0.18em] uppercase sm:gap-3 sm:tracking-[0.22em]">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff6b7d]" />
          <span className="truncate text-[#ff6b7d]">{divisionLabel}</span>
          <span className="shrink-0 text-white/35">·</span>
          <span className="shrink-0 whitespace-nowrap text-[#f2efe9]">{current.frameNumber}</span>
          <span className="hidden shrink-0 text-white/60 sm:inline">
            ({String(currentIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')})
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            data-cursor="ZOOM"
            aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
            className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 border border-white/25 bg-white/5 px-3 font-mono text-[10px] tracking-[0.18em] uppercase text-white/85 transition-colors hover:border-[var(--accent-bright)] hover:text-white"
          >
            {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
            <span className="hidden sm:inline">{zoomed ? 'Fit' : '1.5×'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            data-cursor="CLOSE"
            aria-label="Close lightbox"
            className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 border border-white/30 bg-white/10 px-3 font-mono text-[10px] tracking-[0.18em] uppercase text-white transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div
        className={`relative flex flex-1 items-center justify-center px-4 py-4 sm:px-16 ${
          zoomed ? 'overflow-auto' : 'overflow-hidden'
        }`}
        onTouchStart={(e) => {
          if (zoomed) return;
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (zoomed || touchStartXRef.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
          const dx = endX - touchStartXRef.current;
          touchStartXRef.current = null;
          if (Math.abs(dx) < 45) return;
          if (dx < 0) {
            goNext();
          } else {
            goPrev();
          }
        }}
      >
        {/* Prev Arrow (Desktop) */}
        <button
          type="button"
          onClick={goPrev}
          data-cursor="PREV"
          aria-label="Previous photograph"
          className="absolute left-6 z-20 hidden h-11 w-11 items-center justify-center border border-[var(--border-medium)] bg-[var(--bg-primary)]/80 text-[var(--text-primary)] backdrop-blur-md transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white sm:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* Photo Canvas */}
        <div
          onClick={() => setZoomed((z) => !z)}
          className={`relative flex min-h-[160px] min-w-[160px] items-center justify-center transition-all duration-300 ease-out ${
            zoomed ? 'cursor-zoom-out' : 'max-h-full max-w-full cursor-zoom-in'
          }`}
        >
          {imageLoading && placeholderSrc && (
            <img
              key={`ph-${current.id}`}
              src={placeholderSrc}
              alt=""
              aria-hidden="true"
              className="pointer-events-none h-[66vh] w-auto max-h-[66vh] max-w-full border border-[var(--border-subtle)] object-contain blur-[6px] brightness-75 sm:max-w-[82vw]"
            />
          )}
          {imageLoading && (
            <div
              role="status"
              aria-label="Loading photograph"
              className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-[#0D0D0B]/40"
            >
              <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-bright)]" />
              <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-white/85">
                Loading frame {String(currentIndex + 1).padStart(2, '0')}...
              </span>
            </div>
          )}
          <img
            key={current.id}
            src={current.src}
            alt={current.alt}
            decoding="async"
            ref={(el) => {
              // Cached images may already be complete before onLoad is attached.
              if (el && el.complete && el.naturalWidth > 0 && loadedSrc !== current.src) {
                setLoadedSrc(current.src);
              }
            }}
            onLoad={() => setLoadedSrc(current.src)}
            onError={() => setLoadedSrc(current.src)}
            className={`${
              zoomed
                ? 'h-auto w-[145vw] max-w-none border border-[var(--border-subtle)] object-contain shadow-2xl sm:w-auto sm:max-h-[92vh]'
                : 'max-h-[66vh] max-w-full border border-[var(--border-subtle)] object-contain shadow-2xl sm:max-w-[82vw]'
            } transition-opacity duration-200 ${
              imageLoading ? `opacity-0 ${placeholderSrc ? 'absolute' : ''}` : 'opacity-100'
            }`}
          />
        </div>

        {/* Next Arrow (Desktop) */}
        <button
          type="button"
          onClick={goNext}
          data-cursor="NEXT"
          aria-label="Next photograph"
          className="absolute right-6 z-20 hidden h-11 w-11 items-center justify-center border border-[var(--border-medium)] bg-[var(--bg-primary)]/80 text-[var(--text-primary)] backdrop-blur-md transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white sm:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom EXIF Telemetry Strip */}
      {(() => {
        const cameraText = current.exif.camera?.trim() || '';
        const lensText = current.exif.lens?.trim() || '';
        const exposureParts = [
          current.exif.focalLength?.trim(),
          current.exif.aperture?.trim(),
          current.exif.shutter?.trim(),
          current.exif.iso?.trim(),
        ].filter(Boolean) as string[];
        const locationText = current.exif.location?.trim() || '';
        const yearText = current.exif.year?.trim() || '';
        const locationDisplay =
          locationText && yearText
            ? `${locationText} (${yearText})`
            : locationText || yearText;
        const hasAnyExif = Boolean(
          cameraText || lensText || exposureParts.length > 0 || locationDisplay
        );

        return (
          <div
            className={`border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 px-4 py-3 sm:px-8 sm:py-4 ${
              hasAnyExif ? '' : 'lg:hidden'
            }`}
          >
            <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 lg:flex-row lg:items-center lg:justify-center lg:gap-4">
              {/* Mobile Compact Controls + EXIF Drawer Toggle */}
              <div className="flex items-center justify-between gap-2 lg:hidden">
                <div className="flex items-center gap-1.5 sm:hidden">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous photograph"
                    className="flex h-11 w-11 items-center justify-center border border-[var(--border-medium)] bg-[var(--bg-card)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <span className="px-1.5 font-mono text-[10px] tracking-[0.16em] text-[var(--text-secondary)]">
                    {String(currentIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next photograph"
                    className="flex h-11 w-11 items-center justify-center border border-[var(--border-medium)] bg-[var(--bg-card)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>

                {exposureParts.length > 0 && (
                  <div className="hidden font-mono text-[10px] text-[var(--text-secondary)] sm:block">
                    {exposureParts.join(' · ')}
                  </div>
                )}

                {hasAnyExif && (
                  <button
                    type="button"
                    onClick={() => setExifExpanded((v) => !v)}
                    aria-expanded={exifExpanded}
                    className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--border-medium)] bg-[var(--bg-card)] px-3 py-2 font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <span>{exifExpanded ? 'Hide EXIF' : 'EXIF Info'}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${exifExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                )}
              </div>

              {/* Technical EXIF Bar */}
              {hasAnyExif && (
                <div
                  className={`${
                    exifExpanded ? 'grid' : 'hidden'
                  } grid-cols-2 gap-x-8 gap-y-2.5 border-t border-[var(--border-subtle)] pt-3 font-mono text-[10px] sm:grid-cols-4 lg:flex lg:flex-wrap lg:items-center lg:justify-center lg:gap-x-10 lg:border-t-0 lg:pt-0`}
                >
                  {cameraText && (
                    <div>
                      <div className="flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                        <Camera className="h-3 w-3 text-[var(--accent-bright)]" /> Body
                      </div>
                      <div className="mt-0.5 text-[var(--text-primary)]">{cameraText}</div>
                    </div>
                  )}

                  {exposureParts.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                        <Aperture className="h-3 w-3 text-[var(--accent-bright)]" /> Exposure
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[var(--text-primary)]">
                        {exposureParts.map((part, idx) => (
                          <span key={`${part}-${idx}`} className="inline-flex items-center gap-x-1.5">
                            {idx > 0 && <span className="text-[var(--text-muted)]">·</span>}
                            <span className="whitespace-nowrap">{part}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {lensText && (
                    <div>
                      <div className="text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                        Lens / Profile
                      </div>
                      <div className="mt-0.5 text-[var(--text-primary)] lg:truncate" title={lensText}>
                        {lensText}
                      </div>
                    </div>
                  )}

                  {locationDisplay && (
                    <div>
                      <div className="flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                        {locationText ? (
                          <>
                            <MapPin className="h-3 w-3 text-[var(--accent-bright)]" /> Location
                          </>
                        ) : (
                          <>
                            <Calendar className="h-3 w-3 text-[var(--accent-bright)]" /> Year
                          </>
                        )}
                      </div>
                      <div className="mt-0.5 text-[var(--text-primary)]">{locationDisplay}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
