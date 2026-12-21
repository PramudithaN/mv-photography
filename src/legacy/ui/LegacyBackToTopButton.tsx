import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function LegacyBackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 420);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Back to top"
      data-cursor="TOP"
      className={`group fixed right-5 bottom-5 z-40 flex h-11 items-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3.5 font-archivo text-[10px] font-medium tracking-[0.14em] uppercase text-[var(--bg-primary)] shadow-[0_14px_30px_-8px_rgba(0,0,0,0.45)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white sm:right-8 sm:bottom-8 ${
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ArrowUp className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" />
      <span className="hidden sm:inline">Top</span>
    </button>
  );
}
