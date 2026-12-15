import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Aperture, Building2 } from 'lucide-react';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { MININDU_PHOTOS } from '../../data/minindu';

type ActiveSide = 'southframe' | 'minindu' | null;

export function PhotographySplitPortal() {
  const [hovered, setHovered] = useState<ActiveSide>(null);

  return (
    <section
      id="photography"
      className="relative border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] pt-24 sm:pt-32"
    >
      {/* Section Header */}
      <div className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--accent-bright)]">
              <span>02 // DISCIPLINE TWO — DUAL PHOTOGRAPHY DIVISIONS</span>
              <span className="h-px w-8 bg-[var(--accent-primary)]" />
            </div>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
              Two Lenses.{' '}
              <span className="font-serif font-light italic text-[var(--text-secondary)]">
                Two Distinct Worlds.
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
            Photography is intentionally divided between{' '}
            <strong className="font-medium text-[var(--text-primary)]">Southframe</strong>{' '}
            (commercial studio production) and{' '}
            <strong className="font-medium text-[var(--text-primary)]">
              Minindu Vithanage Photography
            </strong>{' '}
            (personal editorial &amp; fine-art).
          </p>
        </div>
      </div>

      {/* Interactive Split-Screen Portal */}
      <div
        className="relative mx-auto flex min-h-[78svh] w-full max-w-[1600px] flex-col border-y border-[var(--border-subtle)] lg:flex-row"
        onMouseLeave={() => setHovered(null)}
      >
        {/* LEFT PORTAL: SOUTHFRAME (Commercial, Brand & Event Studio) */}
        <Link
          to="/photography/southframe"
          onMouseEnter={() => setHovered('southframe')}
          onFocus={() => setHovered('southframe')}
          data-cursor="SOUTHFRAME"
          className="group relative flex min-h-[460px] flex-col justify-between overflow-hidden border-b border-[var(--border-subtle)] p-7 sm:p-10 lg:min-h-[76svh] lg:border-b-0 lg:border-r lg:p-14 transition-[flex-grow] duration-700"
          style={{
            flexGrow: hovered === 'southframe' ? 1.55 : hovered === 'minindu' ? 0.72 : 1,
            flexBasis: '0%',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Background Moody Studio Plate */}
          <img
            src={SOUTHFRAME_PHOTOS[3].src}
            alt="Southframe commercial studio photography preview"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover opacity-40 transition-all duration-1000 ease-out group-hover:scale-105 group-hover:opacity-55"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b]/90 via-[#09090b]/50 to-[#09090b]/25" />

          {/* Viewfinder Framing Brackets on Hover */}
          <span className="pointer-events-none absolute left-5 top-5 h-6 w-6 border-l border-t border-[var(--accent-bright)] opacity-50 transition-all duration-500 group-hover:left-7 group-hover:top-7 group-hover:opacity-100" />
          <span className="pointer-events-none absolute bottom-5 right-5 h-6 w-6 border-b border-r border-[var(--accent-bright)] opacity-50 transition-all duration-500 group-hover:bottom-7 group-hover:right-7 group-hover:opacity-100" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 border border-[var(--accent-primary)] bg-[var(--bg-primary)]/80 px-3 py-1.5 font-mono text-[10px] tracking-[0.22em] uppercase text-[var(--text-primary)] backdrop-blur-md">
              <Building2 className="h-3 w-3 text-[var(--accent-bright)]" />
              DIVISION 01 // COMMERCIAL STUDIO
            </span>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
              04 SERIES
            </span>
          </div>

          {/* Center-Bottom Content + Preview Strip */}
          <div className="relative z-10 mt-14 text-[#f2efe9]">
            <h3 className="font-display text-4xl font-bold tracking-[-0.02em] uppercase text-[#f2efe9] sm:text-5xl lg:text-6xl">
              Southframe
              <span className="text-[var(--accent-bright)]">.</span>
            </h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#d4d0c9] sm:text-base">
              Commercial campaigns, luxury horology &amp; product lighting, architecture, and
              flagship corporate event coverage engineered for brands.
            </p>

            {/* Miniature Filmstrip Preview */}
            <div className="mt-7 grid grid-cols-3 gap-2.5 max-w-md">
              {SOUTHFRAME_PHOTOS.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="aspect-[4/3] overflow-hidden border border-[var(--border-medium)] bg-[var(--bg-surface)]"
                >
                  <img
                    src={item.src}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                </div>
              ))}
            </div>

            <div className="mt-8 inline-flex items-center gap-3 border border-[var(--accent-primary)] bg-[var(--accent-tint)] px-5 py-3 font-mono text-[11px] tracking-[0.2em] uppercase text-[var(--text-primary)] transition-all duration-300 group-hover:border-[var(--accent-bright)] group-hover:bg-[var(--accent-primary)]">
              Enter Southframe Gallery
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </div>
          </div>
        </Link>

        {/* Center Optical Reticle Divider Badge (Desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 lg:flex h-14 w-14 items-center justify-center rounded-full border border-[var(--accent-bright)] bg-[var(--bg-primary)]/90 backdrop-blur-md transition-opacity duration-300"
          style={{
            opacity: hovered ? 0.25 : 0.95,
            boxShadow: '0 0 24px var(--accent-glow)',
          }}
        >
          <span className="font-mono text-[9px] tracking-[0.2em] text-[var(--text-primary)]">
            VS
          </span>
        </div>

        {/* RIGHT PORTAL: MININDU VITHANAGE PHOTOGRAPHY (Personal, Editorial & Fine-Art) */}
        <Link
          to="/photography/minindu"
          onMouseEnter={() => setHovered('minindu')}
          onFocus={() => setHovered('minindu')}
          data-cursor="FINE ART"
          className="group relative flex min-h-[460px] flex-col justify-between overflow-hidden p-7 sm:p-10 lg:min-h-[76svh] lg:p-14 transition-[flex-grow] duration-700"
          style={{
            flexGrow: hovered === 'minindu' ? 1.55 : hovered === 'southframe' ? 0.72 : 1,
            flexBasis: '0%',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Background Fine-Art Editorial Plate */}
          <img
            src={MININDU_PHOTOS[0].src}
            alt="Minindu Vithanage Photography fine-art portrait preview"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-top opacity-40 transition-all duration-1000 ease-out group-hover:scale-105 group-hover:opacity-55"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b]/90 via-[#09090b]/50 to-[#09090b]/25" />

          {/* Viewfinder Framing Brackets on Hover */}
          <span className="pointer-events-none absolute right-5 top-5 h-6 w-6 border-r border-t border-[var(--text-primary)] opacity-45 transition-all duration-500 group-hover:right-7 group-hover:top-7 group-hover:border-[var(--accent-bright)] group-hover:opacity-100" />
          <span className="pointer-events-none absolute bottom-5 left-5 h-6 w-6 border-b border-l border-[var(--text-primary)] opacity-45 transition-all duration-500 group-hover:bottom-7 group-hover:left-7 group-hover:border-[var(--accent-bright)] group-hover:opacity-100" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 border border-[var(--border-medium)] bg-[var(--bg-primary)]/80 px-3 py-1.5 font-mono text-[10px] tracking-[0.22em] uppercase text-[var(--text-primary)] backdrop-blur-md">
              <Aperture className="h-3 w-3 text-[var(--accent-bright)]" />
              DIVISION 02 // PERSONAL &amp; FINE-ART
            </span>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
              04 MONOGRAPHS
            </span>
          </div>

          {/* Center-Bottom Content + Preview Strip */}
          <div className="relative z-10 mt-14 text-[#f2efe9]">
            <h3 className="font-serif text-4xl font-light italic tracking-wide text-[#f2efe9] sm:text-5xl lg:text-6xl">
              Minindu Vithanage{' '}
              <span className="block font-display text-2xl font-medium not-italic tracking-[0.14em] uppercase text-[#d4d0c9] sm:text-3xl">
                Photography
              </span>
            </h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#d4d0c9] sm:text-base">
              Chiaroscuro editorial portraiture, silver-gelatin street monochrome, still life, and
              moody Sri Lankan coastlines captured on medium format.
            </p>

            {/* Miniature Filmstrip Preview */}
            <div className="mt-7 grid grid-cols-3 gap-2.5 max-w-md">
              {MININDU_PHOTOS.slice(1, 4).map((item) => (
                <div
                  key={item.id}
                  className="aspect-[4/3] overflow-hidden border border-[var(--border-medium)] bg-[var(--bg-surface)]"
                >
                  <img
                    src={item.src}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                </div>
              ))}
            </div>

            <div className="mt-8 inline-flex items-center gap-3 border border-[var(--border-strong)] bg-[var(--bg-elevated)]/80 px-5 py-3 font-mono text-[11px] tracking-[0.2em] uppercase text-[var(--text-primary)] transition-all duration-300 group-hover:border-[var(--accent-bright)] group-hover:bg-[var(--accent-primary)]">
              Enter Personal Gallery
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </div>
          </div>
        </Link>
      </div>
    </section>
  );
}
