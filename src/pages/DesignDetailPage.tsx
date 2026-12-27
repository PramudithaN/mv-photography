import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { SmoothImage } from '../components/ui/SmoothImage';
import { SEO_CONFIG } from '../config/seo';
import { absoluteUrl, useSeo } from '../utils/seo';

export function DesignDetailPage() {
  const { designProjects, site, isLoading } = usePortfolio();
  const { slug } = useParams<{ slug: string }>();

  const matchedProject =
    designProjects.find((p) => p.slug === slug) ?? designProjects[0] ?? null;
  const projectPath = matchedProject ? `/design/${matchedProject.slug}` : `/design/${slug || ''}`;

  useSeo({
    title: matchedProject
      ? `${matchedProject.title} · ${matchedProject.category}`
      : 'Design Case Study',
    description: matchedProject?.summary,
    path: projectPath,
    image: matchedProject?.coverImage,
    imageAlt: matchedProject?.title,
    ogType: 'article',
    breadcrumbs: matchedProject
      ? [
          { name: 'Home', path: '/' },
          { name: 'Design Archive', path: '/design' },
          { name: matchedProject.title, path: projectPath },
        ]
      : [
          { name: 'Home', path: '/' },
          { name: 'Design Archive', path: '/design' },
        ],
    jsonLdNodes: matchedProject
      ? [
          {
            '@type': 'CreativeWork',
            '@id': `${SEO_CONFIG.siteUrl}${projectPath}#work`,
            url: `${SEO_CONFIG.siteUrl}${projectPath}`,
            name: matchedProject.title,
            headline: `${matchedProject.title} · ${matchedProject.subtitle}`,
            description: matchedProject.summary,
            image: absoluteUrl(matchedProject.coverImage),
            genre: matchedProject.category,
            dateCreated: matchedProject.year,
            creator: { '@id': SEO_CONFIG.ids.person },
            publisher: { '@id': SEO_CONFIG.ids.organization },
            isPartOf: { '@id': SEO_CONFIG.ids.website },
          },
        ]
      : undefined,
  });

  if (isLoading && designProjects.length === 0) {
    return <main className="min-h-screen bg-[var(--bg-primary)] pt-24 pb-24" />;
  }

  if (designProjects.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-6 pt-24 pb-24">
        <div className="w-full max-w-lg border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-card)] p-8 text-center sm:p-12">
          <span className="paren-label text-[var(--accent-primary)]">No Case Studies</span>
          <h1
            className="mt-4 text-3xl font-medium tracking-[-0.025em] text-[var(--text-primary)] sm:text-4xl"
            style={{ fontFamily: 'var(--font-space)' }}
          >
            Nothing published yet.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            Case studies will appear here as soon as they are published from the Admin Console.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/design" className="btn-pamidor-dark">
              <span>View Design Works</span>
              <ArrowRight className="pamidor-arrow h-4 w-4" />
            </Link>
            <Link to="/#projects" className="btn-pamidor-outline">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Portfolio</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const currentIndex = designProjects.findIndex((p) => p.slug === slug);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  const project = designProjects[safeIndex];
  const nextProject =
    designProjects.length > 1
      ? designProjects[(safeIndex + 1) % designProjects.length]
      : null;

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] pt-24 pb-24">
      <article className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Top Back Navigation */}
        <div className="flex flex-col items-start gap-2 border-b-[1.5px] border-[var(--border-rule)] pb-5 pt-4 sm:flex-row sm:items-center sm:justify-between sm:pb-6">
          <Link
            to="/#projects"
            data-cursor="BACK"
            className="inline-flex min-h-[44px] items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Design Case Studies
          </Link>
          <span className="paren-label text-[var(--accent-primary)]">
            Case Study {project.index} · {project.category}
          </span>
        </div>

        {/* Title & Metadata Grid */}
        <header className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1
              className="text-[clamp(2.5rem,7.2vw,6.25rem)] font-medium leading-[0.92] tracking-[-0.03em] text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-space)' }}
            >
              {project.title}
            </h1>
            <p className="mt-4 text-xl font-normal text-[var(--text-secondary)] sm:text-2xl">
              {project.subtitle}
            </p>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
              {project.summary}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-card)] p-6 lg:col-span-5">
            <div>
              <div className="font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                Client
              </div>
              <div className="mt-1 text-sm text-[var(--text-primary)]">{project.client}</div>
            </div>
            <div>
              <div className="font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                Year
              </div>
              <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">{project.year}</div>
            </div>
            <div className="col-span-2">
              <div className="font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                Role
              </div>
              <div className="mt-1 text-sm text-[var(--text-primary)]">{project.role}</div>
            </div>
            <div className="col-span-2">
              <div className="font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                Deliverables
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {project.deliverables.map((item) => (
                  <span
                    key={item}
                    className="border border-[var(--border-medium)] px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--text-secondary)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Hero Visual Plate */}
        <div className="mt-12 overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <SmoothImage
            src={project.coverImage}
            alt={project.title}
            priority
            wrapperClassName="relative aspect-[16/10] w-full overflow-hidden"
            className="h-full w-full object-cover"
          />
        </div>

        {/* Metrics Bar */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {project.metrics.map((metric) => (
            <div
              key={metric.label}
              className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6"
            >
              <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                {metric.label}
              </div>
              <div className="mt-2 font-display text-2xl font-semibold text-[var(--accent-bright)]">
                {metric.value}
              </div>
            </div>
          ))}
        </div>

        {/* Process Narrative */}
        <section className="mt-16 grid grid-cols-1 gap-10 border-y border-[var(--border-subtle)] py-14 lg:grid-cols-3">
          <div>
            <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
              01 · CHALLENGE
            </span>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.challenge}
            </p>
          </div>
          <div>
            <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
              02 · DIRECTION
            </span>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.approach}
            </p>
          </div>
          <div>
            <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
              03 · OUTCOME
            </span>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.outcome}
            </p>
          </div>
        </section>

        {/* Visual Plates (Cerita Tentang Hari Ini floating white editorial card over blurred backdrop) */}
        <section className="mt-16 space-y-16">
          {project.plates.map((plate, index) => (
            <figure
              key={`${plate.src}-${index}`}
              className="relative overflow-hidden border border-[var(--border-subtle)] p-3 sm:p-14 lg:p-20"
            >
              {/* Soft Blurred Atmospheric Backdrop */}
              <img
                src={plate.src}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
              />
              <div className="pointer-events-none absolute inset-0 bg-black/25" />

              {/* Crisp Floating White Editorial Card */}
              <div className="relative z-10 mx-auto max-w-[820px] bg-[#fafaf8] p-4 text-[#141417] shadow-[0_28px_70px_rgba(0,0,0,0.28)] sm:p-10">
                <div className="flex items-center justify-between font-sans text-[11px] text-[#4c4a46]">
                  <span>Design Case Study</span>
                  <span>
                    Page {String(index + 1).padStart(2, '0')}/{String(project.plates.length).padStart(2, '0')}
                  </span>
                </div>

                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-start">
                  <h3 className="font-display text-2xl font-bold uppercase leading-[1.08] tracking-tight text-[#141417] sm:col-span-5 sm:text-3xl">
                    {project.title}
                    <span className="block text-[var(--accent-primary)]">{project.category}</span>
                  </h3>
                  <p className="font-sans text-xs leading-relaxed text-[#4c4a46] sm:col-span-7 sm:text-right sm:text-sm">
                    {plate.caption}
                  </p>
                </div>

                <div className="mt-8 overflow-hidden bg-[#141417]">
                  <SmoothImage
                    src={plate.src}
                    alt={plate.caption}
                    priority={index < 2}
                    wrapperClassName="relative aspect-[16/10] w-full overflow-hidden"
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="mt-6 text-center font-sans text-[11px] uppercase tracking-[0.08em] text-[#4c4a46]">
                  {site.brandWordmark}
                </div>
              </div>
            </figure>
          ))}
        </section>

        {/* Next Project Navigation */}
        {nextProject && (
          <div className="mt-20 flex flex-col items-start justify-between gap-6 border border-[var(--border-medium)] bg-[var(--bg-elevated)] p-8 sm:flex-row sm:items-center">
            <div>
              <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
                NEXT CASE STUDY · {nextProject.index}
              </span>
              <h2 className="mt-2 font-display text-3xl font-medium text-[var(--text-primary)]">
                {nextProject.title}
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{nextProject.subtitle}</p>
            </div>
            <Link
              to={`/design/${nextProject.slug}`}
              data-cursor="NEXT"
              className="inline-flex items-center gap-3 border border-[var(--accent-primary)] bg-[var(--accent-tint)] px-6 py-3.5 font-mono text-xs tracking-[0.2em] uppercase text-[var(--text-primary)] transition-all hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Open Case Study
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </article>
    </main>
  );
}
