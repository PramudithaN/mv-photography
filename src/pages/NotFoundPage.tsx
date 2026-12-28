import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useSeo } from '../utils/seo';

export function NotFoundPage() {
  const { pathname } = useLocation();

  useSeo({
    title: '404 · Page Not Found',
    description: 'The requested page could not be found on Minindu Vithanage Studio.',
    path: pathname || '/404',
    robots: 'noindex, follow',
  });

  return (
    <main className="flex min-h-[82vh] items-center justify-center bg-[var(--bg-primary)] px-6 pt-28 pb-24 text-[var(--text-primary)]">
      <div className="w-full max-w-2xl border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-card)] p-8 sm:p-14">
        <span className="paren-label text-[var(--accent-primary)]">Error 404 · Not Found</span>
        <h1
          className="mt-4 text-[clamp(2.5rem,7vw,5.25rem)] font-medium leading-[0.94] tracking-[-0.03em] text-[var(--text-primary)]"
          style={{ fontFamily: 'var(--font-space)' }}
        >
          Frame Missing<span className="text-[var(--accent-primary)]">.</span>
        </h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          The route <code className="font-mono text-[var(--text-primary)]">{pathname}</code> does not exist in this archive. Return home or browse the design and photography collections below.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className="btn-pamidor-dark">
            <ArrowLeft className="h-4 w-4" />
            <span>Back Home</span>
          </Link>
          <Link to="/design" className="btn-pamidor-outline">
            <span>Design Archive</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/photography/southframes" className="btn-pamidor-outline">
            <span>Southframes</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/photography/minindu" className="btn-pamidor-outline">
            <span>Photography</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </main>
  );
}
