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
      <section className="relative z-10 mx-auto max-w-[1320px] px-5 pb-10 pt-6 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/#photography"
            data-cursor="BACK"
            className="inline-flex min-h-[44px] items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>

          <Link
            to={siblingLink.to}
            data-cursor="SWITCH"
            className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-medium)] bg-white/75 px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-secondary)] backdrop-blur-sm transition-colors hover:border-[var(--accent-bright)] hover:text-[var(--text-primary)]"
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

      {/* Southframe Editorial Magazine Spreads OR Minindu Polaroid Collage */}
      {isSouthframe ? (
        <section className="relative z-10 mx-auto max-w-[1160px] px-5 pt-10 sm:px-8">
          <div ref={gridRef} className="space-y-20 sm:space-y-28">
            {filtered.map((photo, idx) => {
              const isOdd = idx % 2 === 0;
              const numLabel = String(idx + 1).padStart(2, '0');

              return (
                <div key={photo.id} className="gallery-plate space-y-10">
                  {/* Photo Strip with Same-Image Side Detail Slice & High-Contrast Numeral */}
                  <div className="relative flex items-stretch gap-3 sm:gap-5">
                    {/* Left Cropped Detail Slice of THIS Image on Odd Spreads */}
                    {isOdd && (
                      <div
                        onClick={() => setLightboxIndex(idx)}
                        role="button"
                        tabIndex={-1}
                        data-cursor="INSPECT"
                        className="hidden w-20 shrink-0 cursor-pointer overflow-hidden bg-[#1a1a1f] sm:block md:w-28"
                      >
                        <img
                          src={photo.src}
                          alt=""
                          aria-hidden="true"
                          className="h-full w-full scale-110 object-cover object-left opacity-90"
                        />
                      </div>
                    )}

                    {/* Main Interactive Photo Plate */}
                    <article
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
                      className="group relative flex-1 cursor-pointer"
                    >
                      {/* High-Contrast Outlined Numeral (01 / 02 / 03 / 04) */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute z-20 select-none font-display text-4xl font-bold leading-none sm:text-6xl ${
                          isOdd ? '-top-4 right-2 sm:-top-6 sm:right-5' : 'top-3 left-2 sm:top-8 sm:-left-7'
                        }`}
                        style={{
                          color: '#f5f5f2',
                          WebkitTextStroke: '1.5px #141417',
                          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.28))',
                        }}
                      >
                        {numLabel}
                      </span>

                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#1a1a1f]">
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                        <div className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center bg-black/65 text-white opacity-85 backdrop-blur-sm transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100">
                          <Maximize2 className="h-3.5 w-3.5" />
                        </div>
                      </div>

                      {/* Metadata Bar directly beneath image */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.12em] text-[var(--text-secondary)] sm:text-[11px]">
                        <span>{photo.clientOrSeries}</span>
                        <span className="whitespace-nowrap">
                          {photo.exif.location} · {photo.exif.year}
                        </span>
                      </div>
                    </article>

                    {/* Right Cropped Detail Slice of THIS Image on Even Spreads */}
                    {!isOdd && (
                      <div
                        onClick={() => setLightboxIndex(idx)}
                        role="button"
                        tabIndex={-1}
                        data-cursor="INSPECT"
                        className="hidden w-20 shrink-0 cursor-pointer overflow-hidden bg-[#1a1a1f] sm:block md:w-28"
                      >
                        <img
                          src={photo.src}
                          alt=""
                          aria-hidden="true"
                          className="h-full w-full scale-110 object-cover object-right opacity-90"
                        />
                      </div>
                    )}
                  </div>

                  {/* Editorial Typography & 4-Swatch Band (matching Make peace with Silence spread) */}
                  <div className="grid grid-cols-1 items-start gap-8 border-b border-[var(--border-subtle)] pb-12 sm:grid-cols-12">
                    <div className="sm:col-span-7">
                      <h2 className="font-display text-3xl font-bold leading-[1.06] tracking-tight text-[var(--text-primary)] sm:text-4xl">
                        {photo.title}
                      </h2>
                      <p className="mt-3 max-w-md text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                        {photo.description}
                      </p>
                      <div className="mt-6 flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
                      </div>
                    </div>

                    <div className="flex flex-col items-start sm:col-span-5 sm:items-end sm:text-right">
                      <p className="font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {photo.exif.camera}
                        <br />
                        {photo.exif.lens}
                        <br />
                        {photo.exif.focalLength} · {photo.exif.aperture} · {photo.exif.shutter}
                      </p>

                      {/* 4-Swatch Studio Palette Strip */}
                      <div className="mt-5 flex items-center">
                        <span className="h-7 w-8 bg-[#141417]" />
                        <span className="h-7 w-8 bg-[#4c4a46]" />
                        <span className="h-7 w-8 bg-[#8b1e2d]" />
                        <span className="h-7 w-8 bg-[#c8c5be]" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cross-Division Banner */}
          <div className="mt-20 flex flex-col items-start justify-between gap-6 border border-[var(--border-medium)] bg-white/75 p-8 backdrop-blur-sm sm:flex-row sm:items-center">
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
      ) : (
        <section className="relative z-10 mx-auto max-w-[920px] px-5 pt-8 sm:px-8">
          {/* Today Minimalist Clean Grid: Wide Banner Top + Twin Tall Portrait Frames Below */}
          <div ref={gridRef} className="space-y-6 sm:space-y-8">
            {filtered.length > 0 && (
              <article
                onClick={() => setLightboxIndex(0)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setLightboxIndex(0);
                  }
                }}
                data-cursor="INSPECT"
                className="gallery-plate group relative w-full cursor-pointer overflow-hidden bg-[#1a1a1f]"
              >
                <div className="aspect-[16/8] w-full overflow-hidden">
                  <img
                    src={filtered[0].src}
                    alt={filtered[0].alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center bg-black/65 text-white opacity-85 backdrop-blur-sm transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5" />
                </div>
              </article>
            )}

            {filtered.length > 1 && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
                {filtered.slice(1).map((photo, offsetIdx) => {
                  const realIdx = offsetIdx + 1;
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
                      className="gallery-plate group relative cursor-pointer overflow-hidden bg-[#1a1a1f]"
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden">
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center bg-black/65 text-white opacity-85 backdrop-blur-sm transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100">
                        <Maximize2 className="h-3.5 w-3.5" />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="pt-4 font-sans text-xs text-[var(--text-secondary)]">
              <div>Photographs by</div>
              <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                @mininduvithanage
              </div>
            </div>
          </div>

          {/* Cross-Division Banner */}
          <div className="mt-20 flex flex-col items-start justify-between gap-6 border border-[var(--border-medium)] bg-white/75 p-8 backdrop-blur-sm sm:flex-row sm:items-center">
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
      )}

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
