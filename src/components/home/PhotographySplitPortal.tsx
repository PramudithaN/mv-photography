import { Link } from 'react-router-dom';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { MININDU_PHOTOS } from '../../data/minindu';

function ArchivalBarcode({ label }: { label: string }) {
  const bars = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2];
  let x = 0;
  return (
    <div className="flex flex-col items-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 96 26"
        className="h-6 w-24 text-[#141417]"
        fill="currentColor"
      >
        {bars.map((w, idx) => {
          const rect = <rect key={idx} x={x} y={0} width={w} height={24} />;
          x += w + (idx % 2 === 0 ? 2 : 3);
          return rect;
        })}
      </svg>
      <span className="mt-1 font-mono text-[8px] tracking-[0.42em] uppercase text-[var(--text-secondary)]">
        {label}
      </span>
    </div>
  );
}

export function PhotographySplitPortal() {
  return (
    <section
      id="photography"
      className="relative border-t border-[var(--border-subtle)] bg-blueprint-grid px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
    >
      <div className="mx-auto max-w-[1260px]">
        {/* Section Header */}
        <div className="mb-14 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--accent-bright)]">
              <span>02 · DUAL PHOTOGRAPHY DIVISIONS</span>
              <span className="h-px w-8 bg-[var(--accent-primary)]" />
            </div>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              Two Lenses.{' '}
              <span className="font-serif font-light italic text-[var(--text-secondary)]">
                Two Distinct Worlds.
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
            Photography is divided between{' '}
            <strong className="font-medium text-[var(--text-primary)]">Southframe</strong>{' '}
            commercial production and{' '}
            <strong className="font-medium text-[var(--text-primary)]">
              Minindu Vithanage Photography
            </strong>{' '}
            personal editorial studies.
          </p>
        </div>

        {/* Two Side-by-Side Archival Story Cards (matching Daun dan angin reference) */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-12">
          {/* LEFT CARD: SOUTHFRAME */}
          <Link
            to="/photography/southframe"
            data-cursor="SOUTHFRAME"
            className="group flex flex-col justify-between border border-[var(--border-subtle)] bg-[#f8f8f6] p-6 shadow-[0_20px_50px_rgba(20,20,23,0.08)] transition-all duration-500 hover:-translate-y-1.5 hover:border-[var(--accent-primary)] hover:shadow-[0_28px_64px_rgba(20,20,23,0.14)] sm:p-9"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-[0.26em] uppercase text-[#141417]">
                SOUTHFRAME STUDIO
              </span>
              <div className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-[#141417]" />
                <span className="h-1 w-1 rounded-full bg-[#141417]" />
                <span className="h-1 w-1 rounded-full bg-[#141417]" />
              </div>
            </div>

            {/* Clean Square/Portrait Print */}
            <div className="mt-6 aspect-[4/4.1] w-full overflow-hidden bg-[#16161a]">
              <img
                src={SOUTHFRAME_PHOTOS[0].src}
                alt={SOUTHFRAME_PHOTOS[0].alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            </div>

            {/* Split Title + Editorial Copy */}
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-start">
              <h3 className="font-display text-3xl font-bold leading-[1.05] tracking-tight text-[#8b1e2d] sm:col-span-5">
                Southframe
                <span className="block">Studio.</span>
              </h3>
              <div className="space-y-3 text-xs leading-relaxed text-[#4c4a46] sm:col-span-7">
                <p>
                  High-precision commercial campaigns, horology macro studies, and architectural
                  lighting crafted for brands.
                </p>
                <p>
                  Built for flagship events, product launches, and contemporary hospitality spaces.
                </p>
              </div>
            </div>

            {/* Bottom Archival Date & Barcode */}
            <div className="mt-9 flex items-end justify-between border-t border-black/10 pt-5">
              <div>
                <div className="flex items-baseline gap-1.5 font-sans text-[#141417]">
                  <span className="text-xl font-medium">01</span>
                  <span className="text-[10px] text-[#52504c]">Commercial</span>
                  <span className="text-xl font-medium">/ 2026</span>
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#52504c]">
                  archive by : southframe.lk
                </div>
              </div>

              <ArchivalBarcode label="STUDIO" />
            </div>
          </Link>

          {/* RIGHT CARD: MININDU VITHANAGE PHOTOGRAPHY */}
          <Link
            to="/photography/minindu"
            data-cursor="FINE ART"
            className="group flex flex-col justify-between border border-[var(--border-subtle)] bg-[#f8f8f6] p-6 shadow-[0_20px_50px_rgba(20,20,23,0.08)] transition-all duration-500 hover:-translate-y-1.5 hover:border-[var(--accent-primary)] hover:shadow-[0_28px_64px_rgba(20,20,23,0.14)] sm:p-9"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-[0.26em] uppercase text-[#141417]">
                PERSONAL ARCHIVE
              </span>
              <div className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-[#141417]" />
                <span className="h-1 w-1 rounded-full bg-[#141417]" />
                <span className="h-1 w-1 rounded-full bg-[#141417]" />
              </div>
            </div>

            {/* Clean Square/Portrait Print */}
            <div className="mt-6 aspect-[4/4.1] w-full overflow-hidden bg-[#16161a]">
              <img
                src={MININDU_PHOTOS[0].src}
                alt={MININDU_PHOTOS[0].alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            </div>

            {/* Split Title + Editorial Copy */}
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-start">
              <h3 className="font-display text-3xl font-bold leading-[1.05] tracking-tight text-[#141417] sm:col-span-5">
                Minindu
                <span className="block">Vithanage.</span>
              </h3>
              <div className="space-y-3 text-xs leading-relaxed text-[#4c4a46] sm:col-span-7">
                <p>
                  Quiet chiaroscuro portraiture, silver-gelatin street monochrome, and unhurried
                  medium-format studies.
                </p>
                <p>
                  Personal visual essays and limited pigment editions made for walls and monographs.
                </p>
              </div>
            </div>

            {/* Bottom Archival Date & Barcode */}
            <div className="mt-9 flex items-end justify-between border-t border-black/10 pt-5">
              <div>
                <div className="flex items-baseline gap-1.5 font-sans text-[#141417]">
                  <span className="text-xl font-medium">02</span>
                  <span className="text-[10px] text-[#52504c]">Fine-Art</span>
                  <span className="text-xl font-medium">/ 2026</span>
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#52504c]">
                  archive by : minindu.studio
                </div>
              </div>

              <ArchivalBarcode label="ARCHIVE" />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
