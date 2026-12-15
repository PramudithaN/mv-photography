import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DESIGN_PROJECTS } from '../data/design';

export function DesignDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const currentIndex = DESIGN_PROJECTS.findIndex((p) => p.slug === slug);
  const project = currentIndex >= 0 ? DESIGN_PROJECTS[currentIndex] : DESIGN_PROJECTS[0];
  const nextProject =
    DESIGN_PROJECTS[((currentIndex >= 0 ? currentIndex : 0) + 1) % DESIGN_PROJECTS.length];

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] pt-24 pb-24">
      <article className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-6 pt-4">
          <Link
            to="/#design"
            data-cursor="BACK"
            className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Design Case Studies
          </Link>
          <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
            CASE STUDY {project.index} // {project.category}
          </span>
        </div>

        {/* Title & Metadata Grid */}
        <header className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="font-display text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-6xl">
              {project.title}
            </h1>
            <p className="mt-3 font-serif text-2xl italic text-[var(--text-secondary)]">
              {project.subtitle}
            </p>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
              {project.summary}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 lg:col-span-5">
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
          <img
            src={project.coverImage}
            alt={project.title}
            className="aspect-[16/10] w-full object-cover"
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
              01 // CHALLENGE
            </span>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.challenge}
            </p>
          </div>
          <div>
            <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
              02 // DIRECTION
            </span>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.approach}
            </p>
          </div>
          <div>
            <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
              03 // OUTCOME
            </span>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.outcome}
            </p>
          </div>
        </section>

        {/* Visual Plates */}
        <section className="mt-16 space-y-12">
          {project.plates.map((plate, index) => (
            <figure
              key={`${plate.src}-${index}`}
              className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
            >
              <img
                src={plate.src}
                alt={plate.caption}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
              <figcaption className="border-t border-[var(--border-subtle)] px-6 py-4 font-mono text-[11px] tracking-[0.14em] text-[var(--text-secondary)]">
                {plate.caption}
              </figcaption>
            </figure>
          ))}
        </section>

        {/* Next Project Navigation */}
        <div className="mt-20 flex flex-col items-start justify-between gap-6 border border-[var(--border-medium)] bg-[var(--bg-elevated)] p-8 sm:flex-row sm:items-center">
          <div>
            <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
              NEXT CASE STUDY // {nextProject.index}
            </span>
            <h2 className="mt-2 font-display text-3xl font-medium text-[var(--text-primary)]">
              {nextProject.title}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{nextProject.subtitle}</p>
          </div>
          <Link
            to={`/design/${nextProject.slug}`}
            data-cursor="NEXT"
            className="inline-flex items-center gap-3 border border-[var(--accent-primary)] bg-[var(--accent-tint)] px-6 py-3.5 font-mono text-xs tracking-[0.2em] uppercase text-[var(--text-primary)] transition-all hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)]"
          >
            Open Case Study
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </article>
    </main>
  );
}
