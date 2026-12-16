import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { animate, stagger } from 'animejs';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { SITE_INFO } from '../../data/site';

export function HeroSection() {
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const anim = animate(el.querySelectorAll('.hero-reveal'), {
      opacity: [0, 1],
      translateY: [28, 0],
      duration: 950,
      delay: stagger(95, { start: 120 }),
      ease: 'outExpo',
    });

    return () => {
      anim.pause();
    };
  }, []);

  const scrollToCamera = () => {
    document.getElementById('camera-blueprint')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-blueprint-grid px-5 pb-10 pt-28 sm:px-8 lg:px-12"
    >
      {/* Subtle Deep Burgundy Studio Ambient Glow */}
      <div
        className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full blur-[140px]"
        style={{ backgroundColor: 'rgba(139, 30, 45, 0.22)' }}
      />
      <div
        className="pointer-events-none absolute -left-32 bottom-10 h-[400px] w-[400px] rounded-full blur-[130px]"
        style={{ backgroundColor: 'rgba(139, 30, 45, 0.12)' }}
      />

      {/* Top Viewfinder Registration Metadata */}
      <div className="hero-reveal relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between border-b border-[var(--border-subtle)] pb-4 font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--text-muted)]">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-bright)]" />
          PORTFOLIO EDITION // 2026
        </span>
        <span className="hidden sm:inline">{SITE_INFO.location}</span>
        <span>FRAME 00 / 36</span>
      </div>

      {/* Center Editorial Typography Hero */}
      <div className="relative z-10 mx-auto my-auto w-full max-w-[1440px] py-12">
        <div className="hero-reveal inline-flex items-center gap-3 border border-[var(--border-medium)] bg-[var(--bg-elevated)]/80 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.22em] uppercase text-[var(--text-secondary)]">
          <span className="text-[var(--accent-bright)]">01</span> Design Systems
          <span className="text-[var(--border-strong)]">/</span>
          <span className="text-[var(--accent-bright)]">02</span> Southframe
          <span className="text-[var(--border-strong)]">/</span>
          <span className="text-[var(--accent-bright)]">03</span> Photography
        </div>

        <h1 className="hero-reveal mt-7 max-w-5xl font-display text-5xl font-semibold leading-[0.95] tracking-[-0.03em] text-[var(--text-primary)] sm:text-7xl lg:text-[6.2rem]">
          Minindu{' '}
          <span className="font-serif font-light italic text-[var(--text-primary)]">
            Vithanage
          </span>
          <span className="text-[var(--accent-bright)]">.</span>
        </h1>

        <div className="hero-reveal mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg lg:col-span-6">
            Multidisciplinary <strong className="font-medium text-[var(--text-primary)]">Visual Designer</strong>{' '}
            &amp; <strong className="font-medium text-[var(--text-primary)]">Photographer</strong> crafting
            architectural brand identities, dark-mode interfaces, commercial productions under{' '}
            <Link
              to="/photography/southframe"
              className="border-b border-[var(--accent-bright)] pb-0.5 text-[var(--text-primary)] transition-colors hover:text-[var(--accent-bright)]"
              data-cursor="OPEN"
            >
              Southframe
            </Link>
            , and personal fine-art frames under{' '}
            <Link
              to="/photography/minindu"
              className="border-b border-[var(--border-strong)] pb-0.5 text-[var(--text-primary)] transition-colors hover:border-[var(--accent-bright)] hover:text-[var(--accent-bright)]"
              data-cursor="OPEN"
            >
              Minindu Vithanage Photography
            </Link>
            .
          </p>

          <div className="flex flex-wrap items-center gap-3 lg:col-span-6 lg:justify-end">
            <button
              type="button"
              onClick={scrollToCamera}
              data-cursor="EXPLORE"
              className="group inline-flex items-center gap-3 border px-6 py-3.5 font-mono text-xs tracking-[0.2em] uppercase text-[var(--text-primary)] transition-all duration-300 hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white"
              style={{ borderColor: 'var(--accent-primary)' }}
            >
              Disassemble the Lens
              <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-1" />
            </button>

            <Link
              to="/photography/southframe"
              data-cursor="STUDIO"
              className="group inline-flex items-center gap-2 border border-[var(--border-medium)] bg-[var(--bg-elevated)]/70 px-5 py-3.5 font-mono text-xs tracking-[0.18em] uppercase text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
            >
              Southframe
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Viewfinder Scroll Prompt */}
      <div className="hero-reveal relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between border-t border-[var(--border-subtle)] pt-5">
        <button
          type="button"
          onClick={scrollToCamera}
          className="group flex items-center gap-3 font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          data-cursor="SCROLL"
        >
          <span className="flex h-7 w-4 items-start justify-center rounded-full border border-[var(--border-strong)] p-1">
            <span className="h-1.5 w-0.5 animate-bounce rounded-full bg-[var(--accent-bright)]" />
          </span>
          Scroll to detach camera schematic
        </button>

        <div className="hidden sm:flex items-center gap-6 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
          <span>ISO 100</span>
          <span>50MM f/1.4</span>
          <span className="text-[var(--accent-bright)]">● LIVE VIEW</span>
        </div>
      </div>
    </section>
  );
}
