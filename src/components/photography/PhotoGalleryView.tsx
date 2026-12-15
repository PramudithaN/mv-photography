import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, stagger } from 'animejs';
import { ArrowLeft, ArrowUpRight, Maximize2 } from 'lucide-react';
import type { PhotoItem, PhotographyDivision } from '../../types/portfolio';
import { ExifLightbox } from './ExifLightbox';

interface PhotoGalleryViewProps {
  division: PhotographyDivision;
  name: string;
  tagline: string;
  subtitle: string;
  categories: string[];
  photos: PhotoItem[];
  siblingLink: {
    name: string;
    label: string;
    to: string;
  };
}

const POLAROID_TILTS = [-5.5, 4.5, -3.2, 6.0, -4.8, 3.8];

export function PhotoGalleryView({
  division,
  name,
  tagline,
  subtitle,
  categories,
  photos,
  siblingLink,
}: PhotoGalleryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const filtered =
    selectedCategory === 'All'
      ? photos
      : photos.filter((p) => p.category === selectedCategory);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const anim = animate(el.querySelectorAll('.gallery-plate'), {
      opacity: [0, 1],
      translateY: [28, 0],
      duration: 720,
      delay: stagger(95),
      ease: 'outExpo',
    });

    return () => {
      anim.pause();
    };
  }, [selectedCategory, division]);

  const isSouthframe = division === 'southframe';

  return (
    <main className="relative min-h-screen overflow-hidden bg-blueprint-grid pt-24 pb-28">
      {/* Subtle diagonal window-light shadows (matching Antique Collection reference) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-28deg, transparent 0px, transparent 120px, rgba(20,20,23,0.045) 120px, rgba(20,20,23,0.045) 210px)',
        }}
      />

      {/* Division Hero Header */}
      <section className="relative z-10 mx-auto max-w-[1320px] px-5 pb-10 pt-6 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/#photography"
            data-cursor="BACK"
            className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>

          <Link
            to={siblingLink.to}
            data-cursor="SWITCH"
            className="inline-flex items-center gap-2 border border-[var(--border-medium)] bg-white/75 px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-secondary)] backdrop-blur-sm transition-colors hover:border-[var(--accent-bright)] hover:text-[var(--text-primary)]"
          >
            Switch to {siblingLink.name}
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
          </Link>
        </div>

        {/* Centered Editorial Title + Tilted Burgundy Accent Tape */}
        <div className="mt-10 flex flex-col items-center text-center">
          <div className="relative inline-block">
            <h1
              className="text-5xl font-bold leading-[0.94] tracking-[-0.03em] text-[var(--text-primary)] sm:text-7xl"
              style={{ fontFamily: 'var(--font-editorial-bold)' }}
            >
              {isSouthframe ? 'Southframe' : 'Minindu'}
              <span className="block">{isSouthframe ? 'Studio' : 'Collection'}</span>
            </h1>

            {/* Tilted Burgundy Accent Sticker Badge */}
            <span
              className="absolute -bottom-2 -right-4 rotate-[-8deg] px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] uppercase text-white shadow-md sm:-right-8"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {isSouthframe ? 'COMMERCIAL' : 'PERSONAL ARCHIVE'}
            </span>
          </div>

          <p className="mt-6 font-mono text-[11px] tracking-[0.18em] uppercase text-[var(--text-secondary)]">
            {tagline}
          </p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {subtitle}
          </p>

          {/* Category Filter Pills */}
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  data-cursor="FILTER"
                  className="border px-4 py-2 font-mono text-[10px] tracking-[0.18em] uppercase transition-all duration-300"
                  style={{
                    borderColor: active ? 'var(--accent-bright)' : 'var(--border-medium)',
                    backgroundColor: active ? 'var(--accent-primary)' : 'rgba(255,255,255,0.65)',
                    color: active ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Antique Collection Overlapping Polaroid Collage */}
      <section className="relative z-10 mx-auto max-w-[980px] px-5 pt-10 sm:px-8">
        <div ref={gridRef} className="relative flex flex-col items-center">
          {/* Top Overlapping Pair + Curved Dashed Note */}
          {filtered.length >= 2 ? (
            <div className="relative flex w-full flex-col items-center lg:flex-row lg:items-center lg:justify-center lg:gap-10">
              {/* Overlapping 2 Polaroids */}
              <div className="relative flex h-[430px] w-full max-w-[520px] items-center justify-center sm:h-[480px]">
                {[filtered[0], filtered[1]].map((photo, idx) => {
                  const isFront = idx === 1;
                  return (
                    <article
                      key={photo.id}
                      onClick={() => setLightboxIndex(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setLightboxIndex(idx);
                        }
                      }}
                      data-cursor="INSPECT"
                      className={`gallery-plate group absolute w-[250px] cursor-pointer rounded-[2px] bg-[#f5f5f2] p-3 pb-5 shadow-[0_22px_48px_rgba(20,20,23,0.2)] transition-all duration-500 ease-out hover:z-30 hover:!rotate-0 hover:scale-[1.04] sm:w-[310px] sm:p-3.5 sm:pb-6 ${
                        isFront
                          ? 'z-20 translate-x-[58px] -translate-y-[38px] rotate-[-9deg] sm:translate-x-[82px] sm:-translate-y-[44px]'
                          : 'z-10 -translate-x-[68px] translate-y-[44px] rotate-[-18deg] sm:-translate-x-[94px] sm:translate-y-[52px]'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1a1a1f]">
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center bg-black/65 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
                          <Maximize2 className="h-3.5 w-3.5" />
                        </div>
                      </div>
                      <div className="mt-3.5 text-center">
                        <h2 className="font-display text-base font-bold tracking-tight text-[#141417] sm:text-lg">
                          {photo.title}
                        </h2>
                        <p className="mt-0.5 font-sans text-[10px] font-medium text-[#52504c]">
                          {photo.clientOrSeries} · {photo.exif.focalLength}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Curved Dashed Connector + Short Editorial Note */}
              <div className="mt-4 flex max-w-[260px] flex-col items-start lg:mt-24">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 70 80"
                  className="mb-2 hidden h-16 w-14 text-[var(--text-primary)] lg:block"
                  fill="none"
                >
                  <path
                    d="M 12 6 C 48 20, 56 52, 24 74"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="5 5"
                  />
                </svg>
                <p className="font-sans text-xs leading-relaxed text-[var(--text-secondary)]">
                  {isSouthframe
                    ? 'Commissioned commercial plates crafted with precision lighting, architectural balance, and tactile contrast.'
                    : 'Selected personal studies exploring shadow, quiet architecture, and unhurried medium-format light.'}
                </p>
              </div>
            </div>
          ) : null}

          {/* Remaining Polaroids Row */}
          <div className="mt-12 grid w-full max-w-[820px] grid-cols-1 justify-items-center gap-10 sm:grid-cols-2">
            {(filtered.length >= 2 ? filtered.slice(2) : filtered).map((photo, offsetIdx) => {
              const realIdx = filtered.length >= 2 ? offsetIdx + 2 : offsetIdx;
              const tilt = POLAROID_TILTS[(realIdx + 2) % POLAROID_TILTS.length];
              return (
                <article
                  key={photo.id}
                  onClick={() => setLightboxIndex(realIdx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLightboxIndex(realIdx);
                    }
                  }}
                  data-cursor="INSPECT"
                  className="gallery-plate group relative w-full max-w-[330px] cursor-pointer rounded-[2px] bg-[#f5f5f2] p-3.5 pb-6 shadow-[0_22px_48px_rgba(20,20,23,0.18)] transition-all duration-500 ease-out hover:z-30 hover:!rotate-0 hover:scale-[1.04]"
                  style={{ transform: `rotate(${tilt}deg)` }}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1a1a1f]">
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center bg-black/65 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
                      <Maximize2 className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <div className="mt-3.5 text-center">
                    <h2 className="font-display text-base font-bold tracking-tight text-[#141417] sm:text-lg">
                      {photo.title}
                    </h2>
                    <p className="mt-0.5 font-sans text-[10px] font-medium text-[#52504c]">
                      {photo.clientOrSeries} · {photo.exif.focalLength} · {photo.exif.aperture}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Cross-Division Banner */}
        <div className="mt-24 flex flex-col items-start justify-between gap-6 border border-[var(--border-medium)] bg-white/75 p-8 backdrop-blur-sm sm:flex-row sm:items-center">
          <div>
            <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
              COMPANION PHOTOGRAPHY DIVISION
            </span>
            <h3 className="mt-2 font-display text-2xl font-medium text-[var(--text-primary)]">
              {siblingLink.name}
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{siblingLink.label}</p>
          </div>
          <Link
            to={siblingLink.to}
            data-cursor="OPEN"
            className="inline-flex items-center gap-3 border border-[var(--accent-primary)] bg-[var(--accent-tint)] px-6 py-3.5 font-mono text-xs tracking-[0.2em] uppercase text-[var(--text-primary)] transition-all hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            Visit Division
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* EXIF Fullscreen Lightbox */}
      <ExifLightbox
        photos={filtered}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(idx) => setLightboxIndex(idx)}
        divisionLabel={name}
      />
    </main>
  );
}
