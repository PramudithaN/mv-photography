import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { UnifiedCameraHome } from '../components/home/UnifiedCameraHome';
import { LegacyUnifiedCameraHome } from '../legacy/home/LegacyUnifiedCameraHome';
import { useDesignVersion } from '../context/DesignVersionContext';
import { scrollToHomeSection } from '../utils/scrollToSection';

export function HomePage() {
  const { hash } = useLocation();
  const { designVersion } = useDesignVersion();

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => {
      scrollToHomeSection(id, 'smooth');
    }, 100);
    return () => window.clearTimeout(timer);
  }, [hash, designVersion]);

  return (
    <main>
      {designVersion === 'previous' ? <LegacyUnifiedCameraHome /> : <UnifiedCameraHome />}
    </main>
  );
}
