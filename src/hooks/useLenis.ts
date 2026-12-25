import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { isWebKitEngine } from '../utils/browser';

export function useLenis(disabled = false) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Safari / iOS WebKit already has hardware-composited inertial scrolling;
    // hijacking wheel/touch events with Lenis fights WebKit's compositor and causes scroll jank.
    if (disabled || prefersReduced || isWebKitEngine()) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [disabled]);

  return lenisRef;
}
