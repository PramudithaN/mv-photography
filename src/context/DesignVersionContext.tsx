import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type DesignVersion = 'new' | 'previous';

interface DesignVersionContextValue {
  designVersion: DesignVersion;
  setDesignVersion: (version: DesignVersion) => void;
  toggleDesignVersion: () => void;
}

const STORAGE_KEY = 'mv_design_version';

function resolveInitialVersion(): DesignVersion {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlParam = params.get('design')?.toLowerCase();
    if (urlParam === 'previous' || urlParam === 'old' || urlParam === 'classic') {
      return 'previous';
    }
    if (urlParam === 'new') {
      return 'new';
    }
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'previous' || stored === 'new') {
      return stored;
    }
  } catch {
    // Ignore storage/URL access errors
  }
  return 'new';
}

const DesignVersionContext = createContext<DesignVersionContextValue | null>(null);

export function DesignVersionProvider({ children }: { children: ReactNode }) {
  const [designVersion, setDesignVersionState] = useState<DesignVersion>(resolveInitialVersion);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, designVersion);
    } catch {
      // Ignore storage quota errors
    }
  }, [designVersion]);

  const setDesignVersion = (version: DesignVersion) => {
    if (version === designVersion) return;
    setDesignVersionState(version);
    try {
      const url = new URL(window.location.href);
      if (version === 'previous') {
        url.searchParams.set('design', 'previous');
      } else {
        url.searchParams.delete('design');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleDesignVersion = () => {
    setDesignVersion(designVersion === 'new' ? 'previous' : 'new');
  };

  return (
    <DesignVersionContext.Provider
      value={{ designVersion, setDesignVersion, toggleDesignVersion }}
    >
      {children}
    </DesignVersionContext.Provider>
  );
}

export function useDesignVersion() {
  const ctx = useContext(DesignVersionContext);
  if (!ctx) {
    throw new Error('useDesignVersion must be used within DesignVersionProvider');
  }
  return ctx;
}
