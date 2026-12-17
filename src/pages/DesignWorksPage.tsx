import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import {
  DESIGN_MOODBOARD_ITEMS,
  MOODBOARD_GROUPS,
  type DesignMoodboardCategory,
  type MoodboardItem,
} from '../data/designMoodboards';
import { DESIGN_PROJECTS } from '../data/design';

type FilterTab = 'all' | DesignMoodboardCategory;

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All Moodboards' },
  { id: 'manipulations', label: 'Photo Manipulations' },
  { id: 'flyers', label: 'Flyers & Posters' },
  { id: 'logos', label: 'Logos & Identities' },
];

export function DesignWorksPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const visibleGroups =
    activeTab === 'all'
      ? MOODBOARD_GROUPS
      : MOODBOARD_GROUPS.filter((group) => group.id === activeTab);

  const visibleItems =
    activeTab === 'all'
      ? DESIGN_MOODBOARD_ITEMS
      : DESIGN_MOODBOARD_ITEMS.filter((item) => item.category === activeTab);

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

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] pt-28 pb-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Back link */}
        <Link
          to="/#design"
          data-cursor="BACK"
          className="inline-flex min-h-[44px] items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-bright)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Design Practice
        </Link>

        {/* Page Header */}
        <header className="mt-8 border-b border-[var(--border-subtle)] pb-10">
          <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--accent-bright)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-bright)]" />
            <span>DESIGN WORKS · MOODBOARD ARCHIVE</span>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-display text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-6xl">
                Manipulations, Flyers &amp; Logos.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                Curated visual moodboards bringing together photo manipulations, promotional flyers,
                and brand identity marks crafted across Photoshop and Illustrator.
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    data-cursor="FILTER"
                    className={`min-h-[44px] shrink-0 border px-3.5 py-2 font-mono text-[10px] tracking-[0.18em] uppercase transition-colors ${
                      isActive
                        ? 'border-[var(--accent-bright)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-medium)] bg-white/70 text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Moodboard Sections */}
        <div className="mt-14 space-y-20">
          {visibleGroups.map((group) => {
            const items = DESIGN_MOODBOARD_ITEMS.filter((i) => i.category === group.id);
            return (
              <section key={group.id} aria-labelledby={`board-${group.id}`}>
                {/* Moodboard Header Bar */}
                <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
                      {group.index}
                    </span>
                    <h2
                      id={`board-${group.id}`}
                      className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
                    >
                      {group.title}
                    </h2>
                    <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
                      {group.subtitle}
                    </p>
                  </div>

                  {/* Board Palette Swatches */}
                  <div className="flex items-center gap-2">
                    <span className="mr-1 font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                      Palette
                    </span>
                    {group.palette.map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="h-5 w-5 rounded-full border border-black/15 shadow-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Pinned Studio Moodboard Grid */}
                <div className="grid grid-cols-1 gap-6 border border-[var(--border-medium)] bg-[#ececea]/80 p-4 shadow-inner sm:p-6 md:grid-cols-12">
                  {items.map((item, idx) => {
                    const colSpan =
                      item.aspect === 'landscape'
                        ? 'md:col-span-6'
                        : item.aspect === 'portrait'
                        ? 'md:col-span-3'
                        : 'md:col-span-3';

                    const aspectClass =
                      item.aspect === 'landscape'
                        ? 'aspect-[16/10]'
                        : item.aspect === 'portrait'
                        ? 'aspect-[3/4]'
                        : 'aspect-square';

                    return (
                      <article
                        key={item.id}
                        className={`${colSpan} group flex flex-col justify-between border border-[var(--border-medium)] bg-white p-3 shadow-[0_14px_34px_rgba(20,20,23,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent-primary)]`}
                      >
                        <div>
                          {/* Pin header */}
                          <div className="mb-2.5 flex items-center justify-between font-mono text-[9px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
                            <span>
                              PIN {String(idx + 1).padStart(2, '0')} · {item.year}
                            </span>
                            <div className="flex items-center gap-1">
                              {item.swatches.map((hex) => (
                                <span
                                  key={hex}
                                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>

                          {/* Artwork Frame */}
                          <button
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            data-cursor="INSPECT"
                            className={`relative block w-full overflow-hidden bg-[#141417] ${aspectClass}`}
                          >
                            <img
                              src={item.src}
                              alt={item.alt}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                            />
                            <span className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center bg-black/65 text-white opacity-85 backdrop-blur-sm transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100">
                              <Maximize2 className="h-3.5 w-3.5" />
                            </span>
                          </button>

                          <h3 className="mt-3 font-display text-base font-semibold text-[var(--text-primary)]">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {item.notes}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                          <span className="font-mono text-[9px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                            {item.tools}
                          </span>
                          {item.caseStudySlug ? (
                            <Link
                              to={`/design/${item.caseStudySlug}`}
                              data-cursor="OPEN"
                              className="-my-2 -mr-2 inline-flex min-h-[44px] items-center gap-1 px-2 font-mono text-[9px] tracking-[0.16em] uppercase text-[var(--accent-bright)] hover:underline"
                            >
                              Case Study <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedId(item.id)}
                              className="-my-2 -mr-2 inline-flex min-h-[44px] items-center gap-1 px-2 font-mono text-[9px] tracking-[0.16em] uppercase text-[var(--text-primary)] hover:text-[var(--accent-bright)]"
                            >
                              Inspect <ArrowUpRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Full Case Studies Quick Index */}
        <section className="mt-20 border-t border-[var(--border-subtle)] pt-12">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
                FEATURED CASE STUDIES
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
                Deep-Dive Design Systems
              </h2>
            </div>
            <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
              {DESIGN_PROJECTS.length} ARCHIVED PROJECTS
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DESIGN_PROJECTS.map((proj) => (
              <Link
                key={proj.slug}
                to={`/design/${proj.slug}`}
                data-cursor="OPEN"
                className="group flex flex-col justify-between border border-[var(--border-medium)] bg-white/80 p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--accent-primary)]"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--accent-bright)]">
                    <span>
                      {proj.index} · {proj.category}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[var(--text-primary)]">
                    {proj.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{proj.subtitle}</p>
                </div>
                <div className="mt-4 border-t border-[var(--border-subtle)] pt-2.5 font-mono text-[9px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                  {proj.client} · {proj.year}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Moodboard Inspection Lightbox */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          data-lenis-prevent
          className="fixed inset-0 z-[80] flex flex-col justify-between overscroll-contain bg-[#08080a]/96 text-[#f2efe9] backdrop-blur-xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 sm:px-8 sm:py-4">
            <div className="flex min-w-0 items-center gap-2.5 font-mono text-[10px] tracking-[0.18em] uppercase sm:gap-3 sm:tracking-[0.22em]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff6b7d]" />
              <span className="shrink-0 text-[#ff6b7d]">{selectedItem.categoryLabel}</span>
              <span className="shrink-0 text-white/35">·</span>
              <span className="truncate text-[#f2efe9]">{selectedItem.title}</span>
            </div>

            <button
              type="button"
              onClick={() => setSelectedId(null)}
              data-cursor="CLOSE"
              aria-label="Close inspection"
              className="flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1.5 border border-white/30 bg-white/10 px-3 font-mono text-[10px] tracking-[0.18em] uppercase text-white transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-4 sm:px-16"
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartXRef.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
              const dx = endX - touchStartXRef.current;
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
            <button
              type="button"
              onClick={() =>
                setSelectedId(
                  visibleItems[(selectedIndex - 1 + visibleItems.length) % visibleItems.length].id
                )
              }
              aria-label="Previous design piece"
              className="absolute left-6 z-20 hidden h-11 w-11 items-center justify-center border border-white/25 bg-black/50 text-white backdrop-blur-md transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <img
              src={selectedItem.src}
              alt={selectedItem.alt}
              className="max-h-[66vh] max-w-full border border-white/15 object-contain shadow-2xl sm:max-w-[82vw]"
            />

            <button
              type="button"
              onClick={() =>
                setSelectedId(visibleItems[(selectedIndex + 1) % visibleItems.length].id)
              }
              aria-label="Next design piece"
              className="absolute right-6 z-20 hidden h-11 w-11 items-center justify-center border border-white/25 bg-black/50 text-white backdrop-blur-md transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="border-t border-white/15 bg-black/40 px-4 py-3.5 sm:px-8 sm:py-4">
            <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
              <div>
                <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-white/65">
                  {selectedItem.tools} · {selectedItem.year}
                </div>
                <p className="mt-1 max-w-2xl text-xs text-white/85 sm:text-sm">
                  {selectedItem.notes}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 sm:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedId(
                        visibleItems[(selectedIndex - 1 + visibleItems.length) % visibleItems.length].id
                      )
                    }
                    aria-label="Previous design piece"
                    className="flex h-11 w-11 items-center justify-center border border-white/25 bg-white/10 text-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <span className="font-mono text-[10px] tracking-[0.18em] text-white/75">
                    {String(selectedIndex + 1).padStart(2, '0')} / {String(visibleItems.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedId(visibleItems[(selectedIndex + 1) % visibleItems.length].id)
                    }
                    aria-label="Next design piece"
                    className="flex h-11 w-11 items-center justify-center border border-white/25 bg-white/10 text-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>

                {selectedItem.caseStudySlug && (
                  <Link
                    to={`/design/${selectedItem.caseStudySlug}`}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 border border-white/30 bg-white/10 px-4 py-2.5 font-mono text-[10px] tracking-[0.18em] uppercase text-white transition-colors hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)]"
                  >
                    Full Case Study <ArrowUpRight className="h-3.5 w-3.5" />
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
