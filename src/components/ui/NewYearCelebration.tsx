import { useEffect, useRef, useState } from 'react';
import './NewYearCelebration.css';

const START = new Date(2026, 11, 31).getTime();
const END = new Date(2027, 0, 8).getTime();
const INTRO_SEEN_KEY = 'ny2027-intro-seen';
const COLORS = ['#ffc66d', '#ff727d', '#8ee9ff', '#d3a6ff', '#ffe6ad'];

interface Point {
  x: number;
  y: number;
}

interface Particle extends Point {
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
  size: number;
  shimmer: number;
  trail: Point[];
}

interface Rocket extends Point {
  originX: number;
  targetX: number;
  targetY: number;
  age: number;
  duration: number;
  color: string;
  trail: Point[];
}

function Fireworks() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;
    let nextLaunch = 0;
    let launches = 0;
    let particles: Particle[] = [];
    let rockets: Rocket[] = [];
    let flashes: { x: number; y: number; age: number; color: string }[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const launch = () => {
      const positions = [0.5, 0.22, 0.78, 0.38, 0.65];
      const targetX = width * (launches < 5 ? positions[launches] : 0.15 + Math.random() * 0.7);
      const originX = targetX + (Math.random() - 0.5) * width * 0.22;
      rockets.push({
        x: originX, y: height + 10, originX, targetX,
        targetY: height * (0.14 + Math.random() * 0.27),
        age: 0, duration: 1.05 + Math.random() * 0.3,
        color: COLORS[launches % COLORS.length], trail: [],
      });
      launches++;
    };

    const burst = (rocket: Rocket) => {
      const { x, y, color } = rocket;
      const count = width < 600 ? 90 : 140;
      const radius = Math.min(width * 0.3, height * 0.3, 240);
      const willow = launches % 3 === 0;
      flashes.push({ x, y, color, age: 0 });
      for (let i = 0; i < count; i++) {
        // Uniform spherical directions give the shell depth, not a flat ring.
        const azimuth = Math.random() * Math.PI * 2;
        const depth = Math.acos(2 * Math.random() - 1);
        const speed = radius * (0.7 + Math.random() * 0.5);
        particles.push({
          x, y,
          vx: Math.cos(azimuth) * Math.sin(depth) * speed,
          vy: Math.sin(azimuth) * Math.sin(depth) * speed,
          age: 0, life: (willow ? 2.8 : 1.8) + Math.random() * 1.2,
          color: i % 5 === 0 ? '#fff1cc' : willow ? '#ffd18a' : color,
          size: 0.7 + Math.random() * 1.1,
          shimmer: Math.random() * Math.PI * 2,
          trail: [],
        });
      }
      particles = particles.slice(-(width < 600 ? 500 : 850));
    };

    const drawTrail = (points: Point[], color: string, alpha: number, size: number) => {
      if (points.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      for (let i = 1; i < points.length; i++) {
        ctx.globalAlpha = alpha * (i / points.length);
        ctx.beginPath();
        ctx.moveTo(points[i - 1].x, points[i - 1].y);
        ctx.lineTo(points[i].x, points[i].y);
        ctx.stroke();
      }
    };

    const glow = (x: number, y: number, color: string, size: number, alpha: number) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * 0.08;
      ctx.beginPath();
      ctx.arc(x, y, size * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.25;
      ctx.beginPath();
      ctx.arc(x, y, size * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff6e3';
      ctx.beginPath();
      ctx.arc(x, y, size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    };

    const draw = (time: number) => {
      const step = lastTime ? Math.min((time - lastTime) / 1000, 0.04) : 1 / 60;
      lastTime = time;
      elapsed += step;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      if (elapsed >= nextLaunch) {
        launch();
        nextLaunch = elapsed + (launches < 5 ? 0.35 : 0.9 + Math.random() * 0.7);
      }
      for (const rocket of rockets) {
        rocket.age += step;
        rocket.trail.push({ x: rocket.x, y: rocket.y });
        if (rocket.trail.length > 14) rocket.trail.shift();
        const progress = Math.min(rocket.age / rocket.duration, 1);
        const eased = 1 - Math.pow(1 - progress, 1.7);
        rocket.x = rocket.originX + (rocket.targetX - rocket.originX) * eased;
        rocket.y = height + 10 + (rocket.targetY - height - 10) * eased;
        drawTrail(rocket.trail, '#ffc66d', 0.8, 1.8);
        glow(rocket.x, rocket.y, '#ffb84f', 2.6, 1);
        if (progress === 1) burst(rocket);
      }
      rockets = rockets.filter((rocket) => rocket.age < rocket.duration);
      particles = particles.filter((particle) => particle.age < particle.life);
      for (const particle of particles) {
        particle.trail.push({ x: particle.x, y: particle.y });
        if (particle.trail.length > 7) particle.trail.shift();
        const drag = Math.exp(-1.05 * step);
        particle.vx *= drag;
        particle.vy = particle.vy * drag + 46 * step;
        particle.x += particle.vx * step;
        particle.y += particle.vy * step;
        particle.age += step;
        const fade = Math.pow(Math.max(0, 1 - particle.age / particle.life), 0.7);
        const shimmer = particle.age > 0.8 ? 0.65 + Math.sin(particle.age * 22 + particle.shimmer) * 0.35 : 1;
        drawTrail(particle.trail, particle.color, fade * 0.6, particle.size);
        glow(particle.x, particle.y, particle.color, particle.size, fade * shimmer);
      }
      for (const flash of flashes) {
        flash.age += step;
        const radius = 16 + flash.age * 200;
        const gradient = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, radius);
        gradient.addColorStop(0, flash.color);
        gradient.addColorStop(1, 'transparent');
        ctx.globalAlpha = Math.max(0, 1 - flash.age / 0.3) * 0.35;
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      flashes = flashes.filter((flash) => flash.age < 0.3);
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };

    const updateMotion = () => {
      cancelAnimationFrame(frame);
      lastTime = 0;
      if (motion.matches) {
        particles = [];
        rockets = [];
        flashes = [];
        ctx.clearRect(0, 0, width, height);
      }
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
    };

    resize();
    updateMotion();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', updateMotion);
    motion.addEventListener('change', updateMotion);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', updateMotion);
      motion.removeEventListener('change', updateMotion);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="new-year-fireworks pointer-events-none fixed inset-0 z-[55] h-full w-full" />;
}

function CelebrationIntro() {
  return (
    <div className="new-year-intro" aria-hidden="true">
      <div className="new-year-intro__halo" />
      <div className="new-year-intro__content">
        <p className="new-year-intro__eyebrow">A new year. A new perspective.</p>
        <div className="new-year-intro__year">
          {'2027'.split('').map((digit, index) => (
            <span key={index} style={{ animationDelay: `${0.65 + index * 0.12}s` }}>{digit}</span>
          ))}
        </div>
        <div className="new-year-intro__rule" />
        <p className="new-year-intro__greeting">Happy New Year</p>
        <p className="new-year-intro__note">Make every moment a masterpiece.</p>
      </div>
    </div>
  );
}

export function NewYearCelebration() {
  const [now, setNow] = useState(() => Date.now());
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return !window.sessionStorage.getItem(INTRO_SEEN_KEY);
    } catch {
      return true;
    }
  });
  const live = now >= START && now < END;

  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    const boundary = now < START ? START : now < END ? END : null;
    if (boundary === null) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(boundary - now, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [now]);

  useEffect(() => {
    if (!live || !showIntro) return;
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors in restricted contexts.
    }
    const timer = window.setTimeout(() => setShowIntro(false), 6500);
    return () => window.clearTimeout(timer);
  }, [live, showIntro]);

  if (!live) return null;

  return (
    <>
      {showIntro && <CelebrationIntro />}
      <Fireworks />
    </>
  );
}
