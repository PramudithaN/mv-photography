import { DESIGN_PROJECTS } from '../../data/design';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { MININDU_PHOTOS } from '../../data/minindu';

interface SkillRow {
  name: string;
  description: string;
  image: string;
  alt: string;
  rotation: string;
  offsetClass: string;
}

const SKILL_ROWS: SkillRow[] = [
  {
    name: 'Brand & Identity',
    description:
      'Monolithic wordmarks, packaging systems, and cohesive visual rules built to hold across print and screen.',
    image: DESIGN_PROJECTS[0].coverImage,
    alt: 'Brand identity packaging design',
    rotation: '-rotate-[4deg]',
    offsetClass: 'lg:pl-0',
  },
  {
    name: 'UI/UX & Systems',
    description:
      'Token-driven digital interfaces, Swiss-grid editorial platforms, and precision interactive prototypes.',
    image: DESIGN_PROJECTS[1].coverImage,
    alt: 'UI/UX digital design system',
    rotation: 'rotate-[3deg]',
    offsetClass: 'lg:pl-[10%]',
  },
  {
    name: 'Southframe Studio',
    description:
      'Commercial campaigns, hospitality architecture, and keynote event documentation directed for modern brands.',
    image: SOUTHFRAME_PHOTOS[2].src,
    alt: 'Southframe commercial studio photography',
    rotation: '-rotate-[3deg]',
    offsetClass: 'lg:pl-[4%]',
  },
  {
    name: 'Editorial Photo',
    description:
      'Quiet portraiture, silver-gelatin street monochrome, and measured coastal light studies.',
    image: MININDU_PHOTOS[1].src,
    alt: 'Editorial personal photography study',
    rotation: 'rotate-[4deg]',
    offsetClass: 'lg:pl-[14%]',
  },
];

export function SkillsetBandSection() {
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
            04 Core Disciplines
          </span>
        </div>

        <div className="space-y-16 lg:space-y-24">
          {SKILL_ROWS.map((row) => (
            <div
              key={row.name}
              className={`group flex flex-col gap-5 ${row.offsetClass}`}
            >
              <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
                <h2 className="text-[clamp(2.25rem,6.8vw,6.25rem)] font-normal leading-[0.95] tracking-[-0.03em] text-[#EFEEEB] transition-colors duration-300 group-hover:text-[var(--accent-primary)]">
                  {row.name}
                </h2>

                {/* Pamidor inline tilted preview snapshot */}
                <div
                  className={`hidden aspect-[5/3] w-[140px] shrink-0 overflow-hidden bg-[#161614] shadow-[0_14px_32px_-10px_rgba(0,0,0,0.65)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:block lg:w-[190px] ${row.rotation} group-hover:rotate-0 group-hover:scale-105`}
                >
                  <img
                    src={row.image}
                    alt={row.alt}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <p className="max-w-lg text-sm leading-relaxed text-[#BFBAB2] sm:text-base">
                {row.description}
              </p>

              {/* Mobile preview image */}
              <div
                className={`mt-1 aspect-[16/10] w-full max-w-[300px] overflow-hidden bg-[#161614] shadow-[0_14px_32px_-10px_rgba(0,0,0,0.65)] sm:hidden ${row.rotation}`}
              >
                <img
                  src={row.image}
                  alt={row.alt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
