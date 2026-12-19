import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DESIGN_PROJECTS } from '../../data/design';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { MININDU_PHOTOS } from '../../data/minindu';

interface FeaturedProjectRow {
  id: string;
  title: string;
  role: string;
  category: string;
  year: string;
  client: string;
  summary: string;
  to: string;
  image: string;
  imageAlt: string;
}

const FEATURED_PROJECTS: FeaturedProjectRow[] = [
  ...DESIGN_PROJECTS.slice(0, 3).map((p) => ({
    id: p.slug,
    title: p.title,
    role: p.role,
    category: p.category,
    year: p.year,
    client: p.client,
    summary: p.summary,
    to: `/design/${p.slug}`,
    image: p.coverImage,
    imageAlt: p.title,
  })),
  {
    id: 'southframe-studio',
    title: 'Southframe',
    role: 'Commercial Director & Photographer',
    category: 'Campaigns & Events',
    year: '2026',
    client: 'Hospitality & Brands',
    summary:
      'Dedicated commercial photography production for flagship launches, architectural spaces, and live keynote coverage.',
    to: '/photography/southframe',
    image: SOUTHFRAME_PHOTOS[0].src,
    imageAlt: SOUTHFRAME_PHOTOS[0].alt,
  },
  {
    id: 'minindu-personal-archive',
    title: 'Fine-Art Archive',
    role: 'Author & Photographer',
    category: 'Editorial & Monochrome',
    year: '2026',
    client: 'Personal Studies',
    summary:
      'Quiet portraiture, silver-gelatin street monochrome, and coastal light studies across Sri Lanka.',
    to: '/photography/minindu',
    image: MININDU_PHOTOS[0].src,
    imageAlt: MININDU_PHOTOS[0].alt,
  },
];

export function SelectedProjectsSection() {
  const [activeId, setActiveId] = useState<string>(FEATURED_PROJECTS[0].id);

  return (
    <section
      id="projects"
      className="relative border-t-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] px-6 py-24 text-[#0A0A0A] sm:px-10 lg:px-16 lg:py-36"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Section Header */}
        <div className="flex flex-col gap-3 pb-8 lg:pb-12">
          <span className="paren-label text-[#6B6862]">Selected Work · Design &amp; Photo</span>
          <h2 className="text-[clamp(2.25rem,7vw,6.25rem)] font-medium leading-[0.98] tracking-[-0.025em] text-[#0A0A0A]">
            Selected Projects
          </h2>
        </div>

        {/* Interactive Expandable Project Rows (Pamidor Layout) */}
        <div className="border-t-[1.5px] border-[#CCC9C4]">
          {FEATURED_PROJECTS.map((project) => {
            const isActive = activeId === project.id;

            return (
              <div
                key={project.id}
                onMouseEnter={() => setActiveId(project.id)}
                onFocus={() => setActiveId(project.id)}
                onClick={() => setActiveId(project.id)}
                className={`group border-b-[1.5px] border-[#CCC9C4] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive ? 'py-8 lg:py-12' : 'py-5 lg:py-7'
                }`}
              >
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_330px] lg:gap-x-10">
                  {/* Left: Title + Expanded Metadata + CTA */}
                  <div className="flex flex-col justify-between">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <h3
                        className={`text-[clamp(1.75rem,4.1vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.02em] transition-colors duration-300 ${
                          isActive ? 'text-[var(--accent-primary)]' : 'text-[#0A0A0A]/45'
                        }`}
                      >
                        {project.title}
                      </h3>

                      <Link
                        to={project.to}
                        data-cursor="VIEW"
                        className={`group/btn inline-flex w-fit shrink-0 items-center gap-3 border px-4 py-2.5 text-sm font-medium transition-colors duration-300 ${
                          isActive
                            ? 'border-[#0A0A0A] bg-transparent text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white'
                            : 'border-[#0A0A0A]/25 bg-transparent text-[#0A0A0A]/65 hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white'
                        }`}
                      >
                        <span>Jump To Project</span>
                        <ArrowRight className="pamidor-arrow h-4 w-4" />
                      </Link>
                    </div>

                    {/* Expanded Summary & 4-Column Metadata Strip */}
                    <div
                      className={`grid transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? 'mt-6 grid-rows-[1fr] opacity-100'
                          : 'mt-0 grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-xl text-sm leading-relaxed text-[#6B6862] sm:text-[15px]">
                          {project.summary}
                        </p>

                        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#CCC9C4] pt-4 sm:grid-cols-4">
                          <div>
                            <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                              Role
                            </div>
                            <div className="mt-1 text-xs font-medium text-[#0A0A0A] sm:text-[13px]">
                              {project.role}
                            </div>
                          </div>
                          <div>
                            <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                              Category
                            </div>
                            <div className="mt-1 text-xs font-medium text-[#0A0A0A] sm:text-[13px]">
                              {project.category}
                            </div>
                          </div>
                          <div>
                            <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                              Year
                            </div>
                            <div className="mt-1 font-archivo text-xs font-medium text-[#0A0A0A] sm:text-[13px]">
                              {project.year}
                            </div>
                          </div>
                          <div>
                            <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                              Client
                            </div>
                            <div className="mt-1 text-xs font-medium text-[#0A0A0A] sm:text-[13px]">
                              {project.client}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Sharp 0px Thumbnail Preview Rail */}
                  <div
                    className={`overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'max-h-[240px] opacity-100'
                        : 'max-h-0 opacity-0 lg:max-h-0'
                    }`}
                  >
                    <Link
                      to={project.to}
                      className="block aspect-[16/10] w-full overflow-hidden bg-[#0D0D0B]"
                      data-cursor="OPEN"
                    >
                      <img
                        src={project.image}
                        alt={project.imageAlt}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                      />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pamidor Art Lab-style Dual CTA Pair */}
        <div className="mt-12 flex flex-wrap items-center gap-4 lg:mt-16">
          <Link to="/design" className="btn-pamidor-dark" data-cursor="ARCHIVE">
            <span>Explore Design Archive</span>
            <ArrowRight className="pamidor-arrow h-4 w-4" />
          </Link>
          <Link
            to="/photography/southframe"
            className="btn-pamidor-outline"
            data-cursor="SOUTHFRAME"
          >
            <span>Southframe Studio</span>
            <ArrowRight className="pamidor-arrow h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
