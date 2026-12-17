import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { SITE_INFO } from '../../data/site';
import { SocialIcon } from '../ui/SocialIcon';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="border-t bg-[var(--bg-primary)]"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-[var(--accent-bright)]" />
              <span className="font-display text-sm font-semibold tracking-[0.24em] uppercase">
                {SITE_INFO.name}
              </span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              {SITE_INFO.tagline} Operating globally from Colombo across brand design, Southframe
              commercial production, and personal photographic studies.
            </p>
          </div>

          <div className="md:col-span-3">
            <div className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--text-muted)]">
              Divisions
            </div>
            <ul className="mt-4 space-y-1 text-sm">
              <li>
                <Link
                  to="/design"
                  className="inline-flex min-h-[44px] items-center text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Design Moodboards
                </Link>
              </li>
              <li>
                <Link
                  to="/#design"
                  className="inline-flex min-h-[44px] items-center text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Design Showcase (3D Story)
                </Link>
              </li>
              <li>
                <Link
                  to="/photography/southframe"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-bright)]"
                >
                  Southframe Studio <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  to="/photography/minindu"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-bright)]"
                >
                  Minindu Vithanage Photography <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <div className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--text-muted)]">
              Channels
            </div>
            <ul className="mt-4 space-y-1 text-sm">
              {SITE_INFO.socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex min-h-[44px] items-center justify-between border-b border-[var(--border-subtle)] py-2 text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <SocialIcon id={social.id} className="h-3.5 w-3.5 shrink-0 opacity-80 group-hover:text-[var(--accent-bright)] group-hover:opacity-100" />
                      <span>{social.label}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)] group-hover:text-[var(--accent-bright)]">
                      {social.handle}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 font-mono text-[11px] text-[var(--text-muted)] sm:flex-row sm:items-center">
          <span>© {year} Minindu Vithanage · Southframe. All rights reserved.</span>
          <span className="tracking-[0.16em] uppercase">
            35MM · FULL FRAME · DESIGNED WITH PRECISION
          </span>
        </div>
      </div>
    </footer>
  );
}
