import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ExplodedCameraStage } from '../components/camera/ExplodedCameraStage';
import { AboutContactSection } from '../components/home/AboutContactSection';
import { scrollToHomeSection } from '../utils/scrollToSection';

export function HomePage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => {
      scrollToHomeSection(id, 'smooth');
    }, 100);
    return () => window.clearTimeout(timer);
  }, [hash]);

  return (
    <main>
      <ExplodedCameraStage />
      <AboutContactSection />
    </main>
  );
}
