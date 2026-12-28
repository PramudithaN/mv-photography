import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown, Moon, Sun } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { useTheme } from '../../context/ThemeContext';
import { scrollToHomeSection } from '../../utils/scrollToSection';

export function Navbar() {
  const { site } = usePortfolio();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [photoDropdown, setPhotoDropdown] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setPhotoDropdown(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    document.body.dataset.menuOpen = mobileOpen ? 'true' : 'false';
    if (!mobileOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.dataset.menuOpen = 'false';
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    setPhotoDropdown(false);
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      return;
    }
    scrollToHomeSection(sectionId, 'smooth');
  };

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50 transition-all duration-300"
        style={{
          backgroundColor: scrolled ? 'var(--bg-header-scrolled)' : 'transparent',
          backdropFilter: scrolled ? 'blur(10px)' : 'none',
          borderBottom: scrolled ? '1.5px solid var(--border-rule)' : '1.5px solid transparent',
        }}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 sm:px-10 lg:h-[72px] lg:px-16">
          {/* Pamidor-style minimal wordmark */}
          <Link
            to="/"
            className="group inline-flex items-baseline gap-0.5 text-[15px] font-semibold tracking-[-0.02em] uppercase text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)] sm:text-[17px]"
            data-cursor="HOME"
          >
            <span>{site.brandWordmark}</span>
            <span className="font-archivo text-[9px] font-medium align-top">®</span>
          </Link>

          {/* Subtle Inline Desktop Navigation (Pamidor aesthetic: crisp Archivo, 0px) */}
          <nav aria-label="Primary" className="hidden items-center gap-7 md:flex lg:gap-8">
            <button
              type="button"
              onClick={() => scrollToSection('projects')}
              className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
              data-cursor="WORK"
            >
              Work
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('craft')}
              className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
              data-cursor="CRAFT"
            >
              Craft
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('about-intro')}
              className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
              data-cursor="ABOUT"
            >
              About
            </button>

            <Link
              to="/design"
              className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
              data-cursor="DESIGN"
            >
              Design
            </Link>

            {/* Photography Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setPhotoDropdown(true)}
              onMouseLeave={() => setPhotoDropdown(false)}
            >
              <button
                type="button"
                onClick={() => setPhotoDropdown((v) => !v)}
                className="flex items-center gap-1 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                data-cursor="PHOTO"
              >
                Photography
                <ChevronDown
                  className={`h-3 w-3 transition-transform duration-300 ${
                    photoDropdown ? 'rotate-180 text-[var(--accent-primary)]' : ''
                  }`}
                />
              </button>

              {photoDropdown && (
                <div
                  className="absolute right-0 top-full w-72 border border-[var(--border-rule)] bg-[var(--bg-primary)] p-2 text-[var(--text-primary)] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)]"
                >
                  <Link
                    to="/photography/southframes"
                    className="group/item flex items-start justify-between p-3 transition-colors hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
                    data-cursor="OPEN"
                  >
                    <div>
                      <div className="font-sans text-sm font-medium tracking-[-0.01em]">
                        Southframes Studio
                      </div>
                      <p className="mt-0.5 font-archivo text-[10px] tracking-[0.06em] uppercase opacity-70">
                        Commercial · Brand · Events
                      </p>
                    </div>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 transition-transform group-hover/item:-translate-y-0.5 group-hover/item:translate-x-0.5 group-hover/item:text-[var(--accent-primary)]" />
                  </Link>

                  <div className="my-1 h-px bg-[var(--border-rule)]" />

                  <Link
                    to="/photography/minindu"
                    className="group/item flex items-start justify-between p-3 transition-colors hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
                    data-cursor="OPEN"
                  >
                    <div>
                      <div className="font-sans text-sm font-medium tracking-[-0.01em]">
                        Minindu Photography
                      </div>
                      <p className="mt-0.5 font-archivo text-[10px] tracking-[0.06em] uppercase opacity-70">
                        Personal · Editorial · Fine-Art
                      </p>
                    </div>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 transition-transform group-hover/item:-translate-y-0.5 group-hover/item:translate-x-0.5 group-hover/item:text-[var(--accent-primary)]" />
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              data-cursor={theme === 'dark' ? 'LIGHT' : 'DARK'}
              className="inline-flex h-[34px] items-center gap-1.5 border border-[var(--border-medium)] bg-transparent px-2.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden lg:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="group/btn inline-flex items-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3.5 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors duration-300 hover:border-[#D12424] hover:bg-[#D12424] hover:text-white"
              data-cursor="INQUIRE"
            >
              Contact
              <ArrowRight className="pamidor-arrow h-3 w-3" />
            </button>
          </nav>

          {/* Mobile Theme Toggle + Minimal 2-Line Hamburger */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="relative z-[60] flex h-10 w-10 items-center justify-center border border-[var(--border-medium)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="site-menu"
              className="relative z-[60] flex h-11 w-11 flex-col items-end justify-center gap-[8px]"
            >
              <span
                className={`block h-[2px] w-8 bg-[var(--text-primary)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? 'translate-y-[5px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[2px] w-8 bg-[var(--text-primary)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? '-translate-y-[5px] -rotate-45' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Pamidor Full-Screen Slide-Over Mobile Drawer */}
      <div
        className={`fixed inset-0 z-40 transition-opacity duration-300 md:hidden ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Scrim */}
        <div
          className="absolute inset-0 bg-[#0A0A0A]/25"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />

        {/* Slide-over panel */}
        <div
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          data-lenis-prevent
          className={`absolute inset-0 flex flex-col justify-between overflow-y-auto overscroll-contain bg-[var(--bg-primary)] px-6 pt-28 pb-10 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex flex-col">
            <span className="paren-label mb-6 text-[var(--text-secondary)]">Navigation</span>

            <button
              type="button"
              onClick={() => scrollToSection('projects')}
              className="border-t border-[var(--border-rule)] py-4 text-left text-[clamp(2rem,8vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              Selected Work
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('craft')}
              className="border-t border-[var(--border-rule)] py-4 text-left text-[clamp(2rem,8vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              Craft &amp; Kit
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('about-intro')}
              className="border-t border-[var(--border-rule)] py-4 text-left text-[clamp(2rem,8vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              About
            </button>

            <Link
              to="/design"
              className="border-t border-[var(--border-rule)] py-4 text-left text-[clamp(2rem,8vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              Design Archive
            </Link>

            <Link
              to="/photography/southframes"
              className="border-t border-[var(--border-rule)] py-4 text-left text-[clamp(2rem,8vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              Southframes
            </Link>

            <Link
              to="/photography/minindu"
              className="border-t border-[var(--border-rule)] py-4 text-left text-[clamp(2rem,8vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              Photography
            </Link>

            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="border-y border-[var(--border-rule)] py-4 text-left text-[clamp(2rem,8vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              Contact
            </button>
          </div>

          <div className="mt-10 flex flex-col gap-2">
            <a
              href={`mailto:${site.email}`}
              className="w-fit border-b border-[var(--border-medium)] pb-0.5 font-archivo text-xs font-medium tracking-[0.06em] uppercase text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              {site.email}
            </a>
            <span className="font-archivo text-[11px] tracking-[0.06em] uppercase text-[var(--text-secondary)]">
              {site.location}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
