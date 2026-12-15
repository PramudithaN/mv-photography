import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

export function ViewfinderCursor() {
  const { pathname } = useLocation();
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const [label, setLabel] = useState<string>('');
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);

  // Reset sticky cursor badges whenever route changes
  useEffect(() => {
    setLabel('');
    setActive(false);
  }, [pathname]);

  useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || prefersReduced) return;

    document.body.classList.add('custom-cursor-enabled');

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let rafId = 0;

    const handleMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>('[data-cursor], a, button, [role="button"]');
      if (interactive) {
        const customLabel = interactive.getAttribute('data-cursor') || '';
        setLabel(customLabel);
        setActive(true);
      } else {
        setLabel('');
        setActive(false);
      }
    };

    const handleReset = () => {
      setLabel('');
      setActive(false);
    };

    const handleLeave = () => setVisible(false);

    const tick = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      }
      if (reticleRef.current) {
        reticleRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleReset, { passive: true });
    window.addEventListener('keydown', handleReset, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('custom-cursor-enabled');
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleReset);
      window.removeEventListener('keydown', handleReset);
      document.removeEventListener('mouseleave', handleLeave);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const hasLabel = Boolean(label);

  return (
    <>
      {/* Outer viewfinder corner bracket frame */}
      <div
        ref={reticleRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[90] hidden md:flex items-center justify-center transition-opacity duration-200"
        style={{
          opacity: visible ? 1 : 0,
        }}
      >
        <div
          className="relative flex items-center justify-center transition-all duration-300"
          style={{
            width: hasLabel ? 92 : active ? 46 : 30,
            height: hasLabel ? 36 : active ? 46 : 30,
            backgroundColor: hasLabel ? 'rgba(139, 30, 45, 0.14)' : 'transparent',
            backdropFilter: hasLabel ? 'blur(6px)' : 'none',
            borderRadius: hasLabel ? '2px' : '0px',
          }}
        >
          {/* Top-left viewfinder bracket */}
          <span
            className="absolute left-0 top-0 h-2.5 w-2.5 border-l border-t transition-colors duration-200"
            style={{ borderColor: active ? 'var(--accent-bright)' : 'rgba(20,20,23,0.45)' }}
          />
          {/* Top-right viewfinder bracket */}
          <span
            className="absolute right-0 top-0 h-2.5 w-2.5 border-r border-t transition-colors duration-200"
            style={{ borderColor: active ? 'var(--accent-bright)' : 'rgba(20,20,23,0.45)' }}
          />
          {/* Bottom-left viewfinder bracket */}
          <span
            className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l transition-colors duration-200"
            style={{ borderColor: active ? 'var(--accent-bright)' : 'rgba(20,20,23,0.45)' }}
          />
          {/* Bottom-right viewfinder bracket */}
          <span
            className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b border-r transition-colors duration-200"
            style={{ borderColor: active ? 'var(--accent-bright)' : 'rgba(20,20,23,0.45)' }}
          />

          {hasLabel && (
            <span
              className="font-mono text-[10px] tracking-[0.22em] uppercase"
              style={{ color: 'var(--text-primary)' }}
            >
              {label}
            </span>
          )}
        </div>
      </div>

      {/* Crisp center focus dot */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[91] hidden md:block rounded-full transition-opacity duration-200"
        style={{
          width: hasLabel ? 0 : 5,
          height: hasLabel ? 0 : 5,
          opacity: visible && !hasLabel ? 1 : 0,
          backgroundColor: active ? 'var(--accent-bright)' : 'var(--text-primary)',
          boxShadow: active ? '0 0 8px var(--accent-glow)' : 'none',
        }}
      />
    </>
  );
}
