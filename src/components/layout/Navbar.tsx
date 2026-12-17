import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, ArrowUpRight } from 'lucide-react';
import { SITE_INFO } from '../../data/site';
import { scrollToHomeSection } from '../../utils/scrollToSection';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [photoDropdown, setPhotoDropdown] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setPhotoDropdown(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      return;
    }

    scrollToHomeSection(sectionId, 'smooth');
  };

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50 transition-all duration-500"
        style={{
          backgroundColor: scrolled ? 'rgba(243, 243, 241, 0.88)' : 'transparent',
          backdropFilter: scrolled ? 'blur(14px)' : 'none',
          borderBottom: scrolled ? '1px solid var(--border-subtle)' : '1px solid transparent',
        }}
      >
        <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          {/* Brand Wordmark */}
          <Link
            to="/"
            className="group flex items-center gap-3"
            data-cursor="HOME"
          >
            <span className="relative flex h-7 w-7 items-center justify-center border border-[var(--border-medium)] text-[11px] font-mono tracking-wider transition-colors group-hover:border-[var(--accent-bright)]">
              {SITE_INFO.monogram}
            </span>
            <div className="flex flex-col">
              <span className="font-display text-xs font-medium tracking-[0.24em] uppercase text-[var(--text-primary)]">
                Minindu Vithanage
              </span>
              <span className="font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                Design · Photography
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <button
              type="button"
              onClick={() => scrollToSection('camera-blueprint')}
              className="font-mono text-[11px] tracking-[0.18em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              data-cursor="SCROLL"
            >
              Optics
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('design')}
              className="font-mono text-[11px] tracking-[0.18em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              data-cursor="VIEW"
            >
              Design
            </button>

            {/* Photography Dropdown Split */}
            <div
              className="relative"
              onMouseEnter={() => setPhotoDropdown(true)}
              onMouseLeave={() => setPhotoDropdown(false)}
            >
              <button
                type="button"
                onClick={() => scrollToSection('photography')}
                className="flex items-center gap-1.5 py-2 font-mono text-[11px] tracking-[0.18em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                data-cursor="EXPLORE"
              >
                Photography
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    photoDropdown ? 'rotate-180 text-[var(--accent-bright)]' : ''
                  }`}
                />
              </button>

              {photoDropdown && (
                <div
                  className="absolute right-0 top-full w-72 border p-2 shadow-2xl"
                  style={{
                    backgroundColor: 'rgba(243, 243, 241, 0.96)',
                    borderColor: 'var(--border-medium)',
                    backdropFilter: 'blur(16px)',
                  }}
                >
                  <Link
                    to="/photography/southframe"
                    className="group/item flex items-start justify-between border border-transparent p-3 transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface)]"
                    data-cursor="OPEN"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-bright)]" />
                        <span className="font-display text-xs font-semibold tracking-[0.16em] uppercase text-[var(--text-primary)]">
                          Southframe
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                        Commercial, Brand & Event Studio
                      </p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform group-hover/item:-translate-y-0.5 group-hover/item:translate-x-0.5 group-hover/item:text-[var(--accent-bright)]" />
                  </Link>

                  <div className="my-1 h-px bg-[var(--border-subtle)]" />

                  <Link
                    to="/photography/minindu"
                    className="group/item flex items-start justify-between border border-transparent p-3 transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface)]"
                    data-cursor="OPEN"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
                        <span className="font-serif text-sm italic tracking-wide text-[var(--text-primary)]">
                          Minindu Vithanage Photography
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                        Personal, Editorial, Portrait & Fine-Art
                      </p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform group-hover/item:-translate-y-0.5 group-hover/item:translate-x-0.5 group-hover/item:text-[var(--accent-bright)]" />
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="border px-4 py-2 font-mono text-[11px] tracking-[0.18em] uppercase text-[var(--text-primary)] transition-all duration-300 hover:border-[var(--accent-bright)] hover:bg-[var(--accent-primary)] hover:text-white"
              style={{
                borderColor: 'var(--accent-primary)',
              }}
              data-cursor="INQUIRE"
            >
              Contact
            </button>
          </nav>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className="flex h-11 w-11 items-center justify-center border border-[var(--border-medium)] text-[var(--text-primary)] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Fullscreen Architectural Overlay */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          data-lenis-prevent
          className="fixed inset-0 z-40 flex flex-col justify-between gap-8 overflow-y-auto overscroll-contain px-6 pt-24 pb-[max(2.5rem,env(safe-area-inset-bottom))] md:hidden"
          style={{ backgroundColor: 'var(--bg-primary)' }}
        >
          <div className="flex flex-col gap-5">
            <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--accent-bright)]">
              Navigation // Index
            </span>

            <button
              type="button"
              onClick={() => scrollToSection('camera-blueprint')}
              className="flex min-h-[44px] items-baseline justify-between border-b border-[var(--border-subtle)] pb-3.5 text-left"
            >
              <span className="font-display text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                Optics &amp; 3D Story
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">01</span>
            </button>

            <div className="flex flex-col gap-2.5 border-b border-[var(--border-subtle)] pb-4">
              <button
                type="button"
                onClick={() => scrollToSection('design')}
                className="flex min-h-[44px] items-baseline justify-between text-left"
              >
                <span className="font-display text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                  Design
                </span>
                <span className="font-mono text-xs text-[var(--text-muted)]">02</span>
              </button>
              <div className="pl-3">
                <Link
                  to="/design"
                  className="flex min-h-[44px] items-center justify-between border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5"
                >
                  <div>
                    <div className="font-display text-sm font-semibold uppercase tracking-[0.14em]">
                      Design Moodboards
                    </div>
                    <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                      Manipulations · Flyers · Logos &amp; Case Studies
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--accent-bright)]" />
                </Link>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4">
              <button
                type="button"
                onClick={() => scrollToSection('photography')}
                className="flex min-h-[44px] items-baseline justify-between text-left"
              >
                <span className="font-display text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                  Photography
                </span>
                <span className="font-mono text-xs text-[var(--text-muted)]">03</span>
              </button>
              <div className="grid grid-cols-1 gap-2.5 pl-3">
                <Link
                  to="/photography/southframe"
                  className="flex min-h-[44px] items-center justify-between border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                >
                  <div>
                    <div className="font-display text-sm font-semibold uppercase tracking-[0.14em]">
                      Southframe
                    </div>
                    <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                      Commercial · Brand · Events
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--accent-bright)]" />
                </Link>
                <Link
                  to="/photography/minindu"
                  className="flex min-h-[44px] items-center justify-between border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                >
                  <div>
                    <div className="font-serif text-lg italic">Minindu Vithanage Photography</div>
                    <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                      Personal · Editorial · Fine-Art
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--accent-bright)]" />
                </Link>
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="flex min-h-[44px] items-baseline justify-between border-b border-[var(--border-subtle)] pb-3.5 text-left"
            >
              <span className="font-display text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                About &amp; Contact
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">04</span>
            </button>
          </div>

          <div className="font-mono text-[11px] text-[var(--text-muted)]">
            <div>{SITE_INFO.location}</div>
            <div className="mt-1 text-[var(--text-secondary)]">{SITE_INFO.email}</div>
          </div>
        </div>
      )}
    </>
  );
}
