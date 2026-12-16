import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Camera, Aperture, MapPin } from 'lucide-react';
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

  const isOpen = currentIndex !== null && currentIndex >= 0 && currentIndex < photos.length;
  const current = isOpen ? photos[currentIndex] : null;

  useEffect(() => {
    setZoomed(false);
  }, [currentIndex]);

  useEffect(() => {
    if (!isOpen || currentIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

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
      document.body.style.overflow = prevOverflow;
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
      className="fixed inset-0 z-[80] flex flex-col justify-between bg-[#08080a]/96 text-[#f2efe9] backdrop-blur-xl"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/15 px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.22em] uppercase">
          <span className="h-2 w-2 rounded-full bg-[var(--accent-bright)]" />
          <span className="text-[var(--accent-bright)]">{divisionLabel}</span>
          <span className="text-white/35">·</span>
          <span className="text-[#f2efe9]">{current.frameNumber}</span>
          <span className="hidden sm:inline text-white/60">
            ({String(currentIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')})
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            data-cursor="ZOOM"
            aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
            className="flex h-9 items-center gap-1.5 border border-white/25 bg-white/5 px-3 font-mono text-[10px] tracking-[0.18em] uppercase text-white/85 transition-colors hover:border-[var(--accent-bright)] hover:text-white"
          >
            {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{zoomed ? 'Fit' : '1.5×'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            data-cursor="CLOSE"
            aria-label="Close lightbox"
            className="flex h-9 items-center gap-1.5 border border-white/30 bg-white/10 px-3 font-mono text-[10px] tracking-[0.18em] uppercase text-white transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-4 sm:px-16">
        {/* Prev Arrow */}
        <button
          type="button"
          onClick={goPrev}
          data-cursor="PREV"
          aria-label="Previous photograph"
          className="absolute left-3 z-20 flex h-11 w-11 items-center justify-center border border-[var(--border-medium)] bg-[var(--bg-primary)]/80 text-[var(--text-primary)] backdrop-blur-md transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white sm:left-6"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* Photo Canvas */}
        <div
          onClick={() => setZoomed((z) => !z)}
          className={`relative flex max-h-full max-w-full items-center justify-center transition-transform duration-500 ease-out ${
            zoomed ? 'scale-[1.45] cursor-zoom-out' : 'scale-100 cursor-zoom-in'
          }`}
        >
          <img
            src={current.src}
            alt={current.alt}
            className="max-h-[66vh] max-w-[86vw] border border-[var(--border-subtle)] object-contain shadow-2xl"
          />
        </div>

        {/* Next Arrow */}
        <button
          type="button"
          onClick={goNext}
          data-cursor="NEXT"
          aria-label="Next photograph"
          className="absolute right-3 z-20 flex h-11 w-11 items-center justify-center border border-[var(--border-medium)] bg-[var(--bg-primary)]/80 text-[var(--text-primary)] backdrop-blur-md transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white sm:right-6"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom EXIF Telemetry Strip */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-baseline gap-3">
              <h3 className="font-display text-lg font-medium text-[var(--text-primary)]">
                {current.title}
              </h3>
              <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--accent-bright)]">
                {current.clientOrSeries}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {current.description}
            </p>
          </div>

          {/* Technical EXIF Bar */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-3 font-mono text-[10px] sm:grid-cols-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <div className="flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                <Camera className="h-3 w-3 text-[var(--accent-bright)]" /> Body
              </div>
              <div className="mt-0.5 text-[var(--text-primary)]">{current.exif.camera}</div>
            </div>

            <div>
              <div className="flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                <Aperture className="h-3 w-3 text-[var(--accent-bright)]" /> Exposure
              </div>
              <div className="mt-0.5 text-[var(--text-primary)]">
                {current.exif.focalLength} · {current.exif.aperture} · {current.exif.shutter} ·{' '}
                {current.exif.iso}
              </div>
            </div>

            <div>
              <div className="text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Lens / Profile
              </div>
              <div className="mt-0.5 truncate text-[var(--text-primary)]" title={current.exif.lens}>
                {current.exif.lens}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                <MapPin className="h-3 w-3 text-[var(--accent-bright)]" /> Location
              </div>
              <div className="mt-0.5 text-[var(--text-primary)]">
                {current.exif.location} ({current.exif.year})
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
