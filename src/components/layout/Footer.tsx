import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { SocialIcon } from '../ui/SocialIcon';

export function Footer() {
  const { site } = usePortfolio();
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      data-cursor-invert="true"
      className="relative z-20 bg-[#050504] text-white"
    >
      <div className="h-px w-full bg-white/10" />

      <div className="mx-auto max-w-[1440px] px-6 pt-16 pb-10 sm:px-10 lg:px-16 lg:pt-24">
        {/* Oversized Full-Width Wordmark with optically aligned registered mark */}
        <div className="pr-2">
          <Link
            to="/"
            className="inline-flex items-start select-none whitespace-nowrap text-[clamp(1.2rem,7.2vw,8rem)] font-medium leading-[0.88] tracking-[-0.04em] uppercase text-white transition-colors duration-300 hover:text-[var(--accent-primary)]"
            data-cursor="HOME"
          >
            <span>{site.brandWordmark}</span>
            <span className="ml-1 mt-[0.06em] text-[0.22em] font-normal leading-none">®</span>
          </Link>
        </div>

        {/* Middle Split Row */}
        <div className="mt-12 flex flex-col justify-between gap-8 border-t border-white/10 pt-8 lg:mt-16 lg:flex-row lg:items-end">
          <div>
            <p className="max-w-xl text-[clamp(1.15rem,2.4vw,2rem)] font-medium leading-[1.15] tracking-[-0.015em] uppercase text-white">
              Somewhere between structure and instinct.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#9E9991]">
              <Link to="/design" className="transition-colors hover:text-[var(--accent-primary)]">
                Design Archive
              </Link>
              <Link
                to="/photography/southframes"
                className="transition-colors hover:text-[var(--accent-primary)]"
              >
                Southframes Studio
              </Link>
              <Link
                to="/photography/minindu"
                className="transition-colors hover:text-[var(--accent-primary)]"
              >
                Minindu Vithanage Photography
              </Link>
            </div>
          </div>

          <div className="flex w-full items-center justify-between gap-4 lg:w-auto lg:flex-col lg:items-end lg:gap-4">
            {/* Reserved optical dock where the 3D camera lands at the bottom of the page */}
            <div
              id="footer-camera-anchor"
              aria-hidden="true"
              className="pointer-events-none order-2 h-24 w-28 shrink-0 sm:h-24 sm:w-36 lg:order-1 lg:h-28 lg:w-48"
            />
            <div className="order-1 flex flex-col items-start gap-3 lg:order-2 lg:items-end lg:gap-4">
              <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2.5">
                {site.socials.map((social, idx) => (
                  <a
                    key={`${social.id}-${social.handle || idx}`}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={`${social.label} (${social.handle})`}
                    title={`${social.label}: ${social.handle}`}
                    className="inline-flex h-8 w-8 items-center justify-center border border-white/15 text-white/85 transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] sm:h-9 sm:w-9"
                  >
                    <SocialIcon id={social.id} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </a>
                ))}
              </div>

              <button
                type="button"
                onClick={scrollToTop}
                data-cursor="TOP"
                className="inline-flex items-center gap-2 border border-white/20 px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-white/90 transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span>Back to Top</span>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 font-archivo text-[11px] tracking-[0.05em] text-[#9E9991] sm:flex-row sm:items-center">
          <span>
            © {year} {site.name} · {site.studioName}. All rights reserved.
          </span>
          <span className="uppercase">{site.location}</span>
        </div>
      </div>
    </footer>
  );
}
