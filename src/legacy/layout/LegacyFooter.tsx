import { Link } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { SocialIcon } from '../../components/ui/SocialIcon';

export function LegacyFooter() {
  const { site } = usePortfolio();
  const year = new Date().getFullYear();

  return (
    <footer
      data-cursor-invert="true"
      className="relative z-20 bg-[#050504] text-white"
    >
      <div className="h-px w-full bg-white/10" />

      <div className="mx-auto max-w-[1440px] px-6 pt-16 pb-10 sm:px-10 lg:px-16 lg:pt-24">
        {/* Oversized Pamidor-style Full-Width Wordmark */}
        <div className="pr-2">
          <Link
            to="/"
            className="block select-none whitespace-nowrap text-[clamp(2rem,8.8vw,8.25rem)] font-medium leading-[0.88] tracking-[-0.04em] uppercase text-white transition-colors duration-300 hover:text-[var(--accent-primary)]"
            data-cursor="HOME"
          >
            {site.brandWordmark}<sup className="ml-1 align-top text-[0.26em] font-normal">®</sup>
          </Link>
        </div>

        {/* Middle Split Row */}
        <div className="mt-14 flex flex-col justify-between gap-10 border-t border-white/10 pt-10 lg:mt-20 lg:flex-row lg:items-end">
          <p className="max-w-xl text-[clamp(1.25rem,2.6vw,2.25rem)] font-medium leading-[1.15] tracking-[-0.015em] uppercase text-white">
            Somewhere between structure and instinct.
          </p>

          <div className="flex flex-col items-start gap-5 lg:items-end">
            <a
              href={`mailto:${site.email}`}
              className="border-b border-white/25 pb-0.5 font-archivo text-xs font-medium tracking-[0.08em] uppercase text-white transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] sm:text-sm"
            >
              {site.email}
            </a>

            {/* Social Icons */}
            <div className="flex flex-wrap items-center gap-4">
              {site.socials.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="inline-flex h-10 w-10 items-center justify-center border border-white/15 text-white transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                >
                  <SocialIcon id={social.id} className="h-4 w-4" />
                </a>
              ))}
            </div>

            {/* Utility Links */}
            <div className="flex flex-wrap items-center gap-5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#9E9991]">
              <Link to="/design" className="transition-colors hover:text-[var(--accent-primary)]">
                Design
              </Link>
              <Link
                to="/photography/southframe"
                className="transition-colors hover:text-[var(--accent-primary)]"
              >
                Southframes
              </Link>
              <Link
                to="/photography/minindu"
                className="transition-colors hover:text-[var(--accent-primary)]"
              >
                Minindu Vithanage Photography
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 font-archivo text-[11px] tracking-[0.05em] text-[#9E9991] sm:flex-row sm:items-center">
          <span>© {year} {site.name} · {site.studioName}. All rights reserved.</span>
          <span className="uppercase">{site.location}</span>
        </div>
      </div>
    </footer>
  );
}
