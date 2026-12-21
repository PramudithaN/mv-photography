import { useEffect, useState } from 'react';
import { History, Sparkles } from 'lucide-react';
import { useDesignVersion } from '../../context/DesignVersionContext';

export function DesignVersionSwitcher() {
  const { designVersion, setDesignVersion } = useDesignVersion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const syncMenuState = () => {
      setMenuOpen(document.body.dataset.menuOpen === 'true');
    };
    syncMenuState();
    const observer = new MutationObserver(syncMenuState);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-menu-open'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => setFooterVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [designVersion]);

  if (menuOpen || footerVisible) return null;

  return (
    <div
      role="group"
      aria-label="Switch website design version"
      className="fixed left-4 bottom-4 z-30 inline-flex items-center border border-[var(--border-strong)] bg-[var(--bg-primary)]/95 p-0.5 shadow-[0_14px_30px_-8px_rgba(0,0,0,0.45)] backdrop-blur-md sm:left-8 sm:bottom-8 sm:p-1"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <button
        type="button"
        onClick={() => setDesignVersion('new')}
        aria-pressed={designVersion === 'new'}
        data-cursor="NEW"
        className={`inline-flex h-7 items-center gap-1 px-2 font-archivo text-[9px] font-medium tracking-[0.07em] uppercase transition-colors sm:h-8 sm:gap-1.5 sm:px-3 sm:text-[10px] sm:tracking-[0.08em] ${
          designVersion === 'new'
            ? 'bg-[var(--accent-primary)] text-white'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>New Design</span>
      </button>

      <button
        type="button"
        onClick={() => setDesignVersion('previous')}
        aria-pressed={designVersion === 'previous'}
        data-cursor="OLD"
        className={`inline-flex h-7 items-center gap-1 px-2 font-archivo text-[9px] font-medium tracking-[0.07em] uppercase transition-colors sm:h-8 sm:gap-1.5 sm:px-3 sm:text-[10px] sm:tracking-[0.08em] ${
          designVersion === 'previous'
            ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        <History className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Old Design</span>
      </button>
    </div>
  );
}
