import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { isWebKitEngine } from '../../utils/browser';

const IS_WEBKIT = isWebKitEngine();
const SNOW_END = new Date(2026, 11, 31).getTime();

function createSoftFlakeSprite(rgb: string): HTMLCanvasElement {
  const size = 32;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sctx = sprite.getContext('2d');
  if (sctx) {
    const half = size / 2;
    const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(${rgb}, 1)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, size, size);
  }
  return sprite;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  alpha: number;
  blur: boolean;
}

function createFlake(w: number, h: number, randomY: boolean): Snowflake {
  const depth = Math.random();
  const isForeground = depth > 0.86;
  const r = isForeground ? 2.4 + Math.random() * 1.8 : 0.9 + depth * 1.7;
  return {
    x: Math.random() * w,
    y: randomY ? Math.random() * h : -10 - Math.random() * 30,
    r,
    vy: 0.35 + depth * 0.95,
    vx: -0.15 + Math.random() * 0.3,
    phase: Math.random() * Math.PI * 2,
    swayAmp: 0.25 + Math.random() * 0.55,
    swayFreq: 0.008 + Math.random() * 0.012,
    alpha: isForeground ? 0.32 + Math.random() * 0.22 : 0.25 + depth * 0.5,
    blur: isForeground,
  };
}

/**
 * Seasonal winter snowfall overlay (pointer-events-none, respects reduced motion).
 */
export function SeasonalFrost() {
  const snowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const [active, setActive] = useState(() => Date.now() < SNOW_END);

  useEffect(() => {
    const now = Date.now();
    if (now >= SNOW_END) {
      setActive(false);
      return;
    }
    const timer = window.setTimeout(
      () => setActive(false),
      Math.min(SNOW_END - now, 2_147_483_647)
    );
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = snowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = IS_WEBKIT ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = IS_WEBKIT ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const maxFlakes = IS_WEBKIT ? 50 : 85;
    const minFlakes = IS_WEBKIT ? 28 : 36;
    const count = Math.min(maxFlakes, Math.max(minFlakes, Math.round((width * height) / (IS_WEBKIT ? 28000 : 22000))));
    const flakes: Snowflake[] = Array.from({ length: count }, () => createFlake(width, height, true));
    const darkSprite = IS_WEBKIT ? createSoftFlakeSprite('222, 240, 255') : null;
    const lightSprite = IS_WEBKIT ? createSoftFlakeSprite('130, 170, 212') : null;

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);
      const isLight = themeRef.current === 'light';
      const solidColor = isLight ? 'rgb(125, 165, 208)' : 'rgb(236, 246, 255)';
      const sprite = isLight ? lightSprite : darkSprite;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (animate) {
          f.phase += f.swayFreq;
          f.x += f.vx + Math.sin(f.phase) * f.swayAmp;
          f.y += f.vy;

          if (f.y > height + 12) {
            flakes[i] = createFlake(width, height, false);
          } else if (f.x < -12) {
            f.x = width + 10;
          } else if (f.x > width + 12) {
            f.x = -10;
          }
        }

        if (IS_WEBKIT) {
          ctx.globalAlpha = f.alpha;
          if (f.blur && sprite) {
            const d = f.r * 3.8;
            ctx.drawImage(sprite, f.x - d / 2, f.y - d / 2, d, d);
          } else {
            ctx.fillStyle = solidColor;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.beginPath();
          if (f.blur) {
            const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.9);
            const rgb = isLight ? '130, 170, 212' : '222, 240, 255';
            grad.addColorStop(0, `rgba(${rgb}, ${f.alpha})`);
            grad.addColorStop(1, `rgba(${rgb}, 0)`);
            ctx.fillStyle = grad;
            ctx.arc(f.x, f.y, f.r * 1.9, 0, Math.PI * 2);
          } else {
            const rgb = isLight ? '125, 165, 208' : '236, 246, 255';
            ctx.fillStyle = `rgba(${rgb}, ${f.alpha})`;
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }
      if (IS_WEBKIT) ctx.globalAlpha = 1;
    };

    if (reducedMotion) {
      drawFrame(false);
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = 0;
    let paused = document.hidden;

    const loop = () => {
      if (!paused) {
        drawFrame(true);
        rafId = requestAnimationFrame(loop);
      }
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={snowCanvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55]"
    />
  );
}
