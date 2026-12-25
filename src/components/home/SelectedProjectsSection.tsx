import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { SmoothImage } from '../ui/SmoothImage';
import { isWebKitEngine } from '../../utils/browser';
import type { PhotoItem } from '../../types/portfolio';

const IS_WEBKIT = isWebKitEngine();

function DraggableAutoScrollRow({
  direction,
  speedPxPerSec = 36,
  children,
}: {
  direction: 'left' | 'right';
  speedPxPerSec?: number;
  children: ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const dragStateRef = useRef<{
    down: boolean;
    dragging: boolean;
    startX: number;
    startScrollLeft: number;
  }>({
    down: false,
    dragging: false,
    startX: 0,
    startScrollLeft: 0,
  });
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    // Initialize right-moving track near midpoint so it can scroll backward seamlessly
    if (direction === 'right' && el.scrollLeft === 0) {
      el.scrollLeft = Math.max(0, el.scrollWidth / 2);
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTime = performance.now();
    let isVisible = !IS_WEBKIT;
    let running = false;

    const step = (now: number) => {
      if (IS_WEBKIT && (!isVisible || document.hidden)) {
        running = false;
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const half = el.scrollWidth / 2;
      if (half > 0) {
        if (!pausedRef.current && !dragStateRef.current.down) {
          const delta = speedPxPerSec * dt * (direction === 'left' ? 1 : -1);
          el.scrollLeft += delta;
        }
        // Seamless loop wrap
        if (el.scrollLeft >= half) {
          el.scrollLeft -= half;
        } else if (el.scrollLeft <= 0 && direction === 'right') {
          el.scrollLeft += half;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    if (!IS_WEBKIT) {
      rafId = requestAnimationFrame(step);
      return () => cancelAnimationFrame(rafId);
    }

    const syncLoop = () => {
      if (isVisible && !document.hidden) {
        if (!running) {
          running = true;
          lastTime = performance.now();
          rafId = requestAnimationFrame(step);
        }
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        running = false;
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting);
        syncLoop();
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(el);
    document.addEventListener('visibilitychange', syncLoop);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [direction, speedPxPerSec]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      down: true,
      dragging: false,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.down) return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - st.startX;
    if (!st.dragging && Math.abs(dx) > 5) {
      st.dragging = true;
      suppressClickRef.current = true;
      el.setPointerCapture(e.pointerId);
    }
    if (st.dragging) {
      const half = el.scrollWidth / 2;
      let next = st.startScrollLeft - dx;
      if (half > 0) {
        if (next >= half) next -= half;
        else if (next < 0) next += half;
      }
      el.scrollLeft = next;
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.down) return;
    const el = scrollerRef.current;
    if (st.dragging && el && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    st.down = false;
    st.dragging = false;
  };

  // On Safari / WebKit, use GPU compositor-thread CSS transform marquee instead of
  // JS scrollLeft mutation every frame (eliminates main-thread scroll-tree thrashing).
  if (IS_WEBKIT) {
    return (
      <div className="marquee-row group/row w-full overflow-hidden select-none [contain:layout_paint]">
        <div
          className={`w-max ${direction === 'left' ? 'marquee-track-left' : 'marquee-track-right'}`}
          style={{ willChange: 'transform' }}
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollerRef}
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onTouchStart={() => {
        pausedRef.current = true;
      }}
      onTouchEnd={() => {
        pausedRef.current = false;
      }}
      onTouchCancel={() => {
        pausedRef.current = false;
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onClickCapture={(e) => {
        if (suppressClickRef.current) {
          e.preventDefault();
          e.stopPropagation();
          suppressClickRef.current = false;
        }
      }}
      onDragStart={(e) => e.preventDefault()}
      className="group/row w-full cursor-grab select-none overflow-x-auto active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {children}
    </div>
  );
}

interface MarqueeTile {
  id: string;
  src: string;
  alt: string;
  title: string;
  tag: string;
  to: string;
  aspectClass: string;
}

interface DivisionPortal {
  id: string;
  index: string;
  title: string;
  category: string;
  countLabel: string;
  summary: string;
  ctaLabel: string;
  to: string;
  image: string;
  imageAlt: string;
}

function pickBestFineArtLead(photos: PhotoItem[]): PhotoItem | undefined {
  if (photos.length === 0) return undefined;
  const preferred = photos.find((p) => {
    const text = `${p.category} ${p.title} ${p.description}`.toLowerCase();
    return (
      text.includes('portrait') ||
      text.includes('street') ||
      text.includes('monochrome') ||
      text.includes('editorial') ||
      text.includes('coastal') ||
      text.includes('fine')
    );
  });
  return preferred ?? photos[0];
}

export function SelectedProjectsSection() {
  const { site, southframePhotos, mininduPhotos, designMoodboards, designProjects } = usePortfolio();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [activeCardIdx, setActiveCardIdx] = useState(0);

  const handleDeckScroll = () => {
    const el = gridRef.current;
    if (!el || window.innerWidth >= 768) return;
    const step = el.clientWidth * 0.82 || 300;
    const idx = Math.round(el.scrollLeft / step);
    setActiveCardIdx(Math.max(0, Math.min(2, idx)));
  };

  const scrollToDeckCard = (idx: number) => {
    const el = gridRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      setActiveCardIdx(idx);
    }
  };

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Row 1: Live photography (custom Admin selection, or interleaved Southframes + Minindu Personal)
  const photoRow = useMemo<MarqueeTile[]>(() => {
    const customIds = site.contactSheetIds?.photoIds ?? [];
    if (customIds.length > 0) {
      const lookup = new Map<string, MarqueeTile>();
      southframePhotos.forEach((sf, i) => {
        const key = `sf-${sf.id}`;
        lookup.set(key, {
          id: key,
          src: sf.thumbSrc || sf.src,
          alt: sf.alt,
          title: sf.title,
          tag: 'Southframes',
          to: '/photography/southframe',
          aspectClass: i % 2 === 0 ? 'aspect-[4/3]' : 'aspect-[4/5]',
        });
      });
      mininduPhotos.forEach((mv, i) => {
        const key = `mv-${mv.id}`;
        lookup.set(key, {
          id: key,
          src: mv.thumbSrc || mv.src,
          alt: mv.alt,
          title: mv.title,
          tag: 'Personal Archive',
          to: '/photography/minindu',
          aspectClass: i % 2 === 0 ? 'aspect-[4/5]' : 'aspect-[4/3]',
        });
      });
      const picked = customIds
        .map((id) => lookup.get(id))
        .filter((t): t is MarqueeTile => Boolean(t));
      if (picked.length > 0) return picked;
    }

    const tiles: MarqueeTile[] = [];
    const maxLen = Math.max(southframePhotos.length, mininduPhotos.length);
    for (let i = 0; i < maxLen && tiles.length < 14; i++) {
      const sf = southframePhotos[i];
      if (sf) {
        tiles.push({
          id: `sf-${sf.id}`,
          src: sf.thumbSrc || sf.src,
          alt: sf.alt,
          title: sf.title,
          tag: 'Southframes',
          to: '/photography/southframe',
          aspectClass: i % 2 === 0 ? 'aspect-[4/3]' : 'aspect-[4/5]',
        });
      }
      const mv = mininduPhotos[i];
      if (mv && tiles.length < 14) {
        tiles.push({
          id: `mv-${mv.id}`,
          src: mv.thumbSrc || mv.src,
          alt: mv.alt,
          title: mv.title,
          tag: 'Personal Archive',
          to: '/photography/minindu',
          aspectClass: i % 2 === 0 ? 'aspect-[4/5]' : 'aspect-[4/3]',
        });
      }
    }
    return tiles;
  }, [site.contactSheetIds?.photoIds, southframePhotos, mininduPhotos]);

  // Row 2: Live design works (custom Admin selection, or newest design moodboards)
  const designRow = useMemo<MarqueeTile[]>(() => {
    const toDesignTile = (item: (typeof designMoodboards)[number]): MarqueeTile => ({
      id: `dw-${item.id}`,
      src: item.thumbSrc || item.src,
      alt: item.alt,
      title: item.title,
      tag: item.categoryLabel,
      to: '/design',
      aspectClass:
        item.category === 'flyers'
          ? 'aspect-[4/5]'
          : item.category === 'logos'
            ? 'aspect-square'
            : 'aspect-[4/3]',
    });

    const customIds = site.contactSheetIds?.designIds ?? [];
    if (customIds.length > 0) {
      const byId = new Map(designMoodboards.map((item) => [item.id, item]));
      const picked = customIds
        .map((id) => byId.get(id))
        .filter((item): item is (typeof designMoodboards)[number] => Boolean(item))
        .map(toDesignTile);
      if (picked.length > 0) return picked;
    }

    return designMoodboards.slice(0, 14).map(toDesignTile);
  }, [site.contactSheetIds?.designIds, designMoodboards]);

  // Three Core Creative Divisions (equal visual hierarchy, zero redundancy)
  const portals = useMemo<DivisionPortal[]>(() => {
    const dwLead = designMoodboards[0];
    const dpLead = designProjects[0];
    const sfLead = southframePhotos[0];
    const mvLead = pickBestFineArtLead(mininduPhotos);

    const items: DivisionPortal[] = [];

    const designCover =
      site.divisionCovers?.design || dwLead?.thumbSrc || dwLead?.src || dpLead?.coverImage || '';
    if (designCover || dwLead || dpLead) {
      const count = designMoodboards.length + designProjects.length;
      items.push({
        id: 'design-archive',
        index: '01',
        title: 'Design Archive',
        category: 'Visual Design · Manipulation · Identity',
        countLabel: `${count} ${count === 1 ? 'Work' : 'Works'}`,
        summary:
          'Photo manipulations, event posters, brand marks, and campaign visuals built for bold contrast.',
        ctaLabel: 'Enter Design Archive',
        to: '/design',
        image: designCover,
        imageAlt: dwLead?.alt || dpLead?.title || 'Design Archive showcase',
      });
    }

    const sfCover = site.divisionCovers?.southframe || (sfLead ? sfLead.thumbSrc || sfLead.src : '');
    if (sfCover) {
      const studioLabel =
        site.studioName && site.studioName.trim().toLowerCase() !== 'southframe'
          ? site.studioName
          : 'Southframes';
      items.push({
        id: 'southframe-studio',
        index: '02',
        title: `${studioLabel} Studio`,
        category: 'Commercial · Events · Architecture',
        countLabel: `${southframePhotos.length} ${southframePhotos.length === 1 ? 'Frame' : 'Frames'}`,
        summary:
          'Commercial campaigns, hospitality spaces, and live event coverage directed for modern brands.',
        ctaLabel: `Enter ${studioLabel}`,
        to: '/photography/southframe',
        image: sfCover,
        imageAlt: sfLead?.alt || `${studioLabel} Studio showcase`,
      });
    }

    const mvCover = site.divisionCovers?.minindu || (mvLead ? mvLead.thumbSrc || mvLead.src : '');
    if (mvCover) {
      items.push({
        id: 'minindu-personal-archive',
        index: '03',
        title: site.personalPhotoName || 'Minindu Photography',
        category: 'Editorial · Portraiture · Personal Studies',
        countLabel: `${mininduPhotos.length} ${mininduPhotos.length === 1 ? 'Frame' : 'Frames'}`,
        summary:
          'Personal portraiture, atmospheric moments, and visual stories captured in natural light across Sri Lanka.',
        ctaLabel: 'Enter Personal Archive',
        to: '/photography/minindu',
        image: mvCover,
        imageAlt: mvLead?.alt || 'Minindu Vithanage Photography showcase',
      });
    }

    return items;
  }, [
    designMoodboards,
    designProjects,
    southframePhotos,
    mininduPhotos,
    site.studioName,
    site.personalPhotoName,
    site.divisionCovers,
  ]);

  const repeatForMarquee = (tiles: MarqueeTile[]): MarqueeTile[] => {
    if (tiles.length === 0) return [];
    const base = tiles.length < 6 ? [...tiles, ...tiles] : tiles;
    return [...base, ...base];
  };

  const photoLoop = repeatForMarquee(photoRow);
  const designLoop = repeatForMarquee(designRow);

  return (
    <section
      id="projects"
      className="webkit-no-heavy-blur webkit-archive-bg relative overflow-hidden border-t-[3px] border-[#D12424] py-20 text-[var(--text-primary)] backdrop-blur-[6px] transition-colors duration-300 lg:py-28"
      style={{ backgroundColor: 'var(--bg-archive)' }}
    >
      {/* Section Header */}
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="flex flex-col justify-between gap-5 border-b-[1.5px] border-[var(--border-rule)] pb-7 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex items-center gap-2 border border-[var(--border-rule)] bg-[var(--bg-primary)] px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--text-primary)]">
              <span className="h-1.5 w-1.5 bg-[#D12424]" />
              02 · Selected Work · Three Divisions
            </span>
            <h2 className="mt-3 text-[clamp(2.25rem,6vw,5.25rem)] font-medium leading-[0.94] tracking-[-0.03em] text-[var(--text-primary)]">
              Selected Work<span className="text-[var(--accent-primary)]">.</span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
            Three distinct creative worlds: visual design and manipulation, commercial production at{' '}
            {site.studioName || 'Southframes'}, and personal photography.
          </p>
        </div>

        {/* 3-Pillar Interactive Division Portals (Horizontal Scroll-Snap Deck on Mobile, 3-Col Grid on Desktop) */}
        <div
          ref={gridRef}
          onScroll={handleDeckScroll}
          className="-mx-6 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 md:pb-0 lg:mt-12"
        >
          {portals.map((portal, idx) => (
            <Link
              key={portal.id}
              to={portal.to}
              data-cursor="ENTER"
              style={{ transitionDelay: `${idx * 90}ms` }}
              className={`group flex w-[84vw] max-w-[330px] shrink-0 snap-center flex-col border border-[var(--border-rule)] bg-[var(--bg-card)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--accent-primary)] md:w-auto md:max-w-none md:shrink ${
                inView ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0D0D0B] md:aspect-[4/5]">
                <SmoothImage
                  src={portal.image}
                  alt={portal.imageAlt}
                  loading={IS_WEBKIT ? 'eager' : undefined}
                  className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-65" />

                {/* Top Overlay Badges */}
                <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
                  <span className="bg-[#0A0A0A]/85 px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-white backdrop-blur-sm">
                    {portal.index}
                  </span>
                  <span className="border border-white/20 bg-[#0A0A0A]/75 px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-white/90 backdrop-blur-sm">
                    {portal.countLabel}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--accent-primary)]">
                    {portal.category}
                  </span>
                  <h3 className="mt-2 text-2xl font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                    {portal.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {portal.summary}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-rule)] pt-4 font-archivo text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                  <span>{portal.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Mobile Scroll-Snap Deck Progress Indicator */}
        {portals.length > 1 && (
          <div className="mt-4 flex items-center justify-between md:hidden">
            <div className="flex items-center gap-1.5">
              {portals.map((p, idx) => (
                <button
                  key={`dot-${p.id}`}
                  type="button"
                  aria-label={`View ${p.title}`}
                  onClick={() => scrollToDeckCard(idx)}
                  className={`h-1.5 transition-all duration-300 ${
                    activeCardIdx === idx
                      ? 'w-7 bg-[#D12424]'
                      : 'w-2.5 bg-[var(--border-medium)]'
                  }`}
                />
              ))}
            </div>
            <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--text-secondary)]">
              Swipe · {String(activeCardIdx + 1).padStart(2, '0')} / {String(portals.length).padStart(2, '0')}
            </span>
          </div>
        )}
      </div>

      {/* Live Contact Sheet: Opposing Horizontal Filmstrip Marquee */}
      {(photoLoop.length > 0 || designLoop.length > 0) && (
        <div className="mt-12 border-t border-[var(--border-rule)] pt-10 lg:mt-20 lg:pt-14">
          <div className="mx-auto mb-6 flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-6 sm:px-10 lg:px-16">
            <span className="paren-label text-[var(--text-secondary)]">
              Live Contact Sheet · Recent Frames &amp; Visuals
            </span>
            <span className="hidden font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)] sm:inline">
              Drag or Scroll · Click to Open
            </span>
            <span className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)] sm:hidden">
              Swipe or tap any frame
            </span>
          </div>

          <div className="space-y-4">
            {/* Row 1: Photography (Auto-scrolls Left + Draggable/Swipeable) */}
            {photoLoop.length > 0 && (
              <DraggableAutoScrollRow direction="left" speedPxPerSec={38}>
                <div className="flex w-max items-end gap-3.5 px-2">
                  {photoLoop.map((tile, idx) => (
                    <Link
                      key={`${tile.id}-${idx}`}
                      to={tile.to}
                      data-cursor="OPEN"
                      className="group relative block h-[180px] w-auto shrink-0 overflow-hidden bg-[#0D0D0B] sm:h-[220px] lg:h-[250px]"
                    >
                      <div className={`${tile.aspectClass} h-full`}>
                        <SmoothImage
                          src={tile.src}
                          alt={tile.alt}
                          loading={IS_WEBKIT ? 'eager' : undefined}
                          draggable={false}
                          className="h-full w-full object-cover object-top transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:grayscale group-hover/row:brightness-[0.82] group-hover:!grayscale-0 group-hover:!brightness-100 group-hover:scale-[1.05]"
                        />
                      </div>
                      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <span className="font-archivo text-[9px] font-medium tracking-[0.1em] uppercase text-[#FF6B6B]">
                          {tile.tag}
                        </span>
                        <span className="mt-0.5 truncate text-xs font-medium text-white">
                          {tile.title}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </DraggableAutoScrollRow>
            )}

            {/* Row 2: Design Works (Auto-scrolls Right + Draggable/Swipeable) */}
            {designLoop.length > 0 && (
              <DraggableAutoScrollRow direction="right" speedPxPerSec={34}>
                <div className="flex w-max items-start gap-3.5 px-2">
                  {designLoop.map((tile, idx) => (
                    <Link
                      key={`${tile.id}-${idx}`}
                      to={tile.to}
                      data-cursor="OPEN"
                      className="group relative block h-[165px] w-auto shrink-0 overflow-hidden bg-[#1A1A18] sm:h-[205px] lg:h-[235px]"
                    >
                      <div className={`${tile.aspectClass} h-full`}>
                        <SmoothImage
                          src={tile.src}
                          alt={tile.alt}
                          loading={IS_WEBKIT ? 'eager' : undefined}
                          draggable={false}
                          className="h-full w-full object-cover transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:grayscale group-hover/row:brightness-[0.82] group-hover:!grayscale-0 group-hover:!brightness-100 group-hover:scale-[1.05]"
                        />
                      </div>
                      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <span className="font-archivo text-[9px] font-medium tracking-[0.1em] uppercase text-white/80">
                          {tile.tag}
                        </span>
                        <span className="mt-0.5 truncate text-xs font-medium text-white">
                          {tile.title}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </DraggableAutoScrollRow>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
