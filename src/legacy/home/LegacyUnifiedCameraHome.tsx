import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Copy, Globe, Phone } from 'lucide-react';
import { type CameraLayerId } from '../../data/cameraParts';
import { usePortfolio } from '../../context/PortfolioContext';
import { useTheme } from '../../context/ThemeContext';
import { MININDU_PHOTOS } from '../../data/minindu';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { assetUrl } from '../../utils/assetPath';
import { scrollToHomeSection } from '../../utils/scrollToSection';
import { LegacySelectedProjectsSection } from './LegacySelectedProjectsSection';
import { LegacySkillsetBandSection } from './LegacySkillsetBandSection';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Returns 0 -> 1 -> 0 based on how centered `el` is inside the viewport.
 * Immune to dynamic page height (e.g. expanding accordions) and viewport aspect changes.
 */
function sectionInfluence(el: HTMLElement | null, vh: number): number {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const center = rect.top + rect.height * 0.5;
  const dist = Math.abs(center - vh * 0.5);
  const halfSpan = rect.height * 0.5 + vh * 0.45;
  return smoothstep(1 - dist / halfSpan);
}

function DesignGridOverlay({ opacity }: { opacity: number }) {
  if (opacity <= 0.01) return null;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      style={{ opacity: opacity * 0.45 }}
    >
      <line x1="720" y1="0" x2="720" y2="900" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="4 4" />
      <line x1="0" y1="450" x2="1440" y2="450" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="4 4" />
      <rect x="430" y="195" width="580" height="510" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" strokeDasharray="4 4" />
      <circle cx="1010" cy="240" r="120" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.75" />
      <circle cx="290" cy="330" r="105" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.75" />
      <circle cx="1080" cy="560" r="125" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.75" />
    </svg>
  );
}

function SocialIcon({ id, label }: { id?: string; label: string }) {
  const key = `${id ?? ''} ${label}`.toLowerCase();
  const cls = 'h-5 w-5 shrink-0';

  if (key.includes('instagram')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    );
  }
  if (key.includes('facebook')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
        <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
      </svg>
    );
  }
  if (key.includes('whatsapp')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.68-1.42 1.31-1.95 1.39-.5.08-1.13.11-1.83-.11-.42-.13-.96-.31-1.66-.61-2.92-1.26-4.82-4.2-4.96-4.39-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.01.9 2.15.07.15.12.32.02.51-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.3-.13.59.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.38z" />
      </svg>
    );
  }
  if (key.includes('behance')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
        <path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14H15.97c.13 3.211 3.483 3.312 4.588 2.029h3.168zm-7.686-4h4.965c-.105-1.547-1.136-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.988H0V5.021h6.953c5.476.081 5.58 5.444 2.72 6.906 3.461 1.26 3.577 8.061-3.207 8.061zM3 11h3.584c2.508 0 2.906-3-.312-3H3v3zm3.391 3H3v3.016h3.341c3.055 0 2.868-3.016.05-3.016z" />
      </svg>
    );
  }
  if (key.includes('pinterest')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
        <path d="M12 2C6.477 2 2 6.477 2 12c0 4.237 2.636 7.855 6.356 9.312-.088-.791-.167-2.005.035-2.868.181-.78 1.172-4.97 1.172-4.97s-.299-.6-.299-1.486c0-1.39.806-2.428 1.81-2.428.852 0 1.264.64 1.264 1.408 0 .858-.546 2.14-.828 3.33-.236.995.5 1.807 1.48 1.807 1.778 0 3.144-1.874 3.144-4.58 0-2.393-1.72-4.068-4.176-4.068-2.845 0-4.516 2.135-4.516 4.34 0 .859.331 1.781.745 2.281a.3.3 0 0 1 .069.288l-.278 1.133c-.044.183-.145.223-.335.134-1.249-.581-2.03-2.407-2.03-3.874 0-3.154 2.292-6.052 6.608-6.052 3.469 0 6.165 2.473 6.165 5.776 0 3.447-2.173 6.22-5.19 6.22-1.013 0-1.965-.525-2.291-1.148l-.623 2.378c-.226.869-.835 1.958-1.244 2.621.937.29 1.931.446 2.962.446 5.523 0 10-4.477 10-10S17.523 2 12 2z" />
      </svg>
    );
  }
  if (key.includes('linkedin')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    );
  }
  if (key.includes('youtube')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z" />
      </svg>
    );
  }
  if (key.includes('twitter') || key === 'x') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  return <Globe className={cls} aria-hidden="true" />;
}

const ADOBE_TOOLS: Record<'Ps' | 'Ai' | 'Ae' | 'Pr', { name: string }> = {
  Ps: { name: 'Photoshop' },
  Ai: { name: 'Illustrator' },
  Ae: { name: 'After Effects' },
  Pr: { name: 'Premiere Pro' },
};

function AdobeToolBadge({ code }: { code: 'Ps' | 'Ai' | 'Ae' | 'Pr' }) {
  const tool = ADOBE_TOOLS[code];
  return (
    <div
      title={tool.name}
      className="group relative flex h-11 w-11 items-center justify-center border border-white/35 bg-white/[0.08] font-sans text-[14px] font-semibold tracking-tight text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-[#7A0909]"
    >
      <span>{code}</span>
      <span className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#0A0A0A] px-2 py-0.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        {tool.name}
      </span>
    </div>
  );
}

interface CameraPose {
  px: number;
  py: number;
  pz: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  camX: number;
  camY: number;
  camZ: number;
  redBlend: number;
  wireAmount: number;
  solidAlpha: number;
  explode: number;
  canvasOpacity: number;
}

const EXPLODE_DELTAS: Record<string, { x?: number; y?: number; z?: number }> = {
  evfModule: { y: 0.62, z: -0.14 },
  topControls: { y: 0.34 },
  leftModule: { x: -0.46 },
  rightModule: { x: 0.46 },
  frontGrip: { x: -0.24, z: 0.32 },
  frontGlass: { z: 2.2 },
  focusBarrel: { z: 1.66 },
  apertureBarrel: { z: 1.15 },
  rearLensRing: { z: 0.68 },
  throatCollar: { z: 0.28 },
};

