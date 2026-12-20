import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

interface SkillRow {
  id: string;
  name: string;
  description: string;
  image: string;
  alt: string;
  to: string;
  countLabel: string;
  rotation: string;
  offsetClass: string;
}

const ROTATIONS = ['-rotate-[4deg]', 'rotate-[3deg]', '-rotate-[3deg]', 'rotate-[4deg]', '-rotate-[2deg]'];
const OFFSETS = ['lg:pl-0', 'lg:pl-[10%]', 'lg:pl-[4%]', 'lg:pl-[14%]', 'lg:pl-[7%]'];

function summarizeCategories(items: Array<{ category?: string }>, fallback: string): string {
  const seen = new Map<string, string>();
  for (const item of items) {
    const raw = item.category?.trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (!seen.has(key)) seen.set(key, raw);
  }
  const labels = Array.from(seen.values()).slice(0, 4);
  if (labels.length === 0) return fallback;
  return `${labels.join(', ')} projects produced for modern brands and clients.`;
}

export function SkillsetBandSection() {
  const { designProjects, designMoodboards, southframePhotos, mininduPhotos, site } = usePortfolio();
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const skillRows = useMemo<SkillRow[]>(() => {
    const rows: Omit<SkillRow, 'rotation' | 'offsetClass'>[] = [];

    // 1. Brand Identity & Logos
    const logoItems = designMoodboards.filter((m) => m.category === 'logos');
    const brandProjects = designProjects.filter((p) => p.category === 'Brand Identity');
    const brandImage = logoItems[0]?.thumbSrc || logoItems[0]?.src || brandProjects[0]?.coverImage;
    if (brandImage) {
      const total = logoItems.length + brandProjects.length;
      rows.push({
        id: 'brand-identity',
        name: 'Brand & Identity',
        description:
          'Wordmarks, monograms, packaging systems, and cohesive visual rules built for print and screen.',
        image: brandImage,
        alt: logoItems[0]?.alt || brandProjects[0]?.title || 'Brand identity design',
        to: '/design',
        countLabel: `${total} ${total === 1 ? 'Work' : 'Works'}`,
      });
    }

    // 2. Posters, Flyers & Photo Manipulation
    const flyerAndManipItems = designMoodboards.filter(
      (m) => m.category === 'flyers' || m.category === 'manipulations'
    );
    if (flyerAndManipItems.length > 0) {
      const lead = flyerAndManipItems[0];
      rows.push({
        id: 'posters-manipulation',
        name: 'Posters & Visuals',
        description:
          'Event flyers, campaign posters, photo manipulation, and high-impact compositing.',
        image: lead.thumbSrc || lead.src,
        alt: lead.alt || 'Poster and photo manipulation artwork',
        to: '/design',
        countLabel: `${flyerAndManipItems.length} ${flyerAndManipItems.length === 1 ? 'Piece' : 'Pieces'}`,
      });
    }

    // 3. UI/UX & Digital Direction
    const digitalProjects = designProjects.filter(
      (p) => p.category === 'UI/UX' || p.category === 'Visual Direction'
    );
    if (digitalProjects.length > 0) {
      const lead = digitalProjects[0];
      rows.push({
        id: 'ui-ux-direction',
        name: 'UI/UX & Direction',
        description:
          'Editorial web interfaces, design systems, and precision visual direction for digital products.',
        image: lead.coverImage,
        alt: lead.title || 'UI/UX digital design system',
        to: `/design/${lead.slug}`,
        countLabel: `${digitalProjects.length} ${digitalProjects.length === 1 ? 'Study' : 'Studies'}`,
      });
    }

    // 4. Southframe Commercial Photography
    if (southframePhotos.length > 0) {
      const lead = southframePhotos[0];
      rows.push({
        id: 'southframe-studio',
        name: site.studioName || 'Southframe Studio',
        description: summarizeCategories(
          southframePhotos,
          'Commercial campaigns, architectural spaces, and live event coverage directed for modern brands.'
        ),
        image: lead.thumbSrc || lead.src,
        alt: lead.alt || 'Southframe commercial studio photography',
        to: '/photography/southframe',
        countLabel: `${southframePhotos.length} ${southframePhotos.length === 1 ? 'Frame' : 'Frames'}`,
      });
    }

    // 5. Personal & Editorial Photography
    if (mininduPhotos.length > 0) {
      const lead = mininduPhotos[0];
      rows.push({
        id: 'editorial-photo',
        name: 'Editorial Photo',
        description: summarizeCategories(
          mininduPhotos,
          'Quiet portraiture, monochrome street studies, and natural-light storytelling.'
        ),
        image: lead.thumbSrc || lead.src,
        alt: lead.alt || 'Editorial personal photography study',
        to: '/photography/minindu',
        countLabel: `${mininduPhotos.length} ${mininduPhotos.length === 1 ? 'Frame' : 'Frames'}`,
      });
    }

    return rows.map((row, idx) => ({
      ...row,
      rotation: ROTATIONS[idx % ROTATIONS.length],
      offsetClass: OFFSETS[idx % OFFSETS.length],
    }));
  }, [designProjects, designMoodboards, southframePhotos, mininduPhotos, site.studioName]);

  useEffect(() => {
    if (activeIndex >= skillRows.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, skillRows.length]);

  useEffect(() => {
    if (skillRows.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.skillIdx);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        });
      },
      {
        rootMargin: '-32% 0px -32% 0px',
        threshold: 0.1,
      }
    );

    rowRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [skillRows.length]);

  if (skillRows.length === 0) return null;

  return (
    <section
      id="skillset"
      data-cursor-invert="true"
      className="relative overflow-x-clip border-t-[3px] border-[#D12424] bg-[#0D0D0B] px-6 py-24 text-[#EFEEEB] sm:px-10 lg:px-16 lg:py-36"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-14 flex items-center justify-between border-b border-white/10 pb-6 lg:mb-20">
          <span className="paren-label text-[#9E9991]">Skillset</span>
          <span className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#9E9991]">
            {String(skillRows.length).padStart(2, '0')} Core Disciplines
          </span>
        </div>

        <div className="space-y-16 lg:space-y-24">
          {skillRows.map((row, idx) => {
            const isActive = activeIndex === idx;

            return (
              <div
                key={row.id}
                ref={(el) => {
                  rowRefs.current[idx] = el;
                }}
                data-skill-idx={idx}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                className={`group flex cursor-pointer flex-col gap-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${row.offsetClass} ${
                  isActive ? 'translate-x-1 sm:translate-x-2' : 'translate-x-0'
                }`}
              >
                <Link
                  to={row.to}
                  data-cursor="OPEN"
                  className="flex flex-wrap items-center gap-x-8 gap-y-5"
                >
                  <h2
                    className={`text-[clamp(2.25rem,6.8vw,6.25rem)] font-normal leading-[0.95] tracking-[-0.03em] transition-colors duration-300 ${
                      isActive
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[#EFEEEB] group-hover:text-[var(--accent-primary)]'
                    }`}
                  >
                    {row.name}
                  </h2>

                  {/* Desktop inline tilted preview snapshot */}
                  <div
                    className={`hidden aspect-[5/3] w-[140px] shrink-0 overflow-hidden bg-[#161614] shadow-[0_14px_32px_-10px_rgba(0,0,0,0.65)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:block lg:w-[190px] ${
                      isActive ? 'rotate-0 scale-105' : `${row.rotation} group-hover:rotate-0 group-hover:scale-105`
                    }`}
                  >
                    <img
                      src={row.image}
                      alt={row.alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <p className="max-w-lg text-sm leading-relaxed text-[#BFBAB2] sm:text-base">
                    {row.description}
                  </p>
                  <Link
                    to={row.to}
                    data-cursor="OPEN"
                    className="inline-flex items-center gap-1 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#9E9991] transition-colors hover:text-[var(--accent-primary)]"
                  >
                    <span>{row.countLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Mobile preview image with identical scroll-focus & tap animation */}
                <Link
                  to={row.to}
                  className={`mt-1 block aspect-[16/10] w-full max-w-[320px] overflow-hidden bg-[#161614] shadow-[0_14px_32px_-10px_rgba(0,0,0,0.65)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:hidden ${
                    isActive ? 'rotate-0 scale-[1.03]' : row.rotation
                  }`}
                >
                  <img
                    src={row.image}
                    alt={row.alt}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
