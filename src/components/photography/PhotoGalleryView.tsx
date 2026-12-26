import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, stagger } from 'animejs';
import { ArrowLeft, ArrowUpRight, FolderOpen, Grid3X3, Maximize2 } from 'lucide-react';
import type { PhotoItem, PhotographyDivision } from '../../types/portfolio';
import { usePortfolio } from '../../context/PortfolioContext';
import { useTheme } from '../../context/ThemeContext';
import { assetUrl } from '../../utils/assetPath';
import { SmoothImage } from '../ui/SmoothImage';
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

const GRID_BATCH_SIZE = 12;

function getDesktopColCount(width: number): number {
  if (width >= 1280) return 4;
  if (width >= 1024) return 3;
  return 2;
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
  const { albums, isLoading } = usePortfolio();
  const { theme } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'albums'>('grid');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(GRID_BATCH_SIZE);
  const [isMobileGrid, setIsMobileGrid] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [desktopCols, setDesktopCols] = useState(() =>
    typeof window === 'undefined' ? 3 : getDesktopColCount(window.innerWidth)
  );
  const gridRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 640;
      setIsMobileGrid((prev) => (prev === mobile ? prev : mobile));
      const next = getDesktopColCount(window.innerWidth);
      setDesktopCols((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const divisionAlbums = useMemo(
    () => albums.filter((a) => a.division === division),
    [albums, division]
  );

  const activeAlbum = useMemo(
    () => (selectedAlbumId ? divisionAlbums.find((a) => a.id === selectedAlbumId) ?? null : null),
    [divisionAlbums, selectedAlbumId]
  );

  const albumScopedPhotos = useMemo(
    () => (activeAlbum ? photos.filter((p) => p.albumId === activeAlbum.id) : photos),
    [activeAlbum, photos]
  );

  const dynamicCategories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const p of albumScopedPhotos) {
      const trimmed = p.category?.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) seen.set(key, trimmed);
    }
    if (seen.size === 0) return ['All'];
    return ['All', ...Array.from(seen.values())];
  }, [albumScopedPhotos]);

  useEffect(() => {
    setSelectedAlbumId(null);
    setSelectedCategory('All');
    setViewMode('grid');
    setLightboxIndex(null);
  }, [division]);

  useEffect(() => {
    if (
      selectedCategory !== 'All' &&
      !dynamicCategories.some((c) => c.toLowerCase() === selectedCategory.toLowerCase())
    ) {
      setSelectedCategory('All');
    }
  }, [dynamicCategories, selectedCategory]);

  const categoryFilteredPhotos = useMemo(
    () =>
      selectedCategory === 'All'
        ? photos
        : photos.filter(
            (p) => p.category.trim().toLowerCase() === selectedCategory.toLowerCase()
          ),
    [photos, selectedCategory]
  );

  const visibleAlbums = useMemo(() => {
    if (selectedCategory === 'All') return divisionAlbums;
    return divisionAlbums.filter((album) =>
      categoryFilteredPhotos.some((p) => p.albumId === album.id)
    );
  }, [divisionAlbums, categoryFilteredPhotos, selectedCategory]);

  const filtered = useMemo(
    () =>
      activeAlbum
        ? categoryFilteredPhotos.filter((p) => p.albumId === activeAlbum.id)
        : categoryFilteredPhotos,
    [activeAlbum, categoryFilteredPhotos]
  );

  useEffect(() => {
    setLightboxIndex(null);
    setVisibleCount(GRID_BATCH_SIZE);
  }, [selectedCategory, selectedAlbumId, division, viewMode]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || viewMode !== 'grid') return;
    if (visibleCount >= filtered.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(filtered.length, prev + GRID_BATCH_SIZE));
        }
      },
      { rootMargin: '1200px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [viewMode, visibleCount, filtered.length]);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const plates = Array.from(el.querySelectorAll<HTMLElement>('.gallery-plate')).slice(0, 12);
    if (plates.length === 0) return;

    const anim = animate(plates, {
      opacity: [0, 1],
      translateY: [22, 0],
      duration: 540,
      delay: stagger(35),
      ease: 'outExpo',
    });

    return () => {
      anim.pause();
    };
  }, [selectedCategory, selectedAlbumId, division, viewMode]);

  const isSouthframe = division === 'southframe';
  const categoryList = dynamicCategories.length > 0 ? dynamicCategories : categories;

  return (
    <main className="relative min-h-screen overflow-hidden bg-blueprint-grid pt-24 pb-28">
      {/* Subtle diagonal window-light shadows (Southframe only) */}
      {isSouthframe && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 opacity-45"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-28deg, transparent 0px, transparent 120px, rgba(239,238,235,0.035) 120px, rgba(239,238,235,0.035) 210px)',
          }}
        />
      )}

      {/* Division Hero Header */}
      <section className="relative z-10 mx-auto max-w-[1440px] px-6 pb-10 pt-6 sm:px-10 lg:px-16">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[var(--border-rule)] pb-5">
          <Link
            to="/#projects"
            data-cursor="BACK"
            className="inline-flex min-h-[44px] items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>

          <Link
            to={siblingLink.to}
            data-cursor="SWITCH"
            className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-medium)] bg-transparent px-4 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
          >
            Switch to {siblingLink.name}
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--accent-bright)]" />
          </Link>
        </div>

        {/* Header: Centered for Southframe, Today Minimalist Swiss layout for Minindu */}
        {isSouthframe ? (
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="relative mb-6 inline-block sm:mb-4">
              <h1 className="sr-only">Southframes Studio</h1>
              <img
                src={assetUrl(
                  theme === 'dark'
                    ? 'images/southframe/southframes-logo-white.avif'
                    : 'images/southframe/southframes-logo.avif',
                )}
                alt="Southframes by Minindu"
                loading="eager"
                fetchPriority="high"
                decoding="sync"
                className="h-14 w-auto max-w-[85vw] object-contain sm:h-20"
              />
              <span
                className="absolute -bottom-5 -right-2 rotate-[-8deg] px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] uppercase text-white shadow-md sm:-bottom-4 sm:-right-6"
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
              {categoryList.map((cat) => {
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
                      backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-card)',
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
                <h1 className="sr-only">Minindu Vithanage Photography</h1>
                <img
                  src={assetUrl(
                    theme === 'dark'
                      ? 'images/minindu/minindu-logo-white.avif'
                      : 'images/minindu/minindu-logo.avif',
                  )}
                  alt="Minindu Vithanage Photography"
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
                  className="h-12 w-auto max-w-[80vw] object-contain sm:h-16"
                />

                {/* Three-dot minimal divider */}
                <div className="mt-6 flex items-center gap-2 pl-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
                </div>

                <p className="mt-4 max-w-xs pl-1 font-sans text-xs font-medium leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {tagline}
                  <br />
                  Quiet frames in natural shadow.
                </p>
              </div>

              <div className="flex flex-col items-end pt-3">
                <span className="h-[2px] w-12 bg-[var(--text-primary)]" />
                <span className="mt-2 font-mono text-[11px] tracking-[0.14em] text-[var(--text-secondary)]">
                  25/26
                </span>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="mt-8 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {categoryList.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    data-cursor="FILTER"
                    className="min-h-[44px] shrink-0 border px-3.5 py-2 font-mono text-[10px] tracking-[0.18em] uppercase transition-all duration-300"
                    style={{
                      borderColor: active ? 'var(--text-primary)' : 'var(--border-medium)',
                      backgroundColor: active ? 'var(--text-primary)' : 'transparent',
                      color: active ? 'var(--bg-primary)' : 'var(--text-secondary)',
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

      {/* Category Filter + Grid / Albums View Switcher Bar */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-6 pb-2 sm:px-10 lg:px-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t-[1.5px] border-[var(--border-rule)] pt-5">
          <div className="flex flex-wrap items-center gap-3">
            {activeAlbum && viewMode === 'grid' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedAlbumId(null);
                  setSelectedCategory('All');
                  setViewMode('albums');
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3 py-1 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors hover:bg-transparent hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-3 w-3" />
                Albums
              </button>
            )}
            <span className="font-archivo text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--accent-primary)]">
              {viewMode === 'albums'
                ? `${visibleAlbums.length} Album${visibleAlbums.length === 1 ? '' : 's'}`
                : activeAlbum
                  ? `${activeAlbum.name} · ${filtered.length} Frame${filtered.length === 1 ? '' : 's'}`
                  : `${filtered.length} Frame${filtered.length === 1 ? '' : 's'}`}
            </span>
          </div>

          <div className="inline-flex border border-[var(--border-medium)]">
            <button
              type="button"
              onClick={() => {
                setSelectedAlbumId(null);
                setSelectedCategory('All');
                setViewMode('grid');
              }}
              data-cursor="GRID"
              className={`inline-flex min-h-[44px] items-center gap-1.5 px-4 py-2 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase transition-colors active:opacity-80 ${
                viewMode === 'grid' && !activeAlbum
                  ? 'bg-[#D12424] text-white'
                  : 'bg-transparent text-[var(--text-primary)] hover:bg-[var(--border-subtle)]'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedAlbumId(null);
                setSelectedCategory('All');
                setViewMode('albums');
              }}
              data-cursor="ALBUMS"
              className={`inline-flex min-h-[44px] items-center gap-1.5 border-l border-[var(--border-medium)] px-4 py-2 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase transition-colors active:opacity-80 ${
                viewMode === 'albums' || Boolean(activeAlbum)
                  ? 'bg-[#D12424] text-white'
                  : 'bg-transparent text-[var(--text-primary)] hover:bg-[var(--border-subtle)]'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Albums
            </button>
          </div>
        </div>
      </div>

      {/* Seamless Edge-to-Edge Full-Width Photo Wall OR Editorial Albums View */}
      <section className="relative z-10 w-full pt-6">
        {viewMode === 'albums' ? (
          <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
            {visibleAlbums.length === 0 ? (
              <div className="border border-dashed border-[var(--border-medium)] bg-[var(--bg-card)] px-6 py-20 text-center">
                <FolderOpen className="mx-auto h-7 w-7 text-[var(--text-secondary)]" />
                <h3 className="mt-3 text-lg font-medium text-[var(--text-primary)]">
                  No albums match &ldquo;{selectedCategory}&rdquo;
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Select another category or switch back to All.
                </p>
              </div>
            ) : (
            <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(145px,1fr))] sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visibleAlbums.map((album, idx) => {
                const albumPhotos = categoryFilteredPhotos.filter((p) => p.albumId === album.id);
                const coverPhoto =
                  albumPhotos.find((p) => p.id === album.coverPhotoId) || albumPhotos[0];
                return (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => {
                      setSelectedAlbumId(album.id);
                      setViewMode('grid');
                    }}
                    data-cursor="OPEN"
                    className="group flex flex-col border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-card)] text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#D12424] hover:shadow-[0_18px_36px_-12px_rgba(209,36,36,0.28)]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D0D0B]">
                      {coverPhoto ? (
                        <SmoothImage
                          src={coverPhoto.thumbSrc || coverPhoto.src}
                          alt={album.name}
                          className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-white/40">
                          <FolderOpen className="h-8 w-8" />
                        </div>
                      )}
                      <span className="absolute left-3 top-3 bg-[#D12424] px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-white">
                        {String(idx + 1).padStart(2, '0')} · {album.year}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-3 sm:p-5">
                      <div>
                        <h3 className="text-sm font-medium tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[#D12424] sm:text-xl">
                          {album.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:mt-1.5 sm:text-sm">
                          {album.description}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-[var(--border-rule)] pt-2.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] sm:mt-5 sm:pt-3 sm:text-[10px] sm:tracking-[0.1em]">
                        <span>
                          {albumPhotos.length} Frame{albumPhotos.length === 1 ? '' : 's'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#D12424]">
                          Open Album <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            )}
          </div>
        ) : isLoading && photos.length === 0 ? (
          <div className="mx-auto max-w-[1440px] px-0 sm:px-10 lg:px-16">
            <div className="grid gap-[2px] [grid-template-columns:repeat(auto-fill,minmax(115px,1fr))] sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={`skel-${i}`}
                  className="aspect-[4/5] w-full animate-pulse bg-[#181816] sm:aspect-[4/3]"
                />
              ))}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
            <div className="border border-dashed border-[var(--border-medium)] bg-[var(--bg-card)] px-6 py-20 text-center">
              <FolderOpen className="mx-auto h-7 w-7 text-[var(--text-secondary)]" />
              <h3 className="mt-3 text-lg font-medium text-[var(--text-primary)]">
                {activeAlbum ? `No photos in "${activeAlbum.name}" yet` : 'No matching photos'}
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {activeAlbum
                  ? 'Upload photos to this album from the Admin Console.'
                  : 'Try selecting another category filter.'}
              </p>
            </div>
          </div>
        ) : (
        <div
          key={`${selectedCategory}-${selectedAlbumId ?? 'all'}-${viewMode}`}
          className="bg-[#0D0D0B] sm:bg-transparent"
        >
          {isMobileGrid ? (
          <div
            ref={gridRef}
            className="grid w-full gap-[2px] bg-[#0D0D0B] p-[2px] [grid-template-columns:repeat(auto-fill,minmax(115px,1fr))]"
          >
            {filtered.slice(0, visibleCount).map((photo, realIdx) => (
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
                style={
                  realIdx < GRID_BATCH_SIZE
                    ? undefined
                    : {
                        contentVisibility: 'auto',
                        containIntrinsicSize: '140px 175px',
                      }
                }
                className="gallery-plate group relative block w-full cursor-pointer overflow-hidden bg-transparent active:scale-[0.98]"
              >
                <SmoothImage
                  src={photo.thumbSrc || photo.src}
                  alt={photo.alt}
                  priority={realIdx < GRID_BATCH_SIZE}
                  wrapperClassName="relative aspect-[4/5] w-full overflow-hidden"
                  className="block h-full w-full object-cover object-top"
                />
              </article>
            ))}
          </div>
          ) : (
          <div className="flex w-full items-start">
            {Array.from({ length: desktopCols }).map((_, colIdx) => (
              <div key={`col-${colIdx}`} className="flex min-w-0 flex-1 flex-col">
                {filtered
                  .slice(0, visibleCount)
                  .map((photo, realIdx) => ({ photo, realIdx }))
                  .filter(({ realIdx }) => realIdx % desktopCols === colIdx)
                  .map(({ photo, realIdx }) => (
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
                      style={
                        realIdx < GRID_BATCH_SIZE
                          ? undefined
                          : {
                              contentVisibility: 'auto',
                              containIntrinsicSize: '340px 380px',
                            }
                      }
                      className="gallery-plate group relative block w-full cursor-pointer overflow-hidden bg-transparent"
                    >
                      <SmoothImage
                        src={photo.thumbSrc || photo.src}
                        alt={photo.alt}
                        priority={realIdx < GRID_BATCH_SIZE}
                        loadingMinHeightClass="min-h-[220px]"
                        wrapperClassName="relative w-full overflow-hidden"
                        className="block h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-transparent to-transparent p-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <div className="flex items-end justify-between gap-3 text-white">
                          <div className="min-w-0">
                            <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#FF6B6B]">
                              {photo.frameNumber} · {isSouthframe ? photo.clientOrSeries : photo.category}
                            </div>
                          </div>
                          <Maximize2 className="h-4 w-4 shrink-0 text-white" />
                        </div>
                      </div>
                    </article>
                  ))}
              </div>
            ))}
          </div>
          )}
          {visibleCount < filtered.length && (
            <div ref={sentinelRef} className="h-6 w-full" aria-hidden="true" />
          )}
        </div>
        )}

        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <div className="pt-8 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
            {isSouthframe ? (
              <>
                Commercial Studio · <span className="text-[var(--text-primary)]">Southframes</span>
              </>
            ) : (
              <>
                Photographs by <span className="text-[var(--text-primary)]">@mininduvithanage</span>
              </>
            )}
          </div>

          {/* Bold Dark + Crimson Cross-Division Banner */}
          <div className="mt-12 flex flex-col items-start justify-between gap-6 border border-white/12 border-l-4 border-l-[#D12424] bg-[#141412] p-8 text-white sm:flex-row sm:items-center">
            <div>
              <span className="font-archivo text-[10px] font-medium tracking-[0.14em] uppercase text-[#D12424]">
                Companion Photography Division
              </span>
              <h3 className="mt-2 text-2xl font-medium tracking-[-0.02em] text-white">
                {siblingLink.name}
              </h3>
              <p className="mt-1 text-sm text-[#BFBAB2]">{siblingLink.label}</p>
            </div>
            <Link
              to={siblingLink.to}
              data-cursor="OPEN"
              className="inline-flex items-center gap-2 border border-[#D12424] bg-[#D12424] px-5 py-3 font-archivo text-[11px] font-medium tracking-[0.1em] uppercase text-white transition-colors hover:bg-white hover:border-white hover:text-[#0A0A0A]"
            >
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
