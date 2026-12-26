import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { isWebKitEngine } from '../../utils/browser';

const IS_WEBKIT = isWebKitEngine();

export function ViewfinderCursor() {
  const { pathname } = useLocation();
  const { theme } = useTheme();
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const visibleRef = useRef(false);
  const [label, setLabel] = useState<string>('');
  const [active, setActive] = useState(false);
  const [isLightSurface, setIsLightSurface] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setLabel('');
    setActive(false);
  }, [pathname, theme]);

  useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || prefersReduced) return;

    document.body.classList.add('custom-cursor-enabled');

    let mouseX = lastPosRef.current?.x ?? window.innerWidth / 2;
    let mouseY = lastPosRef.current?.y ?? window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let rafId = 0;
    let running = false;

    const wake = () => {
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      lastPosRef.current = { x: mouseX, y: mouseY };

      if (!visibleRef.current) {
        visibleRef.current = true;
        ringX = mouseX;
        ringY = mouseY;
        if (reticleRef.current) {
          reticleRef.current.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
        setVisible(true);
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      }
      wake();

      const target = e.target as HTMLElement | null;
      const inInvertedDark = Boolean(target?.closest('[data-cursor-invert="true"]'));
      const inExplicitLight = Boolean(target?.closest('[data-cursor-light="true"]'));
      if (theme === 'light') {
        setIsLightSurface(!inInvertedDark);
      } else {
        setIsLightSurface(inExplicitLight);
      }

      const interactive = target?.closest<HTMLElement>('[data-cursor], a, button, [role="button"]');
      if (interactive) {
        setLabel(interactive.getAttribute('data-cursor') || '');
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

    const handleLeave = () => {
      visibleRef.current = false;
      setVisible(false);
    };

    const tick = () => {
      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      ringX += dx * 0.16;
      ringY += dy * 0.16;

      if (reticleRef.current) {
        reticleRef.current.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
        rafId = requestAnimationFrame(tick);
      } else {
        ringX = mouseX;
        ringY = mouseY;
        if (reticleRef.current) {
          reticleRef.current.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
        running = false;
        rafId = 0;
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleReset, { passive: true });
    window.addEventListener('keydown', handleReset, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      document.body.classList.remove('custom-cursor-enabled');
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleReset);
      window.removeEventListener('keydown', handleReset);
      document.removeEventListener('mouseleave', handleLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pathname, theme]);

  const hasLabel = Boolean(label);
  const bracketColor = active
    ? 'var(--accent-primary)'
    : isLightSurface
      ? 'rgba(10, 10, 10, 0.5)'
      : 'rgba(239, 238, 235, 0.65)';

  return (
    <>
      {/* Sharp 0px viewfinder bracket frame */}
      <div
        ref={reticleRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[9998] hidden items-center justify-center transition-opacity duration-200 md:flex"
        style={{ opacity: visible ? 1 : 0 }}
      >
        <div
          className="relative flex items-center justify-center transition-all duration-300"
          style={{
            width: hasLabel ? 92 : active ? 38 : 26,
            height: hasLabel ? 30 : active ? 38 : 26,
            backgroundColor: hasLabel
              ? IS_WEBKIT
                ? 'rgba(209, 36, 36, 0.88)'
                : 'rgba(209, 36, 36, 0.28)'
              : 'transparent',
            backdropFilter: hasLabel && !IS_WEBKIT ? 'blur(8px)' : 'none',
            WebkitBackdropFilter: hasLabel && !IS_WEBKIT ? 'blur(8px)' : 'none',
            borderRadius: '0px',
          }}
        >
          <span
            className="absolute left-0 top-0 h-2.5 w-2.5 border-l border-t transition-colors duration-200"
            style={{ borderColor: bracketColor }}
          />
          <span
            className="absolute right-0 top-0 h-2.5 w-2.5 border-r border-t transition-colors duration-200"
            style={{ borderColor: bracketColor }}
          />
          <span
            className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l transition-colors duration-200"
            style={{ borderColor: bracketColor }}
          />
          <span
            className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b border-r transition-colors duration-200"
            style={{ borderColor: bracketColor }}
          />

          {hasLabel && (
            <span
              className="font-archivo text-[10px] font-bold tracking-[0.16em] uppercase"
              style={{
                color: '#FFFFFF',
                textShadow: '0 1px 4px rgba(10, 10, 10, 0.45)',
              }}
            >
              {label}
            </span>
          )}
        </div>
      </div>

      {/* Crisp square center focus dot (0px radius) */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[9999] hidden transition-opacity duration-200 md:block"
        style={{
          width: hasLabel ? 0 : 4,
          height: hasLabel ? 0 : 4,
          opacity: visible && !hasLabel ? 1 : 0,
          boxShadow: isLightSurface ? 'none' : '0 0 4px rgba(0, 0, 0, 0.65)',
          backgroundColor: active
            ? 'var(--accent-primary)'
            : isLightSurface
              ? '#0A0A0A'
              : '#EFEEEB',
        }}
      />
    </>
  );
}
