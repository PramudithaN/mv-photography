import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ExplodedCameraStage } from '../components/camera/ExplodedCameraStage';
import { DesignShowcaseSection } from '../components/home/DesignShowcaseSection';
import { PhotographySplitPortal } from '../components/home/PhotographySplitPortal';
import { AboutContactSection } from '../components/home/AboutContactSection';

export function HomePage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [hash]);

  return (
    <main>
      <ExplodedCameraStage />
      <DesignShowcaseSection />
      <PhotographySplitPortal />
      <AboutContactSection />
    </main>
  );
}