export function LegacyUnifiedCameraHome() {
  const { site, designMoodboards, southframePhotos, mininduPhotos } = usePortfolio();
  const { theme } = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const heroMosaicItems = (() => {
    const pool: Array<{ id: string; src: string; alt: string }> = [];
    const maxLen = Math.max(southframePhotos.length, designMoodboards.length, mininduPhotos.length);
    for (let i = 0; i < maxLen && pool.length < 32; i++) {
      if (southframePhotos[i]) {
        pool.push({
          id: `hm-sf-${southframePhotos[i].id}`,
          src: southframePhotos[i].thumbSrc || southframePhotos[i].src,
          alt: southframePhotos[i].alt,
        });
      }
      if (designMoodboards[i] && pool.length < 32) {
        pool.push({
          id: `hm-dw-${designMoodboards[i].id}`,
          src: designMoodboards[i].thumbSrc || designMoodboards[i].src,
          alt: designMoodboards[i].alt,
        });
      }
      if (mininduPhotos[i] && pool.length < 32) {
        pool.push({
          id: `hm-mv-${mininduPhotos[i].id}`,
          src: mininduPhotos[i].thumbSrc || mininduPhotos[i].src,
          alt: mininduPhotos[i].alt,
        });
      }
    }
    if (pool.length === 0) return [];
    const filled: typeof pool = [];
    while (filled.length < 32) {
      for (const item of pool) {
        filled.push(item);
        if (filled.length >= 32) break;
      }
    }
    return filled;
  })();

  const lensDomeRef = useRef<HTMLDivElement | null>(null);
  const lensInnerGridRef = useRef<HTMLDivElement | null>(null);
  const lensContainerRef = useRef<HTMLDivElement | null>(null);
  const lensSmoothedRef = useRef<{ x: number; y: number; initialized: boolean; opacity: number }>({
    x: 0,
    y: 0,
    initialized: false,
    opacity: 0,
  });
  const lastLensPointerRef = useRef<{ x: number; y: number; overCopy: boolean; active: boolean }>({
    x: 0,
    y: 0,
    overCopy: false,
    active: false,
  });
  const [lensWarpUrl, setLensWarpUrl] = useState<string>('');

  // Exact b3e2495 spherical displacement map for the curved liquid-glass lens
  useEffect(() => {
    try {
      const size = 384;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const img = ctx.createImageData(size, size);
      const data = img.data;
      const half = size / 2;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const dx = (x - half) / half;
          const dy = (y - half) / half;
          const dist = Math.sqrt(dx * dx + dy * dy);
          let r = 128;
          let g = 128;
          if (dist < 1 && dist > 0.001) {
            const strength = Math.pow(dist, 1.65) * (1 - Math.pow(dist, 5)) * 1.15;
            r = Math.round(128 - (dx / dist) * strength * 127);
            g = Math.round(128 - (dy / dist) * strength * 127);
          }
          const i = (y * size + x) * 4;
          data[i] = Math.max(0, Math.min(255, r));
          data[i + 1] = Math.max(0, Math.min(255, g));
          data[i + 2] = 128;
          data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      setLensWarpUrl(canvas.toDataURL('image/png'));
    } catch {
      // Fallback to unwarped dome if canvas unavailable
    }
  }, []);

  const updateLensPosition = (smoothStep = false) => {
    const dome = lensDomeRef.current;
    const inner = lensInnerGridRef.current;
    const container = lensContainerRef.current;
    const heroEl = heroSecRef.current;
    const ptr = lastLensPointerRef.current;
    const sm = lensSmoothedRef.current;

    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1440;
    const isDesktop = vw >= 1024;
    const LENS_HALF = 140; // 280px diameter
    const heroRect = heroEl?.getBoundingClientRect();
    const heroBottom = heroRect ? heroRect.bottom : vh;

    // Clip Hero mosaic & lens cleanly at the #about-intro section divider
    if (container) {
      const bottomInset = Math.max(0, vh - heroBottom);
      container.style.clipPath = `inset(0px 0px ${bottomInset}px 0px)`;
    }

    if (!dome) return;
    const targetOpacity = !isDesktop || !ptr.active ? 0 : ptr.overCopy ? 0.08 : 1;
    if (!sm.initialized && ptr.active) {
      sm.x = ptr.x;
      sm.y = ptr.y;
      sm.initialized = true;
    }

    if (smoothStep && sm.initialized) {
      sm.x = lerp(sm.x, ptr.x, 0.24);
      sm.y = lerp(sm.y, ptr.y, 0.24);
      sm.opacity = lerp(sm.opacity, targetOpacity, ptr.active ? 0.2 : 0.14);
    } else {
      sm.opacity = targetOpacity;
    }

    if (!isDesktop || (!ptr.active && sm.opacity <= 0.01)) {
      dome.style.opacity = '0';
      return;
    }

    const x = sm.x;
    const y = sm.y;
    dome.style.transform = `translate3d(${(x - LENS_HALF).toFixed(1)}px, ${(y - LENS_HALF).toFixed(1)}px, 0)`;
    dome.style.opacity = String(sm.opacity.toFixed(3));

    if (inner) {
      const zoom = 1.28;
      const offsetX = x - x * zoom - (x - LENS_HALF);
      const offsetY = y - y * zoom - (y - LENS_HALF);
      inner.style.width = `${vw}px`;
      inner.style.height = `${vh}px`;
      inner.style.transformOrigin = '0 0';
      inner.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) scale(${zoom})`;
    }
  };

  useEffect(() => {
    let lensRaf = 0;
    const loop = () => {
      updateLensPosition(true);
      lensRaf = requestAnimationFrame(loop);
    };
    lensRaf = requestAnimationFrame(loop);
    const onResize = () => updateLensPosition(false);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(lensRaf);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (window.innerWidth < 1024) return;
    const overCopy = Boolean(
      (e.target as HTMLElement | null)?.closest('a, button, h1, p, [data-lens-hide="true"]')
    );
    lastLensPointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      overCopy,
      active: true,
    };
  };

  const handleHeroMouseLeave = () => {
    lastLensPointerRef.current.active = false;
  };
  const storyRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  // Direct DOM refs for every section so camera cues ALWAYS lock to exact visible content
  const heroSecRef = useRef<HTMLElement | null>(null);
  const bioSecRef = useRef<HTMLElement | null>(null);
  const projectsWrapRef = useRef<HTMLDivElement | null>(null);
  const designSecRef = useRef<HTMLElement | null>(null);
  const skillsetWrapRef = useRef<HTMLDivElement | null>(null);
  const disassemblySecRef = useRef<HTMLElement | null>(null);
  const contactSecRef = useRef<HTMLElement | null>(null);

  const [activeLayer, setActiveLayer] = useState<CameraLayerId | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [progress, setProgress] = useState(0);
  const [redBlend, setRedBlend] = useState(0);
  const [heroGridOpacity, setHeroGridOpacity] = useState(1);
  const [canvasOpacity, setCanvasOpacity] = useState(1);
  const [cameraModelOpacity, setCameraModelOpacity] = useState(1);

  const [copied, setCopied] = useState(false);
  const [bioInView, setBioInView] = useState(false);

  useEffect(() => {
    const el = bioSecRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBioInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setBioInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const storyEl = storyRef.current;
    const host = canvasHostRef.current;
    if (!storyEl || !host) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.05, 100);
    camera.position.set(0, 0.1, 8.8);
    camera.lookAt(0, 0, 0.15);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xc8c6c2, 1.55);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.15);
    keyLight.position.set(-4.5, 6.5, 7.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf5f3ef, 1.15);
    fillLight.position.set(5, -3, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.95);
    rimLight.position.set(0.5, 5, -6);
    scene.add(rimLight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);

    // Procedural Studio + Website Reflection Environment Map (for realistic lens & metallic reflections)
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 512;
    envCanvas.height = 256;
    const ectx = envCanvas.getContext('2d');
    if (ectx) {
      const bgGrad = ectx.createLinearGradient(0, 0, 0, 256);
      bgGrad.addColorStop(0, '#181816');
      bgGrad.addColorStop(0.5, '#0d0d0b');
      bgGrad.addColorStop(1, '#141412');
      ectx.fillStyle = bgGrad;
      ectx.fillRect(0, 0, 512, 256);

      // Softbox studio key reflection (top-left)
      const softLeft = ectx.createLinearGradient(40, 20, 190, 95);
      softLeft.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      softLeft.addColorStop(1, 'rgba(239, 238, 235, 0.15)');
      ectx.fillStyle = softLeft;
      ectx.fillRect(40, 22, 145, 54);

      // Secondary studio strip (top-right)
      ectx.fillStyle = 'rgba(239, 238, 235, 0.65)';
      ectx.fillRect(320, 32, 120, 28);

      // Website 70/20/10 horizon reflection cards (subtle crimson & off-white studio bounce)
      ectx.fillStyle = 'rgba(209, 36, 36, 0.55)';
      ectx.fillRect(90, 145, 130, 18);
      ectx.fillStyle = 'rgba(239, 238, 235, 0.35)';
      ectx.fillRect(250, 148, 165, 12);
    }
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromEquirectangular(envTex);
    // Apply reflection map ONLY to frontGlass (and keep scene.environment null so white chassis stays bright)
    const lensEnvTex = envRT.texture;
    envTex.dispose();
    pmrem.dispose();

    const driftGroup = new THREE.Group();
    const pivotRoot = new THREE.Group();
    const bodyGroup = new THREE.Group();
    const lensGroup = new THREE.Group();
    pivotRoot.add(bodyGroup);
    pivotRoot.add(lensGroup);
    driftGroup.add(pivotRoot);
    scene.add(driftGroup);

    let disposed = false;
    const parts: Record<string, THREE.Object3D | undefined> = {};
    const originPos: Record<string, THREE.Vector3> = {};

    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xefeeeb,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const wireframeMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      visible: false,
      depthTest: false,
      depthWrite: false,
    });
    const solidBodyEdgeColor = new THREE.Color(0x242320);
    const darkWireEdgeColor = new THREE.Color(0xe6e3dc);
    const lightThemeEdgeColor = new THREE.Color(0x0a0a0a);
    const whiteEdgeColor = new THREE.Color(0xffffff);
    const wireGeometries: Array<{ geo: THREE.BufferGeometry; maxCount: number }> = [];
    const trackedMaterials: Array<{
      mat: THREE.Material;
      origOpacity: number;
      origTransparent: boolean;
      origDepthWrite: boolean;
      origVisible: boolean;
    }> = [];
    const seenMaterials = new Set<THREE.Material>();

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(assetUrl('draco/'));
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load(
      assetUrl('models/poliphemus-mkii.glb'),
      (gltf) => {
        if (disposed) return;

        const model = gltf.scene;
        model.scale.setScalar(1.72);

        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            const isFrontGlass =
              obj.name === 'frontGlass' || obj.parent?.name === 'frontGlass';
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            const updatedMats = mats.map((m) => {
              if (!m) return m;
              if (
                isFrontGlass &&
                (m instanceof THREE.MeshStandardMaterial ||
                  m instanceof THREE.MeshPhysicalMaterial)
              ) {
                const lum = m.color.r * 0.299 + m.color.g * 0.587 + m.color.b * 0.114;
                // Only apply dark optical glass reflection to the dark glass disc, keeping the white outer bezel ring white
                if (lum < 0.25) {
                  const glassMat = m.clone();
                  glassMat.color.setHex(0x0b0d10);
                  glassMat.roughness = 0.04;
                  glassMat.metalness = 0.22;
                  glassMat.envMap = lensEnvTex;
                  glassMat.envMapIntensity = 2.6;
                  if (glassMat instanceof THREE.MeshPhysicalMaterial) {
                    glassMat.clearcoat = 1;
                    glassMat.clearcoatRoughness = 0.03;
                    glassMat.reflectivity = 1;
                  }
                  glassMat.needsUpdate = true;
                  return glassMat;
                }
              }
              return m;
            });
            obj.material = Array.isArray(obj.material) ? updatedMats : updatedMats[0];

            updatedMats.forEach((m) => {
              if (m && !seenMaterials.has(m)) {
                seenMaterials.add(m);
                trackedMaterials.push({
                  mat: m,
                  origOpacity: m.opacity,
                  origTransparent: m.transparent,
                  origDepthWrite: m.depthWrite,
                  origVisible: m.visible,
                });
              }
            });
            const edges = new THREE.EdgesGeometry(obj.geometry, 28);
            const lines = new THREE.LineSegments(edges, edgeMat);
            lines.renderOrder = 1;
            obj.add(lines);

            const fullWire = new THREE.WireframeGeometry(obj.geometry);
            const maxCount = fullWire.attributes.position?.count ?? 0;
            fullWire.setDrawRange(0, 0);
            wireGeometries.push({ geo: fullWire, maxCount });
            const wireLines = new THREE.LineSegments(fullWire, wireframeMat);
            wireLines.renderOrder = 2;
            obj.add(wireLines);
          }
        });

        const byName = (name: string) => model.getObjectByName(name);
        const bodyNames = ['chassis', 'leftModule', 'rightModule', 'frontGrip', 'topControls', 'evfModule'] as const;
        const lensNames = ['throatCollar', 'rearLensRing', 'apertureBarrel', 'focusBarrel', 'frontGlass'] as const;

        bodyNames.forEach((name) => {
          const obj = byName(name);
          if (obj) {
            parts[name] = obj;
            originPos[name] = obj.position.clone();
            bodyGroup.add(obj);
          }
        });
        lensNames.forEach((name) => {
          const obj = byName(name);
          if (obj) {
            parts[name] = obj;
            originPos[name] = obj.position.clone();
            lensGroup.add(obj);
          }
        });

        setLoadPct(100);
        setModelLoaded(true);
      },
      (progressEvent) => {
        if (disposed) return;
        if (progressEvent.total > 0) {
          const pct = Math.min(99, Math.round((progressEvent.loaded / progressEvent.total) * 100));
          setLoadPct(pct);
        }
      },
      (err) => {
        console.error('Failed to load poliphemus-mkii.glb:', err);
      }
    );

    // Ignore mobile browser URL-bar height-only resizes so the 3D canvas never glitches/jumps while scrolling
    let lastResizeW = window.innerWidth;
    const handleResize = (force = false) => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      if (!force && w < 768 && w === lastResizeW) return;
      lastResizeW = w;
      camera.aspect = w / h;
      const zoomScale = w < 640 ? 1.55 : w < 1024 ? 1.22 : 1.0;
      camera.zoom = 1 / zoomScale;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    handleResize(true);

    // Smooth interactive parallax for both desktop mouse and mobile touch drag (non-blocking)
    let mouseX = 0;
    let mouseY = 0;
    let curMouseX = 0;
    let curMouseY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'touch') return;
      const scale = e.pointerType === 'touch' ? 0.65 : 1;
      mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2 * scale;
      mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2 * scale;
    };
    const onPointerEnd = () => {
      mouseX = 0;
      mouseY = 0;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onPointerEnd, { passive: true });

    // Current smoothed camera pose
    const cur: CameraPose = {
      px: 1.85,
      py: 0.02,
      pz: 0,
      rx: 0.92,
      ry: -0.22,
      rz: 0.06,
      scale: 1.52,
      camX: 0,
      camY: 0.1,
      camZ: 8.6,
      redBlend: 0,
      wireAmount: 0,
      solidAlpha: 1,
      explode: 0,
      canvasOpacity: 1,
    };

    const computeTargetPose = (): {
      pose: CameraPose;
      pagePct: number;
      designLocalP: number;
      heroMosaicFade: number;
      cameraModelFade: number;
    } => {
      const vh = window.innerHeight || 800;
      const isMobile = window.innerWidth < 768;
      const totalScrollable = Math.max(1, storyEl.offsetHeight - vh);
      const pagePct = clamp01(-storyEl.getBoundingClientRect().top / totalScrollable);

      // Measure real section visibility inside the viewport
      const wHero = sectionInfluence(heroSecRef.current, vh);
      const wBio = sectionInfluence(bioSecRef.current, vh);
      const wProjects = sectionInfluence(projectsWrapRef.current, vh);
      const wDesign = sectionInfluence(designSecRef.current, vh);
      const wSkillset = sectionInfluence(skillsetWrapRef.current, vh);
      const wDisassembly = sectionInfluence(disassemblySecRef.current, vh);
      const wContact = sectionInfluence(contactSecRef.current, vh);

      // Design Direction: start deep studio red EARLY so white text is NEVER unreadable over beige,
      // while delaying the wireframe morph until #design is pinned in full view!
      const designMorph = (() => {
        const el = designSecRef.current;
        if (!el) return { red: 0, wire: 0 };
        const r = el.getBoundingClientRect();
        // Red sweeps in smoothly as #design approaches top (prevents white-on-beige flash at 00:12!)
        const redEnter = smoothstep(1 - (r.top - vh * 0.12) / (vh * 0.62));
        const redExit = smoothstep((r.bottom - vh * 0.05) / (vh * 0.4));
        const red = clamp01(Math.min(redEnter, redExit));
        // Wireframe morph sweeps in smoothly as #design enters & holds crisp white wireframe on red
        const wireIn = smoothstep(1 - (r.top - vh * 0.28) / (vh * 0.55));
        const wire = clamp01(Math.min(wireIn, redExit));
        return { red, wire };
      })();
      const targetRedBlend = designMorph.red;

      // Wireframe morph plays prominently INSIDE #design (deep crimson canvas -> crisp white wireframe!)
      const targetWireAmount = designMorph.wire;
      const targetSolidAlpha = (() => {
        if (targetWireAmount > 0.01) {
          return lerp(1, 0.04, smoothstep(clamp01(targetWireAmount * 1.15)));
        }
        return 1;
      })();

      // Contact smoothly fades camera out so the dark contact card & footer are crisp
      const contactFade = (() => {
        const el = contactSecRef.current;
        if (!el) return 1;
        const r = el.getBoundingClientRect();
        return smoothstep((r.top - vh * 0.18) / (vh * 0.55));
      })();

      // Disassembly explodes ONLY while #disassembly is actually framed on screen (original clean behavior)
      const targetExplode = (() => {
        const el = disassemblySecRef.current;
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        const center = r.top + r.height * 0.5;
        const t = 1 - Math.abs(center - vh * 0.5) / (r.height * 0.6 + vh * 0.35);
        return smoothstep(clamp01(t * 1.15));
      })();

      // Local scroll progress inside each key section for continuous live rotation
      const localProgressOf = (el: HTMLElement | null) => {
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return clamp01((vh - r.top) / (r.height + vh));
      };
      const pHero = localProgressOf(heroSecRef.current);
      const pBio = localProgressOf(bioSecRef.current);
      const pProjects = localProgressOf(projectsWrapRef.current);
      const pSkill = localProgressOf(skillsetWrapRef.current);
      const pDis = localProgressOf(disassemblySecRef.current);
      const designLocalP = (() => {
        const el = designSecRef.current;
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return clamp01(-r.top / Math.max(1, r.height - vh));
      })();

      // Per-section curated cinematic camera angles + continuous scroll-driven sweeps
      const poses: Array<{ w: number; p: Omit<CameraPose, 'redBlend' | 'canvasOpacity'> }> = [
        {
          // HERO: Dramatic high top-down tilt sweeping down into 3/4 optical profile as you scroll
          w: wHero,
          p: isMobile
            ? { px: 0, py: -1.62, pz: 0, rx: lerp(0.84, 0.22, pHero), ry: lerp(-0.2, -0.58, pHero), rz: lerp(0.06, -0.02, pHero), scale: 0.86, camX: 0, camY: 0.08, camZ: 8.9, wireAmount: 0, solidAlpha: 1, explode: 0 }
            : { px: 1.85, py: 0.04, pz: 0, rx: lerp(0.92, 0.16, pHero), ry: lerp(-0.22, -0.62, pHero), rz: lerp(0.06, -0.02, pHero), scale: 1.52, camX: 0, camY: 0.1, camZ: 8.4, wireAmount: 0, solidAlpha: 1, explode: 0 },
        },
        {
          // PRACTICE & BIO: Heroic low-angle lens sweep rotating cleanly opposite left editorial bio
          w: wBio,
          p: isMobile
            ? { px: 0, py: 0.95, pz: 0, rx: lerp(0.08, -0.1, pBio), ry: lerp(-0.42, 0.45, pBio), rz: lerp(-0.04, 0.04, pBio), scale: 0.88, camX: 0, camY: 0.1, camZ: 9.2, wireAmount: 0, solidAlpha: 1, explode: 0 }
            : { px: 2.1, py: 0.08, pz: 0.1, rx: lerp(0.02, -0.12, pBio), ry: lerp(-0.35, 0.52, pBio), rz: lerp(-0.05, 0.04, pBio), scale: 1.18, camX: 0, camY: 0.1, camZ: 8.8, wireAmount: 0, solidAlpha: 1, explode: 0 },
        },
        {
          // SELECTED PROJECTS (VISUAL ARCHIVE): Seamless multi-beat right -> left -> right sweep handing off directly into #design
          w: wProjects,
          p: (() => {
            const p = smoothstep(pProjects);
            // Smooth 3-stop blend: 0 (About exit) -> 0.5 (Left side profile) -> 1 (Design entry)
            const k3 = (a: number, b: number, c: number) =>
              p < 0.5
                ? lerp(a, b, smoothstep(p * 2))
                : lerp(b, c, smoothstep((p - 0.5) * 2));

            return isMobile
              ? {
                  px: k3(0.55, -0.75, 0.0),
                  py: k3(0.95, 0.1, 1.55),
                  pz: k3(0.0, -0.35, 0.0),
                  rx: k3(-0.08, 0.16, 0.42),
                  ry: k3(0.45, Math.PI / 2 - 0.25, -0.82),
                  rz: k3(0.04, -0.05, 0.06),
                  scale: k3(0.88, 0.94, 1.02),
                  camX: 0,
                  camY: k3(0.1, 0.08, 0.05),
                  camZ: k3(9.2, 9.4, 9.0),
                  wireAmount: 0,
                  solidAlpha: 1,
                  explode: 0,
                }
              : {
                  px: k3(2.1, -2.15, 2.0),
                  py: k3(0.08, 0.22, 0.05),
                  pz: k3(0.1, -0.35, 0.1),
                  rx: k3(-0.1, 0.14, 0.4),
                  ry: k3(0.52, Math.PI / 2 - 0.12, -0.88),
                  rz: k3(0.04, -0.05, 0.07),
                  scale: k3(1.18, 1.08, 1.24),
                  camX: 0,
                  camY: k3(0.1, 0.08, 0.05),
                  camZ: k3(8.8, 9.2, 8.5),
                  wireAmount: 0,
                  solidAlpha: 1,
                  explode: 0,
                };
          })(),
        },
        {
          // DESIGN DIRECTION (PINNED WIREFRAME MORPH): Hold high on mobile so it never drops behind manifesto text on exit
          w: wDesign,
          p: isMobile
            ? { px: 0, py: 1.62, pz: 0, rx: lerp(0.42, -0.08, designLocalP), ry: lerp(-0.82, 0.52, designLocalP), rz: lerp(0.06, -0.04, designLocalP), scale: 1.02, camX: 0, camY: 0.05, camZ: 9.0, wireAmount: 1.0, solidAlpha: 0.04, explode: 0 }
            : { px: 2.0, py: 0.05, pz: 0.1, rx: lerp(0.4, -0.1, designLocalP), ry: lerp(-0.88, 0.56, designLocalP), rz: lerp(0.07, -0.04, designLocalP), scale: 1.24, camX: 0, camY: 0.05, camZ: 8.5, wireAmount: 1.0, solidAlpha: 0.04, explode: 0 },
        },
        {
          // SKILLSET (DARK #0D0D0B): Keep high on mobile so exit from #design never drops the wireframe into text
          w: wSkillset,
          p: isMobile
            ? { px: 0, py: 1.4, pz: -0.5, rx: lerp(0.58, 0.18, pSkill), ry: lerp(2.2, 2.95, pSkill), rz: 0, scale: 0.85, camX: 0, camY: 0, camZ: 9.5, wireAmount: 0.5, solidAlpha: 0.08, explode: 0 }
            : { px: 2.5, py: 0.0, pz: -0.3, rx: lerp(0.56, 0.14, pSkill), ry: lerp(2.15, 2.95, pSkill), rz: -0.04, scale: 1.14, camX: 0, camY: 0, camZ: 9.0, wireAmount: 0.55, solidAlpha: 0.1, explode: 0 },
        },
        {
          // DISASSEMBLY: Centered cleanly between heading and cards on mobile
          w: wDisassembly,
          p: isMobile
            ? { px: 0, py: 0.72, pz: 0, rx: lerp(0.52, 0.24, pDis), ry: lerp(-0.98, -0.38, pDis), rz: lerp(0.14, 0.04, pDis), scale: 0.64, camX: -0.25, camY: 0.9, camZ: 10.6, wireAmount: 0, solidAlpha: 1, explode: targetExplode }
            : { px: 0.0, py: 0.56, pz: 0, rx: lerp(0.48, 0.24, pDis), ry: lerp(-1.02, -0.35, pDis), rz: lerp(0.14, 0.04, pDis), scale: 1.02, camX: -0.85, camY: 1.18, camZ: 10.4, wireAmount: 0, solidAlpha: 1, explode: targetExplode },
        },
        {
          // CONTACT: Graceful upward settle fading out behind the dark floating card
          w: wContact * 0.8,
          p: { px: 0.0, py: 0.65, pz: -0.5, rx: 0.3, ry: -0.5, rz: 0.05, scale: 0.95, camX: -0.6, camY: 1.1, camZ: 10.6, wireAmount: 0, solidAlpha: 0.8, explode: 0.2 },
        },
      ];

      let totalW = 0;
      const out = {
        px: 0, py: 0, pz: 0,
        rx: 0, ry: 0, rz: 0,
        scale: 0,
        camX: 0, camY: 0, camZ: 0,
        wireAmount: 0,
        solidAlpha: 0,
        explode: 0,
      };

      for (const item of poses) {
        if (item.w <= 0.001) continue;
        // Sharpen weight slightly so the active section dominates cleanly
        const sw = item.w * item.w;
        totalW += sw;
        out.px += item.p.px * sw;
        out.py += item.p.py * sw;
        out.pz += item.p.pz * sw;
        out.rx += item.p.rx * sw;
        out.ry += item.p.ry * sw;
        out.rz += item.p.rz * sw;
        out.scale += item.p.scale * sw;
        out.camX += item.p.camX * sw;
        out.camY += item.p.camY * sw;
        out.camZ += item.p.camZ * sw;
        out.wireAmount += item.p.wireAmount * sw;
        out.solidAlpha += item.p.solidAlpha * sw;
        out.explode += item.p.explode * sw;
      }

      if (totalW > 0.0001) {
        out.px /= totalW;
        out.py /= totalW;
        out.pz /= totalW;
        out.rx /= totalW;
        out.ry /= totalW;
        out.rz /= totalW;
        out.scale /= totalW;
        out.camX /= totalW;
        out.camY /= totalW;
        out.camZ /= totalW;
        out.wireAmount /= totalW;
        out.solidAlpha /= totalW;
        out.explode /= totalW;
      } else {
        Object.assign(out, poses[0].p);
      }

      // Keep 3D camera VISIBLE inside #design with the crisp white wireframe morph!
      const heroMosaicFade = smoothstep(clamp01(wHero * 1.15));
      return {
        pagePct,
        designLocalP,
        heroMosaicFade,
        cameraModelFade: 1,
        pose: {
          ...out,
          redBlend: targetRedBlend,
          wireAmount: targetWireAmount,
          solidAlpha: targetSolidAlpha,
          canvasOpacity: contactFade,
        },
      };
    };

    let rafId = 0;
    const tick = (timeMs: number) => {
      const { pose: tgt, pagePct, heroMosaicFade, cameraModelFade } = computeTargetPose();
      const k = prefersReduced ? 1 : 0.085;

      cur.px = lerp(cur.px, tgt.px, k);
      cur.py = lerp(cur.py, tgt.py, k);
      cur.pz = lerp(cur.pz, tgt.pz, k);
      cur.rx = lerp(cur.rx, tgt.rx, k);
      cur.ry = lerp(cur.ry, tgt.ry, k);
      cur.rz = lerp(cur.rz, tgt.rz, k);
      cur.scale = lerp(cur.scale, tgt.scale, k);
      cur.camX = lerp(cur.camX, tgt.camX, k);
      cur.camY = lerp(cur.camY, tgt.camY, k);
      cur.camZ = lerp(cur.camZ, tgt.camZ, k);
      cur.redBlend = lerp(cur.redBlend, tgt.redBlend, k);
      cur.wireAmount = lerp(cur.wireAmount, tgt.wireAmount, k);
      cur.solidAlpha = lerp(cur.solidAlpha, tgt.solidAlpha, k);
      cur.explode = lerp(cur.explode, tgt.explode, k);
      cur.canvasOpacity = lerp(cur.canvasOpacity, tgt.canvasOpacity, k);

      // Gentle alive breathing float + subtle interactive desktop mouse parallax
      curMouseX = lerp(curMouseX, mouseX, 0.05);
      curMouseY = lerp(curMouseY, mouseY, 0.05);
      const t = prefersReduced ? 0 : timeMs * 0.0007;
      driftGroup.position.set(curMouseX * 0.08, Math.sin(t) * 0.035 - curMouseY * 0.05, 0);
      driftGroup.rotation.set(
        Math.sin(t * 0.8) * 0.025 + curMouseY * 0.09,
        Math.cos(t * 0.65) * 0.04 + curMouseX * 0.14,
        0
      );

      pivotRoot.position.set(cur.px, cur.py, cur.pz);
      pivotRoot.rotation.set(cur.rx, cur.ry, cur.rz);
      pivotRoot.scale.setScalar(cur.scale);

      // Apply exact DOM-locked 11-part explosion
      Object.entries(EXPLODE_DELTAS).forEach(([key, delta]) => {
        const obj = parts[key];
        const orig = originPos[key];
        if (!obj || !orig) return;
        obj.position.set(
          orig.x + (delta.x ?? 0) * cur.explode,
          orig.y + (delta.y ?? 0) * cur.explode,
          orig.z + (delta.z ?? 0) * cur.explode
        );
      });

      // Seamless Solid <-> Crisp White Wireframe morph strictly inside Design Direction / Skillset
      const isDarkMode = themeRef.current === 'dark';
      const wireEase = smoothstep(cur.wireAmount);
      // Fast trace-in curve so wireframe draws visibly over the dissolving solid body
      const drawProgress = smoothstep(clamp01(cur.wireAmount * 1.15));
      // Dark graphite edges on solid white camera body preserve dial/bevel details; white wireframe on red/blueprint
      const onDarkCanvas = clamp01(cur.redBlend * 1.6);
      const wireTargetEdge = isDarkMode ? darkWireEdgeColor : lightThemeEdgeColor;
      edgeMat.color.copy(solidBodyEdgeColor).lerp(wireTargetEdge, clamp01(wireEase + onDarkCanvas));
      edgeMat.opacity = lerp(0.18, 0.92, wireEase);

      wireframeMat.color.copy(wireTargetEdge).lerp(whiteEdgeColor, onDarkCanvas);
      wireframeMat.visible = drawProgress > 0.01;
      wireframeMat.opacity = wireEase * (onDarkCanvas > 0.3 ? 0.22 : 0.34);
      for (let i = 0; i < wireGeometries.length; i++) {
        const wg = wireGeometries[i];
        wg.geo.setDrawRange(0, Math.floor((wg.maxCount / 2) * drawProgress) * 2);
      }

      const solidVis = clamp01(cur.solidAlpha);
      for (let i = 0; i < trackedMaterials.length; i++) {
        const entry = trackedMaterials[i];
        if (solidVis >= 0.99) {
          entry.mat.visible = entry.origVisible;
          entry.mat.opacity = entry.origOpacity;
          entry.mat.transparent = entry.origTransparent;
          entry.mat.depthWrite = entry.origDepthWrite;
        } else if (solidVis <= 0.02) {
          entry.mat.visible = false;
          entry.mat.opacity = 0;
          entry.mat.transparent = true;
          entry.mat.depthWrite = false;
        } else {
          entry.mat.visible = entry.origVisible;
          entry.mat.transparent = true;
          entry.mat.opacity = entry.origOpacity * solidVis;
          entry.mat.depthWrite = solidVis > 0.55;
        }
      }

      camera.position.set(cur.camX, cur.camY, cur.camZ);
      camera.lookAt(0, cur.py * 0.25, 0.1);
      renderer.render(scene, camera);

      setProgress((prev) => (Math.abs(prev - pagePct) < 0.002 ? prev : pagePct));
      setRedBlend((prev) => (Math.abs(prev - cur.redBlend) < 0.005 ? prev : cur.redBlend));
      setHeroGridOpacity((prev) => (Math.abs(prev - heroMosaicFade) < 0.01 ? prev : heroMosaicFade));
      setCameraModelOpacity((prev) =>
        Math.abs(prev - cameraModelFade) < 0.01 ? prev : cameraModelFade
      );
      setCanvasOpacity((prev) => (Math.abs(prev - cur.canvasOpacity) < 0.01 ? prev : cur.canvasOpacity));

      rafId = requestAnimationFrame(tick);
    };

    const onResize = () => handleResize(false);
    window.addEventListener('resize', onResize);
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      dracoLoader.dispose();
      envRT.dispose();
      edgeMat.dispose();
      wireframeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleNavigate = (to: string) => {
    if (to.startsWith('/#')) {
      scrollToHomeSection(to.slice(2), 'smooth');
      return;
    }
    navigate(to);
  };

  return (
    <div id="camera-blueprint" ref={storyRef} className="relative w-full">
      {/* FIXED CONTINUOUS 3D CAMERA STAGE */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--bg-primary)] transition-colors duration-300"
        style={{ opacity: canvasOpacity }}
      >
        <div className="pointer-events-none absolute inset-0 burgundy-radial" />

        {/* SVG Filter for genuine curved spherical / liquid-glass lens edge distortion */}
        {lensWarpUrl && (
          <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0">
            <defs>
              <filter
                id="liquid-lens-warp"
                x="-12%"
                y="-12%"
                width="124%"
                height="124%"
                filterUnits="objectBoundingBox"
                colorInterpolationFilters="sRGB"
              >
                <feImage
                  href={lensWarpUrl}
                  x="0"
                  y="0"
                  width="100%"
                  height="100%"
                  preserveAspectRatio="none"
                  result="dispMap"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="dispMap"
                  scale="54"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>
          </svg>
        )}

        {/* HERO Blurred Background Mosaic + Curved Liquid-Glass Lens (STRICTLY BEHIND 3D Camera) */}
        {heroMosaicItems.length > 0 && (
          <div
            ref={lensContainerRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[1] overflow-hidden transition-opacity duration-300"
            style={{ opacity: heroGridOpacity }}
          >
            {/* Base blurred & softly faded photo/design grid */}
            <div className="grid h-full w-full scale-[1.04] grid-cols-4 gap-1 opacity-[0.26] blur-[9px] saturate-[0.65] sm:grid-cols-6 lg:grid-cols-8">
              {heroMosaicItems.map((item, idx) => (
                <div key={`bg-${item.id}-${idx}`} className="h-full w-full overflow-hidden">
                  <img
                    src={item.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              ))}
            </div>
            <div
              className="absolute inset-0 transition-colors duration-300"
              style={{ backgroundColor: 'var(--bg-mosaic-scrim)' }}
            />

            {/* Edgeless Curved Liquid-Glass Optical Lens Dome (adapts to dark/light theme) */}
            <div
              ref={lensDomeRef}
              className="pointer-events-none fixed left-0 top-0 hidden h-[280px] w-[280px] overflow-hidden rounded-full opacity-0 transition-opacity duration-300 lg:block"
              style={{
                willChange: 'transform, opacity',
                boxShadow:
                  theme === 'dark'
                    ? '0 40px 84px -8px rgba(0,0,0,0.85), 0 16px 36px -6px rgba(0,0,0,0.65), 0 0 32px -12px rgba(209,36,36,0.2)'
                    : '0 36px 76px -10px rgba(10,10,10,0.42), 0 14px 30px -6px rgba(10,10,10,0.22)',
              }}
            >
              {/* Magnified sharp grid warped through the spherical liquid-glass displacement filter */}
              <div
                className="h-full w-full overflow-hidden rounded-full"
                style={{
                  filter: lensWarpUrl
                    ? 'url(#liquid-lens-warp) saturate(1.22) contrast(1.08)'
                    : 'saturate(1.22) contrast(1.08)',
                }}
              >
                <div
                  ref={lensInnerGridRef}
                  className="grid grid-cols-4 gap-1 opacity-100 sm:grid-cols-6 lg:grid-cols-8"
                >
                  {heroMosaicItems.map((item, idx) => (
                    <div key={`lens-${item.id}-${idx}`} className="h-full w-full overflow-hidden">
                      <img
                        src={item.src}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Optical edge blur falloff (razor-sharp center, softly refracted blurred glass rim) */}
              <div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  backdropFilter: 'blur(7px) saturate(1.3)',
                  WebkitBackdropFilter: 'blur(7px) saturate(1.3)',
                  maskImage:
                    'radial-gradient(circle, transparent 0%, transparent 56%, rgba(0,0,0,0.65) 78%, rgba(0,0,0,1) 100%)',
                  WebkitMaskImage:
                    'radial-gradient(circle, transparent 0%, transparent 56%, rgba(0,0,0,0.65) 78%, rgba(0,0,0,1) 100%)',
                }}
              />

              {/* Subtle chromatic dispersion & anti-reflective optical rim */}
              <div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  boxShadow:
                    theme === 'dark'
                      ? 'inset 2px 1px 8px rgba(209,36,36,0.28), inset -2px -1px 8px rgba(120,190,255,0.18), inset 0 1px 10px rgba(239,238,235,0.26), inset 0 -18px 36px rgba(0,0,0,0.68)'
                      : 'inset 2px 1px 6px rgba(255,95,95,0.22), inset -2px -1px 6px rgba(70,210,255,0.22), inset 0 3px 16px rgba(255,255,255,0.9), inset 0 -16px 32px rgba(0,0,0,0.32)',
                }}
              />

              {/* Sculpted dome shading & inner spherical vignette */}
              <div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background:
                    theme === 'dark'
                      ? 'radial-gradient(circle at 28% 22%, rgba(239,238,235,0.18) 0%, rgba(239,238,235,0.04) 24%, transparent 48%), radial-gradient(circle at 50% 50%, transparent 50%, rgba(5,5,4,0.62) 100%)'
                      : 'radial-gradient(circle at 28% 22%, rgba(255,255,255,0.44) 0%, rgba(255,255,255,0.1) 22%, transparent 48%), radial-gradient(circle at 50% 50%, transparent 56%, rgba(10,10,10,0.32) 100%)',
                }}
              />

              {/* Primary curved glass specular highlight arc (top-left) */}
              <div
                className={`pointer-events-none absolute left-[11%] top-[7%] h-[32%] w-[48%] -rotate-[24deg] rounded-full blur-[2.5px] ${
                  theme === 'dark' ? 'opacity-45' : 'opacity-75'
                }`}
                style={{
                  background:
                    theme === 'dark'
                      ? 'linear-gradient(180deg, rgba(239,238,235,0.42) 0%, rgba(239,238,235,0) 100%)'
                      : 'linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0) 100%)',
                }}
              />

              {/* Secondary subtle rim bounce glint (bottom-right) */}
              <div
                className={`pointer-events-none absolute bottom-[8%] right-[12%] h-[16%] w-[34%] -rotate-[24deg] rounded-full blur-[3px] ${
                  theme === 'dark' ? 'opacity-35' : 'opacity-45'
                }`}
                style={{
                  background:
                    theme === 'dark'
                      ? 'linear-gradient(0deg, rgba(209,36,36,0.45) 0%, rgba(239,238,235,0) 100%)'
                      : 'linear-gradient(0deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 100%)',
                }}
              />
            </div>
          </div>
        )}

        {/* Deep Studio Red Layer — calm, smooth easy-ease crossfade locked to #design */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: redBlend,
            background: 'radial-gradient(circle at 52% 45%, #8d0b14 0%, #68040b 48%, #2e0004 100%)',
          }}
        />
        <DesignGridOverlay opacity={redBlend} />

        {/* Live 3D WebGL Canvas explicitly ABOVE background & red layers (fades out only inside #design) */}
        <div
          ref={canvasHostRef}
          className="relative z-10 h-full w-full transition-opacity duration-300"
          style={{ opacity: cameraModelOpacity }}
        />

        {/* Creative 3D Camera Viewfinder & Autofocus Loader (fades out once GLB finishes) */}
        <div
          className={`pointer-events-none fixed inset-0 z-20 flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:justify-end md:pr-[16vw] ${
            modelLoaded ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
          }`}
          style={{ paddingTop: 'min(26vh, 220px)' }}
        >
          <div className="relative flex h-44 w-56 flex-col items-center justify-center sm:h-52 sm:w-64 md:-mt-[22vh]">
            {/* Sharp 0px viewfinder corner brackets */}
            <span className="absolute left-0 top-0 h-4 w-4 border-l-[1.5px] border-t-[1.5px] border-[var(--text-primary)]" />
            <span className="absolute right-0 top-0 h-4 w-4 border-r-[1.5px] border-t-[1.5px] border-[var(--text-primary)]" />
            <span className="absolute bottom-0 left-0 h-4 w-4 border-b-[1.5px] border-l-[1.5px] border-[var(--text-primary)]" />
            <span className="absolute bottom-0 right-0 h-4 w-4 border-b-[1.5px] border-r-[1.5px] border-[var(--text-primary)]" />

            {/* Pulsing center autofocus reticle */}
            <div className="relative flex h-12 w-12 items-center justify-center">
              <span className="h-full w-full border border-[var(--border-medium)]" />
              <span className="absolute h-2 w-2 animate-pulse bg-[var(--accent-primary)]" />
              <span className="absolute left-1/2 top-0 h-2 w-px -translate-x-1/2 bg-[var(--text-secondary)]" />
              <span className="absolute bottom-0 left-1/2 h-2 w-px -translate-x-1/2 bg-[var(--text-secondary)]" />
              <span className="absolute left-0 top-1/2 h-px w-2 -translate-y-1/2 bg-[var(--text-secondary)]" />
              <span className="absolute right-0 top-1/2 h-px w-2 -translate-y-1/2 bg-[var(--text-secondary)]" />
            </div>

            {/* Live focus progress bar */}
            <div className="mt-5 h-[2px] w-32 bg-[var(--border-rule)]">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-150"
                style={{ width: `${loadPct}%` }}
              />
            </div>

            {/* Minimal AF telemetry readout */}
            <div className="mt-2.5 flex w-32 items-center justify-between font-archivo text-[10px] font-medium tracking-[0.14em] uppercase text-[var(--text-secondary)]">
              <span>AF · Optics</span>
              <span className="text-[var(--text-primary)]">{String(loadPct).padStart(2, '0')}%</span>
            </div>
          </div>
        </div>

        {/* Minimal persistent scroll progress needle */}
        <div className="absolute inset-x-0 bottom-0 z-20 h-[3px] bg-[var(--border-subtle)]">
          <div
            className="h-full transition-colors duration-300"
            style={{
              width: `${(progress * 100).toFixed(2)}%`,
              backgroundColor: redBlend > 0.45 ? '#FFFFFF' : 'var(--accent-primary)',
            }}
          />
        </div>
      </div>

      {/* REAL PAMIDOR SECTIONS */}
      <div className="relative z-10">
        {/* 1. HERO (Transparent layer over fixed mosaic + liquid lens + razor-sharp 3D camera) */}
        <section
          ref={heroSecRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
          className="relative flex min-h-[108svh] flex-col justify-between overflow-hidden border-b-[1.5px] border-[var(--border-rule)] px-6 pt-24 pb-10 sm:px-10 lg:min-h-[100svh] lg:px-16 lg:pt-28 lg:pb-8"
        >
          {/* Subtle Architectural Watermark & Studio Registration Marks */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="absolute -bottom-8 right-[-2vw] select-none font-display text-[clamp(8rem,22vw,20rem)] font-semibold leading-none tracking-[-0.05em] text-[var(--text-primary)] opacity-[0.04]">
              01
            </span>
            {/* Fine studio corner crop brackets */}
            <span className="absolute left-6 top-24 hidden h-5 w-5 border-l border-t border-[var(--border-medium)] lg:left-16 lg:block" />
            <span className="absolute right-6 top-24 hidden h-5 w-5 border-r border-t border-[var(--border-medium)] lg:right-16 lg:block" />
            {/* Right-side optical axis label */}
            <div className="absolute right-16 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-1 font-archivo text-[10px] font-medium tracking-[0.14em] uppercase text-[var(--text-secondary)] opacity-70 xl:flex">
              <span>Poliphemus MKII</span>
              <span>35mm · Full Frame</span>
            </div>
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col items-start pt-4 lg:my-auto lg:pt-0">
            <div className="w-fit max-w-full">
              <div
                data-lens-hide="true"
                className="hero-rise flex w-fit flex-wrap items-center gap-x-2.5 gap-y-1.5 font-archivo text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]"
                style={{ animationDelay: '60ms' }}
              >
                <span className="whitespace-nowrap border border-[var(--border-rule)] bg-[var(--bg-card)] px-2 py-0.5 text-[10px] tracking-[0.12em] text-[var(--text-primary)]">
                  01 · Studio &amp; Optics
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="h-1.5 w-1.5 shrink-0 bg-[var(--accent-primary)]" />
                  <span>Available for Commissions</span>
                </span>
              </div>

              <h1
                className="hero-rise mt-4 w-fit text-[clamp(3rem,8vw,7.25rem)] font-medium leading-[0.86] tracking-[-0.04em] text-[var(--text-primary)]"
                style={{ animationDelay: '160ms' }}
              >
                Minindu<br />Vithanage<span className="text-[var(--accent-primary)]">.</span>
              </h1>

              <p
                className="hero-rise mt-5 max-w-md text-[15px] leading-[1.5] tracking-[-0.01em] text-[var(--text-secondary)] sm:text-lg"
                style={{ animationDelay: '280ms' }}
              >
                Visual designer &amp; photographer crafting bold identities, photo manipulations, and timeless frames.
              </p>

              {/* Direct Division CTAs (Design + both Photography divisions) + Start a Project */}
              <div
                className="hero-rise mt-7 flex flex-wrap items-center gap-2 sm:mt-8 sm:gap-3"
                style={{ animationDelay: '390ms' }}
              >
                <Link
                  to="/design"
                  className="inline-flex items-center gap-2 border border-[#D12424] bg-[#D12424] px-3.5 py-2 text-xs font-medium text-white transition-colors duration-300 hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] sm:gap-2.5 sm:px-5 sm:py-3 sm:text-sm"
                  data-cursor="DESIGN"
                >
                  <span>Design Archive</span>
                  <ArrowRight className="pamidor-arrow h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Link>
                <Link
                  to="/photography/southframe"
                  className="inline-flex items-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3.5 py-2 text-xs font-medium text-[var(--bg-primary)] transition-colors duration-300 hover:border-[#D12424] hover:bg-[#D12424] hover:text-white sm:gap-2.5 sm:px-5 sm:py-3 sm:text-sm"
                  data-cursor="SOUTHFRAMES"
                >
                  <span>Southframes Studio</span>
                  <ArrowRight className="pamidor-arrow h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Link>
                <Link
                  to="/photography/minindu"
                  className="inline-flex items-center gap-2 border border-[var(--border-medium)] bg-[var(--bg-card)]/80 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] backdrop-blur-sm transition-colors duration-300 hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] sm:gap-2.5 sm:px-5 sm:py-3 sm:text-sm"
                  data-cursor="FINE ART"
                >
                  <span>Minindu Vithanage Photography</span>
                  <ArrowRight className="pamidor-arrow h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Link>
              </div>

              <div
                className="hero-rise mt-4 flex items-center gap-6 sm:mt-5"
                style={{ animationDelay: '470ms' }}
              >
                <button
                  type="button"
                  onClick={() => scrollToHomeSection('contact', 'smooth')}
                  className="group/btn inline-flex items-center gap-2 border-b border-[var(--border-medium)] pb-1 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  data-cursor="INQUIRE"
                >
                  <span>Start a Project</span>
                  <ArrowRight className="pamidor-arrow h-3.5 w-3.5" />
                </button>
              </div>

              {/* Dedicated mobile optical stage spacer so 3D camera sits cleanly below CTAs without overlapping */}
              <div aria-hidden="true" className="h-[230px] w-full sm:h-[270px] lg:hidden" />
            </div>
          </div>

          {/* Mobile Calm Contact-Sheet Preview + Clean Centered Scroll Cue */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col items-center gap-4 pt-6">
            {heroMosaicItems.length > 0 && (
              <div className="grid w-full max-w-sm grid-cols-3 gap-1.5 lg:hidden">
                {heroMosaicItems.slice(0, 3).map((item, idx) => (
                  <Link
                    key={`mob-peek-${item.id}-${idx}`}
                    to={idx === 1 ? '/design' : idx === 0 ? '/photography/southframe' : '/photography/minindu'}
                    className="hero-rise aspect-[4/3] w-full overflow-hidden bg-[#0D0D0B]"
                    style={{ animationDelay: `${480 + idx * 90}ms` }}
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      className="h-full w-full object-cover object-top"
                    />
                  </Link>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => scrollToHomeSection('about-intro', 'smooth')}
              className="inline-flex items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.12em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-primary)] animate-bounce" />
              Scroll to explore
            </button>
          </div>
        </section>

        {/* 2. PRACTICE & BIO (Elevated Slate-Charcoal #151513 for crisp separation from Hero & Archive) */}
        <section
          id="about-intro"
          ref={bioSecRef}
          data-cursor-invert="true"
          className="relative z-10 overflow-hidden border-t-[3px] border-[#EFEEEB]/25 bg-transparent text-white"
        >
          <div className="grid w-full grid-cols-1 lg:h-[calc(100svh-72px)] lg:min-h-[600px] lg:max-h-[820px] lg:grid-cols-12">
            {/* Left: True Edge-to-Edge Full-Bleed Portrait (clamped to viewport height so nothing pushes off-screen) */}
            <div className="group relative aspect-[4/5] w-full overflow-hidden bg-[#141414] sm:aspect-[16/10] lg:col-span-5 lg:aspect-auto lg:h-full">
              <img
                src={site.authorImage || MININDU_PHOTOS[3].src}
                alt={site.name}
                loading="lazy"
                className="h-full w-full object-cover object-top grayscale-[30%] transition-all duration-700 ease-out group-hover:scale-[1.03] group-hover:grayscale-0 lg:absolute lg:inset-0"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 sm:bottom-7 sm:left-7 sm:right-7">
                <div>
                  <span className="inline-block bg-[#D12424] px-2 py-0.5 font-archivo text-[9px] font-medium tracking-[0.14em] uppercase text-white">
                    Founder · Southframes
                  </span>
                  <div className="mt-2 font-display text-2xl font-medium leading-none tracking-[-0.03em] text-white sm:text-3xl">
                    {site.name}
                  </div>
                </div>
                <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-white/75">
                  @minindu01
                </span>
              </div>
            </div>

            {/* Right: Frosted Slate-Charcoal Manifesto revealing the blurred 3D camera behind it */}
            <div className="flex flex-col justify-between bg-[#151513]/92 px-6 py-12 backdrop-blur-[10px] sm:px-10 sm:py-14 lg:col-span-7 lg:bg-[#151513]/82 lg:px-14 lg:py-12 xl:px-20">
              <div>
                <div className="relative flex items-center justify-between gap-4 pb-4">
                  <span
                    style={{ transitionDelay: '40ms' }}
                    className={`inline-flex items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.12em] uppercase text-[#ff6b6b] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      bioInView ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 bg-[#D12424]" />
                    02 · Practice &amp; Philosophy
                  </span>
                  <span
                    style={{ transitionDelay: '120ms' }}
                    className={`hidden font-archivo text-[10px] tracking-[0.12em] uppercase text-white/55 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inline ${
                      bioInView ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                    }`}
                  >
                    {site.location}
                  </span>
                  <span
                    aria-hidden="true"
                    style={{ transitionDelay: '80ms' }}
                    className={`absolute inset-x-0 bottom-0 h-px origin-left bg-white/15 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      bioInView ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </div>

                {/* Masked kinetic editorial headline reveal */}
                <h2 className="mt-6 text-[clamp(2.1rem,4.4vw,4.15rem)] font-medium leading-[0.98] tracking-[-0.035em] text-white lg:mt-7">
                  <span className="block overflow-hidden pb-0.5">
                    <span
                      style={{ transitionDelay: '140ms' }}
                      className={`block transition-transform duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        bioInView ? 'translate-y-0' : 'translate-y-[110%]'
                      }`}
                    >
                      Obsessed with light,
                    </span>
                  </span>
                  <span className="block overflow-hidden pb-1">
                    <span
                      style={{ transitionDelay: '250ms' }}
                      className={`block transition-transform duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        bioInView ? 'translate-y-0' : 'translate-y-[110%]'
                      }`}
                    >
                      mood &amp;{' '}
                      <span className="text-[#D12424]">visual impact.</span>
                    </span>
                  </span>
                </h2>

                <p
                  style={{ transitionDelay: '360ms' }}
                  className={`mt-4 max-w-xl text-sm leading-relaxed text-white/75 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-base ${
                    bioInView ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                  }`}
                >
                  {site.extendedBio}
                </p>

                {/* Numbered Studio Discipline Index with staggered hairline entry */}
                <div className="mt-6 grid grid-cols-1 gap-0 border-t border-white/15 sm:grid-cols-2 lg:mt-7">
                  {[
                    { num: '01', label: 'Brand Identity' },
                    { num: '02', label: 'Photo Manipulation' },
                    { num: '03', label: 'Commercial Shoots' },
                    { num: '04', label: 'Editorial Direction' },
                  ].map((item, idx) => (
                    <div
                      key={item.num}
                      style={{ transitionDelay: `${420 + idx * 65}ms` }}
                      className={`flex items-center gap-4 border-b border-white/15 py-3 pr-4 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        bioInView ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                      }`}
                    >
                      <span className="font-mono text-[11px] text-[#ff6b6b]">{item.num}</span>
                      <span className="text-sm font-medium tracking-[-0.01em] text-white sm:text-base">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bold Live Portfolio Counters with calm masked rise */}
              <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
                {[
                  { value: southframePhotos.length + mininduPhotos.length, label: 'Archive Frames' },
                  { value: designMoodboards.length, label: 'Design Works' },
                  { value: (site.clients ?? []).length, label: 'Clients' },
                ].map((stat, idx) => (
                  <div
                    key={stat.label}
                    style={{ transitionDelay: `${560 + idx * 75}ms` }}
                    className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      bioInView ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                    }`}
                  >
                    <div className="font-display text-3xl font-medium leading-none tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">
                      {stat.value}
                    </div>
                    <div className="mt-2 font-archivo text-[9px] font-medium tracking-[0.12em] uppercase text-white/60 sm:text-[10px]">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. SELECTED PROJECTS (Clean crisp #EFEEEB accordion) */}
        <div ref={projectsWrapRef} className="relative z-10">
          <LegacySelectedProjectsSection />
        </div>

        {/* 4. DESIGN DIRECTION (Visible wireframe camera + calm smooth red ease + zero-gap borderless image grid) */}
        <section
          id="design"
          ref={designSecRef}
          data-cursor-invert="true"
          className="relative overflow-x-clip border-t-[3px] border-[#EFEEEB] pt-24 pb-0 text-white lg:pt-28 lg:pb-0"
        >
          <div
            className="relative z-10 mx-auto max-w-[1440px] px-6 pb-14 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 lg:px-16"
            style={{
              opacity: Math.max(0, Math.min(1, (redBlend - 0.08) / 0.45)),
              transform: `translate3d(0, ${Math.round((1 - Math.min(1, (redBlend - 0.05) / 0.5)) * 26)}px, 0)`,
            }}
          >
            <span className="inline-flex items-center gap-2 border border-white/20 bg-[#0D0D0B]/70 px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-white">
              <span className="h-1.5 w-1.5 bg-[#D12424]" />
              04 · Visual Craft · Design Archive
            </span>

            <div className="mt-4 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <h2 className="text-[clamp(2.25rem,5.4vw,4.75rem)] font-medium leading-[0.94] tracking-[-0.03em] text-white">
                  Bold visuals, manipulations &amp; brand worlds.
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
                  From surreal photo manipulations and event posters to logos and visual campaigns,
                  every piece is crafted for mood, contrast, and unmistakable presence.
                </p>
              </div>

              <div className="flex flex-col items-start gap-5 lg:items-end">
                <div className="flex items-center gap-2.5">
                  <AdobeToolBadge code="Ps" />
                  <AdobeToolBadge code="Ai" />
                  <AdobeToolBadge code="Ae" />
                  <AdobeToolBadge code="Pr" />
                </div>

                <Link to="/design" className="btn-pamidor-light" data-cursor="ARCHIVE">
                  <span>Open Design Archive</span>
                  <ArrowRight className="pamidor-arrow h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Edge-to-Edge Borderless Design Works Grid (0px gap, 0px borders, flush against next section) */}
          {designMoodboards.length > 0 && (
            <div className="group/grid relative z-10 grid w-full grid-cols-1 gap-0 sm:grid-cols-2 lg:grid-cols-3">
              {designMoodboards.slice(0, 9).map((item, idx) => {
                const revealed = redBlend > 0.18;
                return (
                  <Link
                    key={item.id}
                    to="/design"
                    data-cursor="OPEN"
                    style={{
                      transitionDelay: `${idx * 70}ms`,
                      opacity: revealed ? 1 : 0,
                      transform: revealed ? 'translate3d(0,0,0)' : 'translate3d(0,22px,0)',
                    }}
                    className="group relative block aspect-[4/3] w-full overflow-hidden bg-black/40 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    <img
                      src={item.thumbSrc || item.src}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/grid:grayscale group-hover/grid:brightness-[0.82] group-hover:!grayscale-0 group-hover:!brightness-100 group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/15 to-transparent p-5 opacity-100 transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100">
                      <span className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[#ff8a8a]">
                        {item.categoryLabel} · {item.year}
                      </span>
                      <span className="mt-1 truncate text-base font-medium leading-tight text-white">
                        {item.title}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. SKILLSET DARK NIGHT BAND */}
        <div ref={skillsetWrapRef} className="relative z-10">
          <LegacySkillsetBandSection />
        </div>

        {/* 6. GEAR & TOOLS (Stepped surface paired with exploded 3D camera) */}
        <section
          id="disassembly"
          ref={disassemblySecRef}
          className="relative flex min-h-[108svh] flex-col justify-between border-t-[3px] border-[var(--border-rule)] px-6 pt-24 pb-16 sm:px-10 lg:px-16"
          style={{ backgroundColor: 'var(--bg-section-alt)' }}
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start">
            <span className="inline-flex items-center gap-2 bg-[#D12424] px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-white">
              06 · Kit &amp; Workflow · {(site.gear ?? []).length} Categories
            </span>
            <h2 className="mt-3 text-[clamp(2rem,4.5vw,3.75rem)] font-medium leading-[0.95] tracking-[-0.03em] text-[var(--text-primary)]">
              Gear &amp; Tools<span className="text-[var(--accent-primary)]">.</span>
            </h2>
          </div>

          <div className="relative z-10 mx-auto mt-auto grid w-full max-w-[1440px] grid-cols-1 gap-3 pt-64 sm:grid-cols-2 sm:gap-4 sm:pt-60 lg:grid-cols-4 lg:pt-72">
            {(site.gear ?? []).map((gear) => {
              const isActive = activeLayer === gear.cameraPart;
              return (
                <button
                  key={gear.id}
                  type="button"
                  onMouseEnter={() => setActiveLayer(gear.cameraPart)}
                  onMouseLeave={() => setActiveLayer(null)}
                  onClick={() => handleNavigate(gear.linkTo)}
                  data-cursor="OPEN"
                  className="group flex flex-col justify-between border-[1.5px] p-3.5 text-left shadow-[0_12px_28px_-16px_rgba(0,0,0,0.45)] transition-colors duration-200 active:scale-[0.985] sm:p-5"
                  style={{
                    backgroundColor: isActive ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                    borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-rule)',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-archivo text-[9px] font-medium tracking-[0.1em] uppercase text-[var(--accent-primary)] sm:text-[10px]">
                        {gear.code}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)] transition-colors group-hover:text-[var(--accent-primary)]" />
                    </div>
                    <div className="mt-2 font-sans text-sm font-medium leading-tight text-[var(--text-primary)] sm:text-base">
                      {gear.title}
                    </div>
                    <div className="mt-1 hidden text-xs leading-relaxed text-[var(--text-secondary)] sm:block">
                      {gear.subtitle}
                    </div>
                    {gear.items.length > 0 && (
                      <ul className="mt-2.5 space-y-1 border-t border-[var(--border-rule)] pt-2.5 text-[11px] leading-snug text-[var(--text-primary)] opacity-85 sm:text-xs">
                        {gear.items.map((entry, idx) => (
                          <li key={`${gear.id}-item-${idx}`} className="truncate">
                            {entry}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="mt-3 border-t border-[var(--border-rule)] pt-2.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)] sm:text-[10px]">
                    {gear.linkLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 7. OPEN THE FRAME: PRIMARY CANVAS SURROUND + FLOATING CONTACT CARD */}
        <section
          id="contact"
          ref={contactSecRef}
          className="relative z-20 border-t-[3px] border-[#D12424] bg-[var(--bg-primary)] px-6 py-24 sm:px-10 lg:px-16 lg:py-32"
        >
          <div className="mx-auto mb-8 flex max-w-[1440px] items-center justify-between border-b border-[var(--border-rule)] pb-4">
            <span className="inline-flex items-center gap-2 border border-[var(--border-rule)] bg-[var(--bg-card)] px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--text-primary)]">
              <span className="h-1.5 w-1.5 bg-[#D12424]" />
              07 · Contact &amp; Commissions
            </span>
            <span className="font-archivo text-[10px] tracking-[0.1em] uppercase text-[var(--text-secondary)]">
              Direct Inquiry
            </span>
          </div>
          <div className="relative mx-auto flex min-h-[700px] max-w-[1440px] items-center justify-center overflow-hidden bg-[#181816] px-4 py-16 sm:px-8 lg:py-24">
            <img
              src={SOUTHFRAME_PHOTOS[2].src}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 grayscale"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0B]/70 via-[#0D0D0B]/30 to-[#0D0D0B]/50"
            />

            <div
              data-cursor-invert="true"
              className="relative z-10 w-full max-w-[780px] bg-[#0D0D0B] px-6 py-10 text-white shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] sm:px-12 sm:py-12"
            >
              <span className="paren-label text-[#9E9991]">Get In Touch</span>
              <h2 className="mt-4 text-[clamp(2.25rem,5.2vw,4.25rem)] font-medium leading-[0.95] tracking-[-0.025em] uppercase text-white">
                Open the Frame<span className="text-[var(--accent-primary)]">.</span>
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[#BFBAB2]">
                <span>Or just write:</span>
                <a
                  href={`mailto:${site.email}`}
                  className="border-b border-white/30 pb-0.5 text-white transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                >
                  {site.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  data-cursor="COPY"
                  className="inline-flex items-center gap-1.5 border border-white/20 px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-white/80 transition-colors hover:border-[var(--accent-primary)] hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-[var(--accent-primary)]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy
                    </>
                  )}
                </button>
              </div>

              <div className="mt-10 border-t border-white/15 pt-8">
                <div className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[#9E9991]">
                  Connect &amp; Socials
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {site.socials.map((soc, idx) => (
                    <a
                      key={soc.id || soc.label}
                      href={soc.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      data-cursor="OPEN"
                      className="group flex items-center justify-between gap-4 border border-white/15 bg-white/[0.03] px-5 py-4 transition-colors duration-200 hover:border-[var(--accent-primary)] hover:bg-white/[0.07]"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/15 bg-white/[0.04] text-white/80 transition-colors duration-200 group-hover:border-[var(--accent-primary)] group-hover:text-[var(--accent-primary)]">
                          <SocialIcon id={soc.id} label={soc.label} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[#9E9991] transition-colors group-hover:text-[var(--accent-primary)]">
                            <span>{String(idx + 1).padStart(2, '0')}</span>
                            <span>{soc.label}</span>
                          </div>
                          <div className="mt-1 truncate text-base font-medium text-white">
                            {soc.handle}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-white/50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)]" />
                    </a>
                  ))}

                  {site.phone && (
                    <a
                      href={`tel:${site.phone.replace(/[^+\d]/g, '')}`}
                      data-cursor="CALL"
                      className="group flex items-center justify-between gap-4 border border-white/15 bg-white/[0.03] px-5 py-4 transition-colors duration-200 hover:border-[var(--accent-primary)] hover:bg-white/[0.07]"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/15 bg-white/[0.04] text-white/80 transition-colors duration-200 group-hover:border-[var(--accent-primary)] group-hover:text-[var(--accent-primary)]">
                          <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[#9E9991] transition-colors group-hover:text-[var(--accent-primary)]">
                            <span>{String(site.socials.length + 1).padStart(2, '0')}</span>
                            <span>Direct Line</span>
                          </div>
                          <div className="mt-1 truncate text-base font-medium text-white">
                            {site.phone}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-white/50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)]" />
                    </a>
                  )}
                </div>

                <div className="mt-8 flex flex-col items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                  <a
                    href={`mailto:${site.email}`}
                    className="btn-pamidor-light"
                    data-cursor="EMAIL"
                  >
                    <span>Send an Email</span>
                    <ArrowRight className="pamidor-arrow h-4 w-4" />
                  </a>
                  <p className="text-xs text-[#9E9991]">
                    {site.location} · Reply usually the same day.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
