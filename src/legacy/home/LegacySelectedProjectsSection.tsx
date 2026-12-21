import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

interface MarqueeTile {
  id: string;
  src: string;
  alt: string;
  title: string;
  tag: string;
  to: string;
  aspectClass: string;
}

interface ShowcaseCard {
  id: string;
  title: string;
  category: string;
  year: string;
  client: string;
  summary: string;
  to: string;
  image: string;
  imageAlt: string;
}

export function LegacySelectedProjectsSection() {
  const { site, southframePhotos, mininduPhotos, designMoodboards, designProjects } = usePortfolio();
  const clients = site.clients ?? [];

  // Row 1: Live photography interleaved (Southframe + Minindu Personal)
  const photoRow = useMemo<MarqueeTile[]>(() => {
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
  }, [southframePhotos, mininduPhotos]);

  // Row 2: Live design works (manipulations, flyers, logos)
  const designRow = useMemo<MarqueeTile[]>(
    () =>
      designMoodboards.slice(0, 14).map((item) => ({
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
      })),
    [designMoodboards]
  );

  // Featured editorial showcase cards (3 core studio archives: Design, Southframes, Fine-Art)
  const showcaseCards = useMemo<ShowcaseCard[]>(() => {
    const dwLead = designMoodboards[0];
    const dpLead = designProjects[0];
    const sfLead = southframePhotos[0];
    const mvLead = mininduPhotos[0];

    const cards: ShowcaseCard[] = [];

    if (dwLead || dpLead) {
      cards.push({
        id: 'design-archive',
        title: 'Design Archive',
        category: 'Visual Design & Manipulation',
        year: dwLead?.year || dpLead?.year || '2026',
        client: 'Selected Works',
        summary:
          'Photo manipulations, event posters, brand identities, and visual campaigns crafted for unmistakable presence.',
        to: '/design',
        image: dwLead?.thumbSrc || dwLead?.src || dpLead?.coverImage || '',
        imageAlt: dwLead?.alt || dpLead?.title || 'Design Archive showcase',
      });
    }

    if (sfLead) {
      cards.push({
        id: 'southframe-studio',
        title: 'Southframes Studio',
        category: 'Commercial & Events',
        year: sfLead.exif.year || '2026',
        client: 'Hospitality & Brands',
        summary:
          'Campaign photography, live event coverage, and architectural imagery built for commercial impact.',
        to: '/photography/southframe',
        image: sfLead.thumbSrc || sfLead.src,
        imageAlt: sfLead.alt,
      });
    }

    if (mvLead) {
      cards.push({
        id: 'minindu-personal-archive',
        title: 'Fine-Art Archive',
        category: 'Editorial & Monochrome',
        year: mvLead.exif.year || '2026',
        client: 'Personal Studies',
        summary:
          'Portraiture, coastal atmosphere, and quiet monochrome street studies across Sri Lanka.',
        to: '/photography/minindu',
        image: mvLead.thumbSrc || mvLead.src,
        imageAlt: mvLead.alt,
      });
    }

    return cards;
  }, [designMoodboards, designProjects, southframePhotos, mininduPhotos]);

  const repeatForMarquee = (tiles: MarqueeTile[]): MarqueeTile[] => {
    if (tiles.length === 0) return [];
    // Ensure track is wide enough on large monitors before duplicating for seamless loop
    const base = tiles.length < 6 ? [...tiles, ...tiles] : tiles;
    return [...base, ...base];
  };

  const photoLoop = repeatForMarquee(photoRow);
  const designLoop = repeatForMarquee(designRow);

  return (
    <section
      id="projects"
      className="relative overflow-hidden border-t-[3px] border-[#D12424] py-24 text-[var(--text-primary)] backdrop-blur-[4px] transition-colors duration-300 lg:py-32"
      style={{ backgroundColor: 'var(--bg-archive)' }}
    >
      {/* Section Header */}
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="flex flex-col justify-between gap-6 border-b-[1.5px] border-[var(--border-rule)] pb-8 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex items-center gap-2 border border-[var(--border-rule)] bg-[var(--bg-primary)] px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--text-primary)]">
              <span className="h-1.5 w-1.5 bg-[#D12424]" />
              03 · Selected Work · Design &amp; Photo
            </span>
            <h2 className="mt-3 text-[clamp(2.25rem,6.5vw,5.75rem)] font-medium leading-[0.95] tracking-[-0.03em] text-[var(--text-primary)]">
              Visual Archive<span className="text-[var(--accent-primary)]">.</span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
            A live glimpse into commercial campaigns, brand identities, manipulations, and personal
            studies before stepping inside each archive.
          </p>
        </div>
      </div>

      {/* Full-Bleed Opposing Sideways Image Marquees */}
      <div className="mt-10 space-y-5 lg:mt-14">
        {/* Row 1: Photography (Moves Left) */}
        {photoLoop.length > 0 && (
          <div className="group/row marquee-row w-full overflow-hidden">
            <div className="marquee-track-left flex w-max items-end gap-4 px-2">
              {photoLoop.map((tile, idx) => (
                <Link
                  key={`${tile.id}-${idx}`}
                  to={tile.to}
                  data-cursor="OPEN"
                  className="group relative block h-[220px] w-auto shrink-0 overflow-hidden bg-[#0D0D0B] sm:h-[260px] lg:h-[300px]"
                >
                  <div className={`${tile.aspectClass} h-full`}>
                    <img
                      src={tile.src}
                      alt={tile.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:grayscale group-hover/row:brightness-[0.82] group-hover:!grayscale-0 group-hover:!brightness-100 group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-transparent to-transparent p-3.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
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
          </div>
        )}

        {/* Row 2: Design Works (Moves Right) */}
        {designLoop.length > 0 && (
          <div className="group/row marquee-row w-full overflow-hidden">
            <div className="marquee-track-right flex w-max items-start gap-4 px-2">
              {designLoop.map((tile, idx) => (
                <Link
                  key={`${tile.id}-${idx}`}
                  to={tile.to}
                  data-cursor="OPEN"
                  className="group relative block h-[200px] w-auto shrink-0 overflow-hidden bg-[#1A1A18] sm:h-[240px] lg:h-[280px]"
                >
                  <div className={`${tile.aspectClass} h-full`}>
                    <img
                      src={tile.src}
                      alt={tile.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:grayscale group-hover/row:brightness-[0.82] group-hover:!grayscale-0 group-hover:!brightness-100 group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-transparent to-transparent p-3.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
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
          </div>
        )}
      </div>

      {/* Asymmetric Designer Showcase Grid */}
      <div className="mx-auto mt-16 max-w-[1440px] px-6 sm:px-10 lg:mt-24 lg:px-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
          <span className="paren-label text-[var(--accent-primary)]">Featured Studio Archives</span>
          <span className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
            {showcaseCards.length} Selected Entries
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {showcaseCards.map((card, idx) => {
            const isHeroCard = idx === 0;
            return (
              <Link
                key={card.id}
                to={card.to}
                data-cursor="VIEW"
                className={`group flex flex-col ${isHeroCard ? 'md:col-span-2' : ''}`}
              >
                <div
                  className={`relative w-full overflow-hidden bg-[#0D0D0B] ${
                    isHeroCard ? 'aspect-[16/9]' : 'aspect-[4/3]'
                  }`}
                >
                  <img
                    src={card.image}
                    alt={card.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-3 top-3 bg-[#0A0A0A]/85 px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-white backdrop-blur-sm">
                    {String(idx + 1).padStart(2, '0')} · {card.year}
                  </span>
                </div>

                <div className="mt-4 flex flex-1 flex-col justify-between border-b border-[var(--border-rule)] pb-4">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--accent-primary)]">
                        {card.category}
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]" />
                    </div>
                    <h3
                      className={`mt-1.5 font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)] ${
                        isHeroCard ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-2xl'
                      }`}
                    >
                      {card.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {card.summary}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Archive CTA Trio */}
        <div className="mt-12 flex flex-wrap items-center gap-4 lg:mt-16">
          <Link
            to="/design"
            className="inline-flex items-center gap-3 border border-[var(--text-primary)] bg-[var(--text-primary)] px-5 py-3 text-[15px] font-medium text-[var(--bg-primary)] transition-colors duration-300 hover:border-[#D12424] hover:bg-[#D12424] hover:text-white"
            data-cursor="ARCHIVE"
          >
            <span>Explore Design Archive</span>
            <ArrowRight className="pamidor-arrow h-4 w-4" />
          </Link>
          <Link
            to="/photography/southframe"
            className="inline-flex items-center gap-3 border border-[var(--border-medium)] bg-transparent px-5 py-3 text-[15px] font-medium text-[var(--text-primary)] transition-colors duration-300 hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
            data-cursor="SOUTHFRAMES"
          >
            <span>Southframes Studio</span>
            <ArrowRight className="pamidor-arrow h-4 w-4" />
          </Link>
          <Link
            to="/photography/minindu"
            className="inline-flex items-center gap-3 border border-[var(--border-medium)] bg-transparent px-5 py-3 text-[15px] font-medium text-[var(--text-primary)] transition-colors duration-300 hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
            data-cursor="FINE ART"
          >
            <span>Fine Art Archive</span>
            <ArrowRight className="pamidor-arrow h-4 w-4" />
          </Link>
        </div>

        {/* Clients & Collaborators Strip */}
        {clients.length > 0 && (
        <div className="mt-20 border-t-[1.5px] border-[var(--border-rule)] pt-10 lg:mt-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <span className="paren-label text-[var(--text-secondary)]">
              Trusted By · Clients &amp; Collaborators
            </span>
            <span className="font-archivo text-[10px] tracking-[0.1em] uppercase text-[var(--text-secondary)]">
              {clients.length} Selected {clients.length === 1 ? 'Partnership' : 'Partnerships'}
            </span>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
            {clients.map((client) => (
              <div
                key={client.id}
                className="group flex flex-col justify-center gap-2 border-l border-[var(--border-rule)] pl-4 transition-colors hover:border-[#D12424]"
              >
                {client.logo ? (
                  <div className="inline-flex h-10 w-fit items-center bg-[#EFEEEB] px-2.5 py-1">
                    <img
                      src={client.logo}
                      alt={client.name}
                      loading="lazy"
                      className="max-h-7 max-w-[130px] w-auto object-contain object-left grayscale opacity-85 transition-all duration-300 group-hover:grayscale-0 group-hover:opacity-100"
                    />
                  </div>
                ) : (
                  <span
                    className="text-base font-medium tracking-[-0.02em] text-[var(--text-primary)] opacity-80 transition-opacity group-hover:opacity-100 sm:text-lg"
                    style={{ fontFamily: 'var(--font-space)' }}
                  >
                    {client.name}
                  </span>
                )}
                <div className="min-w-0">
                  {client.logo && (
                    <div className="truncate text-xs font-medium text-[var(--text-primary)] opacity-85 transition-opacity group-hover:opacity-100">
                      {client.name}
                    </div>
                  )}
                  {client.sector && (
                    <div className="truncate font-archivo text-[9px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                      {client.sector}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        )}
      </div>
    </section>
  );
}
