import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import {
  MOODBOARD_GROUPS,
  type DesignMoodboardCategory,
  type MoodboardItem,
} from '../data/designMoodboards';
import { usePortfolio } from '../context/PortfolioContext';
import {
  extractPaletteFromUrl,
  isDefaultFallbackSwatches,
  mergeDistinctSwatches,
} from '../utils/extractPalette';

type FilterTab = 'all' | DesignMoodboardCategory;

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All Works' },
  { id: 'manipulations', label: 'Photo Manipulations' },
  { id: 'flyers', label: 'Flyers & Posters' },
  { id: 'logos', label: 'Logos & Identities' },
];

export function DesignWorksPage() {
  const { designMoodboards, designProjects } = usePortfolio();
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [extractedPalettes, setExtractedPalettes] = useState<Record<string, string[]>>({});
  const touchStartXRef = useRef<number | null>(null);

  // Extract dominant palettes dynamically for any existing items that still have default placeholder swatches
  useEffect(() => {
    let cancelled = false;
    const targets = designMoodboards.filter(
      (item) => isDefaultFallbackSwatches(item.swatches) && !extractedPalettes[item.id]
    );
    if (targets.length === 0) return;

    void Promise.all(
      targets.map(async (item) => {
        const colors = await extractPaletteFromUrl(item.thumbSrc || item.src, 4);
        return { id: item.id, colors };
      })
    ).then((results) => {
      if (cancelled) return;
      const updates: Record<string, string[]> = {};
      for (const { id, colors } of results) {
        if (colors.length > 0) updates[id] = colors;
      }
      if (Object.keys(updates).length > 0) {
        setExtractedPalettes((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [designMoodboards, extractedPalettes]);

  const nonEmptyGroups = useMemo(
    () =>
      MOODBOARD_GROUPS.filter((group) =>
        designMoodboards.some((item) => item.category === group.id)
      ),
    [designMoodboards]
  );

  const visibleTabs = useMemo(
    () =>
      FILTER_TABS.filter(
        (tab) => tab.id === 'all' || nonEmptyGroups.some((group) => group.id === tab.id)
      ),
    [nonEmptyGroups]
  );

  useEffect(() => {
    if (activeTab !== 'all' && !nonEmptyGroups.some((g) => g.id === activeTab)) {
      setActiveTab('all');
    }
  }, [activeTab, nonEmptyGroups]);

  const visibleGroups =
    activeTab === 'all'
      ? nonEmptyGroups
      : nonEmptyGroups.filter((group) => group.id === activeTab);

  const getItemSwatches = (item: MoodboardItem): string[] => {
    if (extractedPalettes[item.id]?.length) return extractedPalettes[item.id];
    return item.swatches;
  };

  const visibleItems =
    activeTab === 'all'
      ? designMoodboards
      : designMoodboards.filter((item) => item.category === activeTab);

  useEffect(() => {
    setSelectedId(null);
  }, [activeTab]);

  const selectedIndex = selectedId ? visibleItems.findIndex((i) => i.id === selectedId) : -1;
  const selectedItem: MoodboardItem | null =
    selectedIndex >= 0 ? visibleItems[selectedIndex] : null;

  useEffect(() => {
    if (!selectedItem) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
      if (e.key === 'ArrowRight') {
        setSelectedId(visibleItems[(selectedIndex + 1) % visibleItems.length].id);
      }
      if (e.key === 'ArrowLeft') {
        setSelectedId(
          visibleItems[(selectedIndex - 1 + visibleItems.length) % visibleItems.length].id
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedItem, selectedIndex, visibleItems]);

  const aspectClassFor = (category: DesignMoodboardCategory) => {
    if (category === 'flyers') return 'aspect-[4/5]';
    if (category === 'logos') return 'aspect-square';
    return 'aspect-[4/3]';
  };

  return (
    <main className="min-h-screen bg-[#EFEEEB] pt-24 pb-24 text-[#0A0A0A]">
      {/* Page Header */}
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#CCC9C4] pb-5">
          <Link
            to="/#design"
            data-cursor="BACK"
            className="inline-flex min-h-[44px] items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#6B6862] transition-colors hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>
          <span className="paren-label text-[var(--accent-primary)]">
            {visibleItems.length} Curated Works
          </span>
        </div>

        <header className="pt-10 pb-10">
          <span className="paren-label text-[#6B6862]">Design Works · Organized Archive</span>
          <div className="mt-4 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <h1
                className="text-[clamp(2.5rem,6.4vw,5.75rem)] font-medium leading-[0.92] tracking-[-0.03em] text-[#0A0A0A]"
                style={{ fontFamily: 'var(--font-space)' }}
              >
                Manipulations,<br />Flyers &amp; Logos.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#6B6862] sm:text-base">
                Clean, organized visual boards separated by discipline. Inspect photo manipulations,
                event posters, and brand identity marks together or filter by craft.
              </p>
            </div>

            {/* Sharp 0px Filter Tabs */}
            <div className="flex flex-wrap gap-2">
              {visibleTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    data-cursor="FILTER"
                    className={`min-h-[42px] shrink-0 border px-4 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase transition-colors ${
                      isActive
                        ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                        : 'border-[#B8B5B0] bg-transparent text-[#0A0A0A] hover:border-[#0A0A0A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </header>
      </div>

      {/* Organized Full-Width Moodboard Sections (No crooked Polaroids, zero clutter) */}
      <div className="space-y-20">
        {visibleGroups.map((group, visibleIdx) => {
          const items = designMoodboards.filter((i) => i.category === group.id);
          if (items.length === 0) return null;
          const aspectClass = aspectClassFor(group.id);
          const dynamicBoardPalette = mergeDistinctSwatches(
            items.map((item) => getItemSwatches(item)),
            4
          );
          const displayPalette =
            dynamicBoardPalette.length > 0 ? dynamicBoardPalette : group.palette;

          return (
            <section key={group.id} aria-labelledby={`board-${group.id}`} className="w-full">
              {/* Board Header Bar inside container */}
              <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
                <div className="flex flex-col justify-between gap-4 border-t-[1.5px] border-[#CCC9C4] pt-6 pb-6 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="paren-label text-[var(--accent-primary)]">
                        BOARD {String(visibleIdx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                        {items.length} {items.length === 1 ? 'Piece' : 'Pieces'}
                      </span>
                    </div>
                    <h2
                      id={`board-${group.id}`}
                      className="mt-2 text-[clamp(1.75rem,3.6vw,3rem)] font-medium leading-[1] tracking-[-0.025em] text-[#0A0A0A]"
                      style={{ fontFamily: 'var(--font-space)' }}
                    >
                      {group.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#6B6862]">{group.subtitle}</p>
                  </div>

                  {/* Sharp 0px Palette Swatches (Extracted from board images) */}
                  <div className="flex items-center gap-1.5">
                    <span className="mr-1.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Palette
                    </span>
                    {displayPalette.map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="h-5 w-6 border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Seamless Edge-to-Edge Rectilinear Contact Sheet */}
              <div className="grid w-full grid-cols-1 gap-0 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(item.id);
                      }
                    }}
                    data-cursor="INSPECT"
                    className={`group relative w-full cursor-pointer overflow-hidden active:scale-[0.99] ${
                      group.id === 'logos'
                        ? 'border border-[#CCC9C4]/50 bg-[#FFFFFF]'
                        : 'bg-[#0D0D0B]'
                    }`}
                  >
                    <div className={`${aspectClass} w-full overflow-hidden`}>
                      <img
                        src={item.thumbSrc || item.src}
                        alt={item.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </div>

                    {/* Clean hover info scrim */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-black/15 to-transparent p-4 opacity-100 transition-opacity duration-300 sm:p-5 sm:opacity-0 sm:group-hover:opacity-100">
                      <div className="flex items-end justify-between gap-3 text-white">
                        <div className="min-w-0">
                          <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-white/75">
                            {item.categoryLabel} · {item.year}
                          </div>
                          <h3 className="mt-1 truncate text-base font-medium leading-tight">
                            {item.title}
                          </h3>
                          <div className="mt-0.5 truncate text-xs text-white/70">{item.tools}</div>
                        </div>
                        <Maximize2 className="h-4 w-4 shrink-0 text-white" />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Ruled Case Studies Directory (Pamidor Selected Projects Style) */}
      <section className="mx-auto mt-24 max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="mb-8 flex items-end justify-between border-b-[1.5px] border-[#CCC9C4] pb-6">
          <div>
            <span className="paren-label text-[var(--accent-primary)]">Full Case Studies</span>
            <h2
              className="mt-2 text-[clamp(1.75rem,3.6vw,3rem)] font-medium leading-[1] tracking-[-0.025em] text-[#0A0A0A]"
              style={{ fontFamily: 'var(--font-space)' }}
            >
              Deep Dives
            </h2>
          </div>
        </div>

        {designProjects.length === 0 ? (
          <div className="border-[1.5px] border-dashed border-[#B8B5B0] bg-[#FFFFFF]/60 px-6 py-14 text-center">
            <span className="font-archivo text-[11px] font-medium tracking-[0.12em] uppercase text-[#6B6862]">
              No Case Studies Yet
            </span>
            <p className="mt-2 text-sm text-[#6B6862]">
              Full design deep dives will appear here once published.
            </p>
          </div>
        ) : (
          <div className="divide-y-[1.5px] divide-[#CCC9C4] border-b-[1.5px] border-[#CCC9C4]">
            {designProjects.map((project) => (
              <Link
                key={project.slug}
                to={`/design/${project.slug}`}
                data-cursor="OPEN"
                className="group flex flex-col justify-between gap-4 py-6 transition-colors sm:flex-row sm:items-center lg:py-8"
              >
                <div className="flex flex-wrap items-baseline gap-4">
                  <span className="font-archivo text-xs font-medium tracking-[0.08em] text-[var(--accent-primary)]">
                    {project.index}
                  </span>
                  <h3 className="text-[clamp(1.5rem,3vw,2.5rem)] font-medium leading-none tracking-[-0.02em] text-[#0A0A0A] transition-colors group-hover:text-[var(--accent-primary)]">
                    {project.title}
                  </h3>
                  <span className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    {project.category} · {project.year}
                  </span>
                </div>
                <span className="inline-flex items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#0A0A0A] transition-colors group-hover:text-[var(--accent-primary)]">
                  View Study
                  <ArrowRight className="pamidor-arrow h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Sharp Night Full-Screen Inspector Lightbox */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedItem.title} design inspection`}
          data-lenis-prevent
          data-cursor-invert="true"
          className="fixed inset-0 z-[80] flex flex-col justify-between bg-[#0D0D0B]/98 text-[#EFEEEB] backdrop-blur-xl"
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? touchStartXRef.current) - touchStartXRef.current;
            touchStartXRef.current = null;
            if (Math.abs(dx) < 45) return;
            if (dx < 0) {
              setSelectedId(visibleItems[(selectedIndex + 1) % visibleItems.length].id);
            } else {
              setSelectedId(
                visibleItems[(selectedIndex - 1 + visibleItems.length) % visibleItems.length].id
              );
            }
          }}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between border-b border-white/15 px-5 py-4 sm:px-8">
            <div className="flex items-center gap-3 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase">
              <span className="text-[var(--accent-primary)]">{selectedItem.categoryLabel}</span>
              <span className="text-white/30">·</span>
              <span className="text-white/75">
                {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                {String(visibleItems.length).padStart(2, '0')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Close inspector"
              className="flex h-10 items-center gap-2 border border-white/25 px-3.5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-white transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)]"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>

          {/* Main Image Stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-6 sm:px-16">
            <button
              type="button"
              onClick={() =>
                setSelectedId(
                  visibleItems[(selectedIndex - 1 + visibleItems.length) % visibleItems.length].id
                )
              }
              aria-label="Previous work"
              className="absolute left-6 hidden h-11 w-11 items-center justify-center border border-white/20 text-white transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <img
              src={selectedItem.src}
              alt={selectedItem.alt}
              className="max-h-[68vh] max-w-full object-contain shadow-2xl sm:max-w-[80vw]"
            />

            <button
              type="button"
              onClick={() =>
                setSelectedId(visibleItems[(selectedIndex + 1) % visibleItems.length].id)
              }
              aria-label="Next work"
              className="absolute right-6 hidden h-11 w-11 items-center justify-center border border-white/20 text-white transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Bottom Metadata Strip */}
          <div className="border-t border-white/15 bg-[#0D0D0B] px-5 py-4 sm:px-8">
            <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="max-w-2xl">
                <h3 className="text-lg font-medium text-white sm:text-xl">{selectedItem.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#BFBAB2] sm:text-sm">
                  {selectedItem.notes}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <div className="font-archivo text-[11px] font-medium tracking-[0.06em] uppercase text-[#9E9991]">
                  <div>{selectedItem.tools}</div>
                  <div className="mt-0.5 text-white">{selectedItem.year}</div>
                </div>
                <div className="flex items-center gap-1">
                  {getItemSwatches(selectedItem).map((hex) => (
                    <span
                      key={hex}
                      title={hex}
                      className="h-5 w-5 border border-white/20"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                {selectedItem.caseStudySlug && (
                  <Link
                    to={`/design/${selectedItem.caseStudySlug}`}
                    onClick={() => setSelectedId(null)}
                    className="btn-pamidor-light !py-2 !text-xs"
                  >
                    <span>Case Study</span>
                    <ArrowRight className="pamidor-arrow h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
