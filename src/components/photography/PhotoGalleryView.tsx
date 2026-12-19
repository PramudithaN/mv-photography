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
      {/* Subtle diagonal window-light shadows (Southframe only) */}
      {isSouthframe && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 opacity-35"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-28deg, transparent 0px, transparent 120px, rgba(20,20,23,0.045) 120px, rgba(20,20,23,0.045) 210px)',
          }}
        />
      )}

      {/* Division Hero Header */}
      <section className="relative z-10 mx-auto max-w-[1440px] px-6 pb-10 pt-6 sm:px-10 lg:px-16">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#CCC9C4] pb-5">
          <Link
            to="/#projects"
            data-cursor="BACK"
            className="inline-flex min-h-[44px] items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#6B6862] transition-colors hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>

          <Link
            to={siblingLink.to}
            data-cursor="SWITCH"
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#B8B5B0] bg-transparent px-4 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
          >
            Switch to {siblingLink.name}
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--accent-bright)]" />
          </Link>
        </div>

        {/* Header: Centered for Southframe, Today Minimalist Swiss layout for Minindu */}
        {isSouthframe ? (
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="relative mb-6 inline-block sm:mb-3">
              <h1
                className="text-5xl font-bold leading-[0.94] tracking-[-0.03em] text-[var(--text-primary)] sm:text-7xl"
                style={{ fontFamily: 'var(--font-editorial-bold)' }}
              >
                Southframe
                <span className="block">Studio</span>
              </h1>
              <span
                className="absolute -bottom-6 -right-4 rotate-[-8deg] px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] uppercase text-white shadow-md sm:-bottom-4 sm:-right-8"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                COMMERCIAL
              </span>
            </div>

            <p className="mt-6 font-mono text-[11px] tracking-[0.18em] uppercase text-[var(--text-secondary)]">
              {tagline}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {subtitle}
            </p>

            <div className="mt-8 flex w-full gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:justify-center sm:overflow-visible sm:pb-0">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    data-cursor="FILTER"
                    className="min-h-[44px] shrink-0 border px-4 py-2 font-mono text-[10px] tracking-[0.18em] uppercase transition-all duration-300"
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
        ) : (
          <div className="mx-auto mt-12 max-w-[920px]">
            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="mb-4 inline-flex flex-col text-[var(--text-primary)]">
                  <span className="font-serif text-lg tracking-[0.06em] uppercase sm:text-xl">
                    Minindu Vithanage
                  </span>
                  <span className="font-serif text-[9px] tracking-[0.46em] uppercase text-[var(--text-secondary)] sm:text-[10px]">
                    Photography
                  </span>
                </div>
                {/* Cohesive Charcoal Block behind Minindu */}
                <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-[#141417] sm:text-6xl">
                  <span className="inline-block bg-[#141417] px-2.5 py-0.5 text-white">
                    Minindu
                  </span>
                  <span className="mt-1.5 block">Minimalist.</span>
                </h1>

                {/* Three-dot minimal divider */}
                <div className="mt-6 flex items-center gap-2 pl-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#141417]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#141417]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#141417]" />
                </div>

                <p className="mt-4 max-w-xs pl-1 font-sans text-xs font-medium leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {tagline}
                  <br />
                  Quiet frames in natural shadow.
                </p>
              </div>

              <div className="flex flex-col items-end pt-3">
                <span className="h-[2px] w-12 bg-[#141417]" />
                <span className="mt-2 font-mono text-[11px] tracking-[0.14em] text-[var(--text-secondary)]">
                  25/26
                </span>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="mt-8 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    data-cursor="FILTER"
                    className="min-h-[44px] shrink-0 border px-3.5 py-2 font-mono text-[10px] tracking-[0.18em] uppercase transition-all duration-300"
                    style={{
                      borderColor: active ? '#141417' : 'var(--border-medium)',
                      backgroundColor: active ? '#141417' : 'transparent',
                      color: active ? '#ffffff' : 'var(--text-secondary)',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Seamless Edge-to-Edge Full-Width Photo Wall (Southframe & Minindu Photography) */}
      <section className="relative z-10 w-full pt-8">
        <div ref={gridRef} className="grid w-full grid-cols-1 gap-0 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((photo, realIdx) => (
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
              className="gallery-plate group relative w-full cursor-pointer overflow-hidden bg-[#0D0D0B]"
            >
              <div className={isSouthframe ? 'aspect-[4/3] w-full overflow-hidden' : 'aspect-[4/5] w-full overflow-hidden'}>
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-transparent to-transparent p-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <div className="flex items-end justify-between gap-3 text-white">
                  <div className="min-w-0">
                    <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-white/75">
                      {photo.frameNumber} · {isSouthframe ? photo.clientOrSeries : photo.category}
                    </div>
                    <h3 className="mt-1 truncate text-base font-medium leading-tight">
                      {photo.title}
                    </h3>
                  </div>
                  <Maximize2 className="h-4 w-4 shrink-0 text-white" />
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <div className="pt-8 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
            {isSouthframe ? (
              <>
                Commercial Studio · <span className="text-[var(--text-primary)]">Southframe</span>
              </>
            ) : (
              <>
                Photographs by <span className="text-[var(--text-primary)]">@mininduvithanage</span>
              </>
            )}
          </div>

          {/* Cross-Division Banner */}
          <div className="mt-12 flex flex-col items-start justify-between gap-6 border-[1.5px] border-[#CCC9C4] bg-[#EFEEEB] p-8 sm:flex-row sm:items-center">
            <div>
              <span className="paren-label text-[var(--accent-primary)]">
                Companion Photography Division
              </span>
              <h3 className="mt-2 text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                {siblingLink.name}
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{siblingLink.label}</p>
            </div>
            <Link to={siblingLink.to} data-cursor="OPEN" className="btn-pamidor-dark">
              <span>Visit Division</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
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
