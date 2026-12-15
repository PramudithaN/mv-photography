import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { DESIGN_PROJECTS } from '../../data/design';
import type { DesignCategory } from '../../types/portfolio';

const CATEGORIES: Array<'All' | DesignCategory> = [
  'All',
  'Brand Identity',
  'UI/UX',
  'Visual Direction',
];

const POLAROID_TILTS = [-4, 7.5];

export function DesignShowcaseSection() {
  const [selectedCategory, setSelectedCategory] = useState<'All' | DesignCategory>('All');

  const filtered =
    selectedCategory === 'All'
      ? DESIGN_PROJECTS
      : DESIGN_PROJECTS.filter((p) => p.category === selectedCategory);

  return (
    <section
      id="design"
      className="relative overflow-hidden border-t border-[var(--border-subtle)] bg-blueprint-grid px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
    >
      {/* Subtle diagonal window-light shadows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-28deg, transparent 0px, transparent 120px, rgba(20,20,23,0.045) 120px, rgba(20,20,23,0.045) 210px)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1060px]">
        {/* Centered Antique-Collection-Style Editorial Header */}
        <div className="flex flex-col items-center text-center">
          <div className="relative inline-block">
            <h2
              className="text-5xl font-bold leading-[0.94] tracking-[-0.03em] text-[var(--text-primary)] sm:text-7xl"
              style={{ fontFamily: 'var(--font-editorial-bold)' }}
            >
              Design
              <span className="block">Collection</span>
            </h2>
            <span
              className="absolute -bottom-2 -right-5 rotate-[-8deg] px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] uppercase text-white shadow-md sm:-right-9"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              CASE STUDIES
            </span>
          </div>

          <p className="mt-6 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
            Brand identity systems, tactile packaging, dark-mode interfaces, and architectural
            visual direction crafted with precision.
          </p>

          {/* Filter Pills */}
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  data-cursor="FILTER"
                  className="border px-4 py-2 font-mono text-[10px] tracking-[0.16em] uppercase transition-all duration-300"
                  style={{
                    borderColor: isActive ? 'var(--accent-bright)' : 'var(--border-medium)',
                    backgroundColor: isActive ? 'var(--accent-primary)' : 'rgba(255,255,255,0.65)',
                    color: isActive ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Overlapping Top Pair + Curved Dashed Note + Bottom Row */}
        <div className="mt-14 flex flex-col items-center">
          {filtered.length >= 2 && (
            <div className="relative flex w-full flex-col items-center lg:flex-row lg:items-center lg:justify-center lg:gap-10">
              <div className="relative flex h-[430px] w-full max-w-[520px] items-center justify-center sm:h-[480px]">
                {[filtered[0], filtered[1]].map((project, idx) => {
                  const isFront = idx === 1;
                  return (
                    <Link
                      key={project.slug}
                      to={`/design/${project.slug}`}
                      data-cursor="CASE STUDY"
                      className={`group absolute w-[250px] rounded-[2px] bg-[#f5f5f2] p-3 pb-5 shadow-[0_22px_48px_rgba(20,20,23,0.2)] transition-all duration-500 ease-out hover:z-30 hover:!rotate-0 hover:scale-[1.04] sm:w-[310px] sm:p-3.5 sm:pb-6 ${
                        isFront
                          ? 'z-20 translate-x-[58px] -translate-y-[38px] rotate-[-9deg] sm:translate-x-[82px] sm:-translate-y-[44px]'
                          : 'z-10 -translate-x-[68px] translate-y-[44px] rotate-[-18deg] sm:-translate-x-[94px] sm:translate-y-[52px]'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1a1a1f]">
                        <img
                          src={project.coverImage}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center bg-black/65 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <div className="mt-3.5 text-center">
                        <h3 className="font-display text-base font-bold tracking-tight text-[#141417] sm:text-lg">
                          {project.title}
                        </h3>
                        <p className="mt-0.5 font-sans text-[10px] font-medium text-[#52504c]">
                          {project.category} · {project.year}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>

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
                  Each case study pairs tactile materiality and Swiss typographic order with focused
                  interactive craft. Click any plate to inspect the full build.
                </p>
              </div>
            </div>
          )}

          {/* Remaining Cards Row */}
          <div className="mt-12 grid w-full max-w-[820px] grid-cols-1 justify-items-center gap-10 sm:grid-cols-2">
            {(filtered.length >= 2 ? filtered.slice(2) : filtered).map((project, idx) => {
              const tilt = POLAROID_TILTS[idx % POLAROID_TILTS.length];
              return (
                <Link
                  key={project.slug}
                  to={`/design/${project.slug}`}
                  data-cursor="CASE STUDY"
                  className="group relative w-full max-w-[330px] rounded-[2px] bg-[#f5f5f2] p-3.5 pb-6 shadow-[0_22px_48px_rgba(20,20,23,0.18)] transition-all duration-500 ease-out hover:z-30 hover:!rotate-0 hover:scale-[1.04]"
                  style={{ transform: `rotate(${tilt}deg)` }}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1a1a1f]">
                    <img
                      src={project.coverImage}
                      alt={project.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center bg-black/65 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="mt-3.5 text-center">
                    <h3 className="font-display text-base font-bold tracking-tight text-[#141417] sm:text-lg">
                      {project.title}
                    </h3>
                    <p className="mt-0.5 font-sans text-[10px] font-medium text-[#52504c]">
                      {project.category} · {project.year}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
