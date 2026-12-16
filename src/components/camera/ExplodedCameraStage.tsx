import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { createTimeline } from 'animejs';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { CAMERA_PARTS, type CameraLayerId } from '../../data/cameraParts';
import { DESIGN_PROJECTS } from '../../data/design';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { MININDU_PHOTOS } from '../../data/minindu';
import { assetUrl } from '../../utils/assetPath';

interface StoryState {
  progress: number;
  heroOpacity: number;
  beat1Opacity: number; // Camera right-cropped, Minindu bio on left
  beat2Opacity: number; // Camera sideways left, 2 Photography Archival Cards on right
  beat3Opacity: number; // Camera forward right, Design Polaroid Collage on left
  beat4Opacity: number; // Solo lens center + 6 fanned Polaroids
  calloutsVisible: boolean; // Beat 6: Full 11-part disassembly
}

const LENS_FAN_PRINTS = [
  { src: SOUTHFRAME_PHOTOS[0].src, title: SOUTHFRAME_PHOTOS[0].title, x: -245, y: -145, rot: -24, scale: 0.94 },
  { src: MININDU_PHOTOS[0].src, title: MININDU_PHOTOS[0].title, x: -315, y: 12, rot: -12, scale: 0.9 },
  { src: SOUTHFRAME_PHOTOS[2].src, title: SOUTHFRAME_PHOTOS[2].title, x: -215, y: 155, rot: -22, scale: 0.88 },
  { src: MININDU_PHOTOS[1].src, title: MININDU_PHOTOS[1].title, x: 245, y: -140, rot: 22, scale: 0.94 },
  { src: SOUTHFRAME_PHOTOS[3].src, title: SOUTHFRAME_PHOTOS[3].title, x: 315, y: 16, rot: 12, scale: 0.92 },
  { src: MININDU_PHOTOS[3].src, title: MININDU_PHOTOS[3].title, x: 215, y: 155, rot: 20, scale: 0.88 },
];

function ArchivalBarcode({ label }: { label: string }) {
  const bars = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2];
  let x = 0;
  return (
    <div className="flex flex-col items-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 96 24"
        className="h-5 w-20 text-[#141417]"
        fill="currentColor"
      >
        {bars.map((w, idx) => {
          const rect = <rect key={idx} x={x} y={0} width={w} height={22} />;
          x += w + (idx % 2 === 0 ? 2 : 3);
          return rect;
        })}
      </svg>
      <span className="mt-0.5 font-mono text-[7px] tracking-[0.38em] uppercase text-[#52504c]">
        {label}
      </span>
    </div>
  );
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function bandOpacity(p: number, start: number, peakIn: number, peakOut: number, end: number): number {
  if (p <= start || p >= end) return 0;
  if (p < peakIn) return easeInOutCubic((p - start) / (peakIn - start));
  if (p > peakOut) return easeInOutCubic((end - p) / (end - peakOut));
  return 1;
}

function computeStoryState(p: number): StoryState {
  return {
    progress: p,
    heroOpacity: easeInOutCubic(Math.max(0, 1 - Math.max(0, (p - 0.01) / 0.05))),
    beat1Opacity: bandOpacity(p, 0.105, 0.125, 0.16, 0.18),
    beat2Opacity: bandOpacity(p, 0.25, 0.275, 0.335, 0.36),
    beat3Opacity: bandOpacity(p, 0.43, 0.455, 0.515, 0.54),
    beat4Opacity: bandOpacity(p, 0.615, 0.645, 0.70, 0.725),
    calloutsVisible: p >= 0.88 && p <= 0.995,
  };
}

export function ExplodedCameraStage() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const isMobileRef = useRef(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const navigate = useNavigate();

  const [activeLayer, setActiveLayer] = useState<CameraLayerId | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [story, setStory] = useState<StoryState>(() => computeStoryState(0));

  useEffect(() => {
    const section = sectionRef.current;
    const host = canvasHostRef.current;
    if (!section || !host) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.05, 100);
    camera.position.set(0, 0.05, 8.6);
    camera.lookAt(0, 0, 0.2);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xc8c6c2, 1.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.15);
    keyLight.position.set(-4, 7, 8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf5f3ef, 1.15);
    fillLight.position.set(5, -3, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.9);
    rimLight.position.set(0, 5, -6);
    scene.add(rimLight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);

    const mobileStageGroup = new THREE.Group();
    const driftGroup = new THREE.Group();
    const pivotRoot = new THREE.Group();
    // Lock initial Beat 0 transform immediately so there is never a 2-angle flash on load
    pivotRoot.position.set(0, -0.08, 0);
    pivotRoot.rotation.set(Math.PI / 2, 0, 0);
    pivotRoot.scale.setScalar(1.46);

    const bodyGroup = new THREE.Group();
    const lensGroup = new THREE.Group();
    pivotRoot.add(bodyGroup);
    pivotRoot.add(lensGroup);
    driftGroup.add(pivotRoot);
    mobileStageGroup.add(driftGroup);
    scene.add(mobileStageGroup);

    let tl: ReturnType<typeof createTimeline> | null = null;
    let disposed = false;
    const parts: Record<string, THREE.Object3D | undefined> = {};
    const originPos: Record<string, THREE.Vector3> = {};
    const originRot: Record<string, THREE.Euler> = {};

    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x141417,
      transparent: true,
      opacity: 0.11,
    });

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
            const edges = new THREE.EdgesGeometry(obj.geometry, 28);
            const lines = new THREE.LineSegments(edges, edgeMat);
            obj.add(lines);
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
            originRot[name] = obj.rotation.clone();
            bodyGroup.add(obj);
          }
        });

        lensNames.forEach((name) => {
          const obj = byName(name);
          if (obj) {
            parts[name] = obj;
            originPos[name] = obj.position.clone();
            originRot[name] = obj.rotation.clone();
            lensGroup.add(obj);
          }
        });

        setModelLoaded(true);

        // Master 7-Beat Unified Anime.js Timeline (0 -> 10000ms)
        tl = createTimeline({
          autoplay: false,
          defaults: { ease: 'inOutCubic' },
        });

        // BEAT 0 -> BEAT 1 (400 -> 1100ms):
        // Camera arrives on RIGHT before Beat 1 text fades in at 1050ms
        tl.add(
          pivotRoot.position,
          { x: [0, 2.75], y: [-0.08, 0.0], z: [0, 0.35], duration: 700, ease: 'inOutCubic' },
          400
        );
        tl.add(
          pivotRoot.scale,
          { x: [1.46, 1.55], y: [1.46, 1.55], z: [1.46, 1.55], duration: 700, ease: 'inOutCubic' },
          400
        );
        tl.add(
          pivotRoot.rotation,
          { x: [Math.PI / 2, 0.04], y: [0, -0.14], z: [0, 0], duration: 700, ease: 'inOutCubic' },
          400
        );

        // TRANSITION TO BEAT 2 (1800 -> 2500ms):
        // Beat 1 text is already gone; camera glides to LEFT before Photography cards appear at 2500ms
        tl.add(
          pivotRoot.scale,
          { x: 0.88, y: 0.88, z: 0.88, duration: 700, ease: 'inOutCubic' },
          1800
        );
        tl.add(
          pivotRoot.position,
          { x: -2.85, y: 0.02, z: 0.0, duration: 700, ease: 'inOutCubic' },
          1800
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.08, y: Math.PI / 2 - 0.16, z: 0, duration: 700, ease: 'inOutCubic' },
          1800
        );

        // TRANSITION TO BEAT 3 (3600 -> 4300ms):
        // Beat 2 cards are already gone; camera glides to RIGHT before Design Polaroids appear at 4300ms
        tl.add(
          pivotRoot.scale,
          { x: 0.92, y: 0.92, z: 0.92, duration: 700, ease: 'inOutCubic' },
          3600
        );
        tl.add(
          pivotRoot.position,
          { x: 2.85, y: 0.04, z: 0.0, duration: 700, ease: 'inOutCubic' },
          3600
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.12, y: -0.24, z: 0, duration: 700, ease: 'inOutCubic' },
          3600
        );

        // TRANSITION TO BEAT 4 (5400 -> 6150ms):
        // Beat 3 Polaroids are already gone; camera centers, body exits, solo lens faces front before 6150ms
        tl.add(
          pivotRoot.position,
          { x: 0, y: 0, z: 0, duration: 500, ease: 'inOutCubic' },
          5400
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.04, y: 0, z: 0, duration: 500, ease: 'inOutCubic' },
          5400
        );
        tl.add(
          lensGroup.position,
          { x: 0, y: 0.14, z: 1.05, duration: 500, ease: 'outCubic' },
          5450
        );
        tl.add(
          bodyGroup.position,
          { x: -12, y: 0.2, z: -2.0, duration: 500, ease: 'inCubic' },
          5450
        );
        tl.add(
          bodyGroup.scale,
          { x: 0.001, y: 0.001, z: 0.001, duration: 420, ease: 'inQuad' },
          5500
        );
        tl.add(
          lensGroup.rotation,
          { y: Math.PI / 2 - 0.3, x: 0.1, z: Math.PI, duration: 380, ease: 'inOutSine' },
          5600
        );
        tl.add(
          lensGroup.rotation,
          { x: 0.02, y: 0, z: Math.PI * 2, duration: 400, ease: 'outCubic' },
          5800
        );
        tl.add(
          lensGroup.position,
          { x: 0, y: 0.16, z: 0.85, duration: 400, ease: 'outCubic' },
          5800
        );

        // BEAT 5 (7250 -> 8000ms):
        // Body glides back & lens reattaches cleanly
        tl.add(
          bodyGroup.scale,
          { x: 1, y: 1, z: 1, duration: 700, ease: 'outCubic' },
          7250
        );
        tl.add(
          bodyGroup.position,
          { x: 0, y: 0, z: 0, duration: 750, ease: 'outCubic' },
          7250
        );
        tl.add(
          lensGroup.position,
          { x: 0, y: 0, z: 0, duration: 750, ease: 'inOutCubic' },
          7300
        );
        tl.add(
          lensGroup.rotation,
          { x: 0, y: 0, z: Math.PI * 2, duration: 750, ease: 'inOutCubic' },
          7300
        );

        // BEAT 6 (8050 -> 10000ms):
        // Full 11-Part Solid Disassembly Finale right above Contact!
        tl.add(
          pivotRoot.position,
          { x: 0, y: 0.05, z: 0, duration: 550 },
          8050
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.34, y: -0.72, z: 0.12, duration: 700, ease: 'outCubic' },
          8050
        );
        tl.add(
          camera.position,
          { x: -1.05, y: 1.35, z: 10.1, duration: 700, ease: 'outCubic' },
          8050
        );
        tl.add(
          edgeMat,
          { opacity: 0.24, duration: 600 },
          8100
        );

        const movePart = (
          key: string,
          delta: { x?: number; y?: number; z?: number },
          startMs: number,
          dur = 800
        ) => {
          const obj = parts[key];
          const orig = originPos[key];
          if (!obj || !orig || !tl) return;
          tl.add(
            obj.position,
            {
              x: orig.x + (delta.x ?? 0),
              y: orig.y + (delta.y ?? 0),
              z: orig.z + (delta.z ?? 0),
              duration: dur,
              ease: 'outQuart',
            },
            startMs
          );
        };

        movePart('evfModule', { y: 0.62, z: -0.12 }, 8060, 800);
        movePart('topControls', { y: 0.36 }, 8050, 800);
        movePart('leftModule', { x: -0.48 }, 8080, 800);
        movePart('rightModule', { x: 0.48 }, 8080, 800);
        movePart('frontGrip', { x: -0.26, z: 0.36 }, 8100, 800);

        // Front-to-back stagger ensures no rear barrel can ever overtake or override frontGlass
        movePart('frontGlass', { z: 2.62 }, 8050, 800);
        movePart('focusBarrel', { z: 2.00 }, 8090, 800);
        movePart('apertureBarrel', { z: 1.42 }, 8130, 800);
        movePart('rearLensRing', { z: 0.88 }, 8170, 800);
        movePart('throatCollar', { z: 0.40 }, 8210, 800);

        if (prefersReduced) {
          tl.seek(tl.duration * 0.92);
          setStory(computeStoryState(0.92));
        } else {
          tl.seek(currentProgress * tl.duration);
        }
      },
      undefined,
      (err) => {
        console.error('Failed to load poliphemus-mkii.glb:', err);
      }
    );

    const handleResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const mobile = w < 768;
      isMobileRef.current = mobile;
      setIsMobile(mobile);
      camera.aspect = w / h;
      const zoomScale = w < 640 ? 1.72 : w < 1024 ? 1.24 : 1.0;
      camera.zoom = 1 / zoomScale;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    handleResize();

    let currentProgress = 0;
    let targetProgress = 0;
    let rafId = 0;

    const updateTargetFromScroll = () => {
      const rect = section.getBoundingClientRect();
      const scrollableDistance = section.offsetHeight - window.innerHeight;
      if (scrollableDistance <= 0) return;
      const raw = -rect.top / scrollableDistance;
      targetProgress = Math.max(0, Math.min(1, raw));
    };

    const tick = () => {
      currentProgress += (targetProgress - currentProgress) * 0.068;

      if (tl && !prefersReduced) {
        tl.seek(currentProgress * tl.duration);
      }

      // Calm low-frequency float on driftGroup + individual mechanical part micro-motion on scroll
      if (!prefersReduced) {
        const p = currentProgress;
        driftGroup.rotation.set(
          Math.sin(p * 7) * 0.025,
          Math.sin(p * 9) * 0.045,
          Math.sin(p * 6) * 0.015
        );
        driftGroup.position.set(0, Math.sin(p * 8) * 0.028, 0);

        // Coaxial mechanical breathing (pure Z/Y translation so off-center barrel pivots never skew)
        if (p < 0.80) {
          if (parts.frontGlass && originPos.frontGlass) {
            parts.frontGlass.position.z = originPos.frontGlass.z + Math.sin(p * 18) * 0.035;
          }
          if (parts.focusBarrel && originPos.focusBarrel) {
            parts.focusBarrel.position.z = originPos.focusBarrel.z + Math.sin(p * 18 + 0.6) * 0.022;
          }
          if (parts.evfModule && originPos.evfModule) {
            parts.evfModule.position.y = originPos.evfModule.y + Math.sin(p * 16) * 0.024;
          }
        }
      }

      // Stateless mobile stage framing: centered visually at world X=0 and sized to fill each beat cleanly
      if (isMobileRef.current) {
        const w1 = bandOpacity(currentProgress, 0.04, 0.10, 0.17, 0.23); // Beat 1: Minindu bio
        const w2 = bandOpacity(currentProgress, 0.18, 0.24, 0.35, 0.41); // Beat 2: Photography divisions
        const w3 = bandOpacity(currentProgress, 0.36, 0.42, 0.52, 0.58); // Beat 3: Design polaroids
        const w6 = bandOpacity(currentProgress, 0.80, 0.87, 1.0, 1.01);  // Beat 6: Exploded assembly

        const w6Explode = bandOpacity(currentProgress, 0.81, 0.89, 1.0, 1.01);
        const mobileScale = 1 - 0.10 * w1 + 0.42 * w2 + 0.06 * w3 - 0.08 * w6;
        const mobileY = 1.02 * w1 + 1.18 * w2 + 1.56 * w3 + 0.55 * w6;
        // Keep pivotRoot horizontally centered all the way until Beat 4 finishes centering pivotRoot.position.x at 0.59
        const centerWeight = bandOpacity(currentProgress, 0.03, 0.05, 0.60, 0.64);
        // Side-profile lens in Beat 2 extends in +X; exploded assembly in Beat 6 leans left in -X as parts separate
        const visualOffsetX = -0.58 * w2 + 0.46 * w6Explode;

        mobileStageGroup.scale.setScalar(mobileScale);
        mobileStageGroup.position.set(
          -pivotRoot.position.x * mobileScale * centerWeight + visualOffsetX,
          mobileY,
          0
        );
      } else {
        mobileStageGroup.position.set(0, 0, 0);
        mobileStageGroup.scale.setScalar(1);
      }

      const nextStory = computeStoryState(currentProgress);
      camera.lookAt(0, 0, 0.25);
      renderer.render(scene, camera);

      setStory((prev) => {
        if (Math.abs(prev.progress - currentProgress) < 0.002) return prev;
        return nextStory;
      });

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', () => {
      handleResize();
      updateTargetFromScroll();
    });
    updateTargetFromScroll();
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTargetFromScroll);
      window.removeEventListener('resize', handleResize);
      tl?.pause();
      dracoLoader.dispose();
      edgeMat.dispose();
      pivotRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleNavigate = (to: string) => {
    if (to.startsWith('/#')) {
      const id = to.slice(2);
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    navigate(to);
  };

  const scrollToNext = () => {
    window.scrollTo({ top: window.innerHeight * 1.1, behavior: 'smooth' });
  };

  return (
    <section
      id="camera-blueprint"
      ref={sectionRef}
      className="relative h-[1080vh] sm:h-[1200vh] bg-[var(--bg-primary)]"
    >
      <div className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden bg-blueprint-grid px-4 pb-6 pt-20 sm:px-8 lg:px-12">
        <div className="pointer-events-none absolute inset-0 burgundy-radial" />
        <div className="h-2" />

        {/* BEAT 0 (0%): HERO TITLE LAYER */}
        <div
          className="pointer-events-none absolute inset-x-0 top-[11%] sm:top-[10%] z-0 mx-auto flex max-w-[1200px] flex-col items-center px-4 text-center transition-transform duration-300"
          style={{
            opacity: story.heroOpacity,
            transform: `translateY(${(1 - story.heroOpacity) * -28}px)`,
          }}
        >
          <span className="rounded-full border border-[var(--border-strong)] bg-white/40 px-4 py-1 font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--text-secondary)]">
            VOL. 1
          </span>
          <div className="mt-2 flex flex-col items-center leading-[0.88]">
            <span className="font-sans text-2xl font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
              Minindu
            </span>
            <h1
              className="mt-0.5 text-5xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-7xl lg:text-[7.2rem]"
              style={{ fontFamily: 'var(--font-editorial-bold)' }}
            >
              Vithanage
            </h1>
            <span
              className="mt-2 text-2xl text-[var(--text-secondary)] sm:text-4xl"
              style={{ fontFamily: 'var(--font-script)' }}
            >
              Every frame tells a story.
            </span>
          </div>
        </div>

        {/* FULL-STAGE 3D POLIPHEMUS GLB CANVAS */}
        <div
          ref={canvasHostRef}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          aria-label="Interactive 3D Poliphemus MKII modular medium format camera scroll story"
        />

        {!modelLoaded && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--text-muted)]">
            Loading 3D Camera Assembly...
          </div>
        )}

        {/* UNIFIED STORY BEATS LAYER */}
        <div
          className={`relative mx-auto flex w-full max-w-[1440px] flex-1 items-center ${
            story.beat4Opacity > 0.05 ? 'z-0' : 'z-20'
          }`}
        >
          {/* BEAT 1: Camera Right-Cropped -> Editorial Bio Column (Bottom-docked on mobile, left on desktop) */}
          {story.beat1Opacity > 0.01 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-10 mx-auto max-w-[540px] border border-[var(--border-subtle)] bg-[#e4e4e2]/88 p-4 backdrop-blur-md md:inset-x-auto md:bottom-auto md:left-0 md:border-0 md:bg-transparent md:p-0 md:pr-6 md:backdrop-blur-none"
              style={{
                opacity: story.beat1Opacity,
                transform: `translateY(${(1 - story.beat1Opacity) * 20}px)`,
              }}
            >
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-2 -top-5 text-5xl text-[var(--text-primary)]/12 sm:-top-7 sm:text-7xl"
                  style={{ fontFamily: 'var(--font-script)' }}
                >
                  Minindu,
                </span>
                <h2 className="relative font-display text-3xl font-bold tracking-[0.06em] uppercase text-[var(--text-primary)] sm:text-5xl">
                  MININDU,
                </h2>
              </div>

              <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:mt-5 sm:space-y-4 sm:text-sm">
                <p>
                  Working at the intersection of structured visual design and optical storytelling,
                  Minindu Vithanage crafts brand identity systems, tactile packaging, and digital
                  interfaces defined by restraint and clarity.
                </p>
                <p className="hidden sm:block">
                  Every frame obeys the same discipline: measured light, deliberate negative space,
                  and architectural tension across both screen and print.
                </p>
                <p>
                  From Colombo to global commissions, his practice unites commercial rigor with
                  quiet editorial observation.
                </p>
              </div>

              <div className="mt-3 font-mono text-[10px] tracking-[0.14em] text-[var(--text-muted)] sm:mt-6 sm:text-[11px]">
                @minindu01
              </div>
            </div>
          )}

          {/* BEAT 2: Camera Sideways LEFT -> 2 Photography Archival Cards (Compact 2-col on mobile, full on desktop) */}
          {story.beat2Opacity > 0.01 && (
            <div
              className={`absolute inset-x-0 bottom-8 mx-auto w-full max-w-[630px] md:inset-x-auto md:bottom-auto md:right-0 ${
                story.beat2Opacity > 0.2 ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
              style={{
                opacity: story.beat2Opacity,
                transform: `translate3d(${isMobile ? 0 : (1 - story.beat2Opacity) * 32}px, ${(1 - story.beat2Opacity) * 16}px, 0) scale(${0.96 + story.beat2Opacity * 0.04})`,
              }}
            >
              <div className="mb-2.5 flex items-center justify-between sm:mb-4">
                <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.22em] uppercase text-[var(--accent-bright)]">
                  01 · TWO PHOTOGRAPHY DIVISIONS
                </span>
                <span className="hidden sm:inline font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                  SELECT TO ENTER GALLERY
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-5">
                {/* Southframe Archival Card */}
                <Link
                  to="/photography/southframe"
                  data-cursor="SOUTHFRAME"
                  className="group flex flex-col justify-between border border-[var(--border-subtle)] bg-[#f8f8f6] p-3 shadow-[0_20px_48px_rgba(20,20,23,0.12)] transition-all duration-400 hover:-translate-y-1 hover:border-[var(--accent-primary)] sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[8px] tracking-[0.16em] uppercase text-[#141417] sm:text-[9px] sm:tracking-[0.22em]">
                      SOUTHFRAME
                    </span>
                    <div className="hidden sm:flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full bg-[#141417]" />
                      <span className="h-1 w-1 rounded-full bg-[#141417]" />
                      <span className="h-1 w-1 rounded-full bg-[#141417]" />
                    </div>
                  </div>

                  <div className="mt-2.5 aspect-[4/3] w-full overflow-hidden bg-[#16161a] sm:mt-4">
                    <img
                      src={SOUTHFRAME_PHOTOS[0].src}
                      alt={SOUTHFRAME_PHOTOS[0].alt}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>

                  <div className="mt-2.5 sm:mt-4">
                    <h3 className="font-display text-sm font-bold leading-tight text-[#8b1e2d] sm:text-xl">
                      Southframe Studio.
                    </h3>
                    <p className="mt-1 hidden text-[11px] leading-relaxed text-[#4c4a46] sm:block">
                      Commercial campaigns, architecture, and flagship live events.
                    </p>
                  </div>

                  <div className="mt-3 flex items-end justify-between border-t border-black/10 pt-2 sm:mt-5 sm:pt-3">
                    <div>
                      <div className="font-sans text-[10px] font-medium text-[#141417] sm:text-xs">
                        01 Commercial
                      </div>
                      <div className="hidden sm:block font-mono text-[9px] text-[#52504c]">
                        southframe.lk
                      </div>
                    </div>
                    <div className="hidden sm:block">
                      <ArchivalBarcode label="STUDIO" />
                    </div>
                  </div>
                </Link>

                {/* Minindu Vithanage Photography Archival Card */}
                <Link
                  to="/photography/minindu"
                  data-cursor="FINE ART"
                  className="group flex flex-col justify-between border border-[var(--border-subtle)] bg-[#f8f8f6] p-3 shadow-[0_20px_48px_rgba(20,20,23,0.12)] transition-all duration-400 hover:-translate-y-1 hover:border-[var(--accent-primary)] sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[8px] tracking-[0.16em] uppercase text-[#141417] sm:text-[9px] sm:tracking-[0.22em]">
                      PERSONAL
                    </span>
                    <div className="hidden sm:flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full bg-[#141417]" />
                      <span className="h-1 w-1 rounded-full bg-[#141417]" />
                      <span className="h-1 w-1 rounded-full bg-[#141417]" />
                    </div>
                  </div>

                  <div className="mt-2.5 aspect-[4/3] w-full overflow-hidden bg-[#16161a] sm:mt-4">
                    <img
                      src={MININDU_PHOTOS[0].src}
                      alt={MININDU_PHOTOS[0].alt}
                      className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>

                  <div className="mt-2.5 sm:mt-4">
                    <h3 className="font-display text-sm font-bold leading-tight text-[#141417] sm:text-xl">
                      Minindu Vithanage.
                    </h3>
                    <p className="mt-1 hidden text-[11px] leading-relaxed text-[#4c4a46] sm:block">
                      Portraiture, silver-gelatin street monochrome &amp; fine-art studies.
                    </p>
                  </div>

                  <div className="mt-3 flex items-end justify-between border-t border-black/10 pt-2 sm:mt-5 sm:pt-3">
                    <div>
                      <div className="font-sans text-[10px] font-medium text-[#141417] sm:text-xs">
                        02 Fine-Art
                      </div>
                      <div className="hidden sm:block font-mono text-[9px] text-[#52504c]">
                        minindu.studio
                      </div>
                    </div>
                    <div className="hidden sm:block">
                      <ArchivalBarcode label="ARCHIVE" />
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          )}

          {/* BEAT 3: Camera Forward RIGHT -> Design Polaroid Collage (Bottom-docked on mobile, left on desktop) */}
          {story.beat3Opacity > 0.01 && (
            <div
              className={`absolute inset-x-0 bottom-8 mx-auto w-full max-w-[590px] md:inset-x-auto md:bottom-auto md:left-0 ${
                story.beat3Opacity > 0.2 ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
              style={{
                opacity: story.beat3Opacity,
                transform: `translate3d(${isMobile ? 0 : (1 - story.beat3Opacity) * -32}px, ${(1 - story.beat3Opacity) * 16}px, 0) scale(${0.96 + story.beat3Opacity * 0.04})`,
              }}
            >
              <div className="relative mb-4 flex flex-wrap items-center gap-2.5 sm:mb-6 sm:inline-block">
                <h2
                  className="text-3xl font-bold leading-[0.95] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl"
                  style={{ fontFamily: 'var(--font-editorial-bold)' }}
                >
                  Design Collection
                </h2>
                <span
                  className="inline-block rotate-[-4deg] px-2 py-0.5 font-mono text-[8px] font-semibold tracking-[0.16em] uppercase text-white shadow-sm sm:absolute sm:-bottom-2 sm:-right-5 sm:rotate-[-7deg] sm:px-2.5 sm:text-[9px]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  CASE STUDIES
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-6">
                {DESIGN_PROJECTS.map((project, idx) => {
                  const tilts = [-4, 3, -2.5, 4];
                  return (
                    <Link
                      key={project.slug}
                      to={`/design/${project.slug}`}
                      data-cursor="CASE STUDY"
                      className="group relative rounded-[2px] bg-[#f5f5f2] p-2 pb-3 shadow-[0_18px_38px_rgba(20,20,23,0.16)] transition-all duration-400 hover:z-30 hover:!rotate-0 hover:scale-[1.04] sm:p-2.5 sm:pb-4"
                      style={{ transform: `rotate(${tilts[idx % tilts.length]}deg)` }}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1a1a1f]">
                        <img
                          src={project.coverImage}
                          alt={project.title}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center bg-black/65 text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </div>
                      <div className="mt-2 text-center sm:mt-2.5">
                        <h3 className="truncate font-display text-xs font-bold tracking-tight text-[#141417] sm:text-sm">
                          {project.title}
                        </h3>
                        <p className="truncate font-sans text-[9px] text-[#52504c] sm:text-[10px]">
                          {project.category} · {project.year}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* BEAT 4: Solo Lens Face-On Center with 6 Fanned Polaroids (Scaled cleanly on mobile) */}
          {story.beat4Opacity > 0.01 && (
            <div
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
              style={{ opacity: story.beat4Opacity }}
            >
              <div className="-mt-4 relative flex h-[380px] w-full max-w-[920px] items-center justify-center sm:mt-0 sm:h-[450px]">
                {LENS_FAN_PRINTS.map((print, idx) => {
                  const spreadX = isMobile ? 0.36 : 1;
                  const spreadY = isMobile ? 0.62 : 1;
                  const scrollTwist = (story.progress - 0.67) * 36;
                  const scrollFloatY = Math.sin(story.progress * 18 + idx) * 4;
                  return (
                    <div
                      key={idx}
                      className="absolute w-24 rounded-[2px] bg-[#f5f5f2] p-1.5 pb-2.5 shadow-[0_18px_38px_rgba(20,20,23,0.22)] sm:w-44 sm:p-2 sm:pb-4"
                      style={{
                        transform: `translate(${print.x * spreadX * story.beat4Opacity}px, ${print.y * spreadY * story.beat4Opacity + scrollFloatY}px) rotate(${print.rot * story.beat4Opacity + scrollTwist * (idx % 2 === 0 ? 0.35 : -0.35)}deg) scale(${0.7 + print.scale * 0.3 * story.beat4Opacity})`,
                      }}
                    >
                      <img
                        src={print.src}
                        alt={print.title}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <div className="mt-1.5 truncate text-center font-display text-[8px] font-bold tracking-tight text-[#141417] sm:mt-2 sm:text-[10px]">
                        {print.title}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                className="mt-4 px-4 text-center sm:mt-8"
                style={{
                  transform: `translateY(${(1 - story.beat4Opacity) * 18}px)`,
                }}
              >
                <p className="font-sans text-xs tracking-[0.04em] text-[var(--text-secondary)] sm:text-base">
                  Capturing light, form, and legacy. One frame at a time.
                </p>
                <h3 className="mt-1 font-display text-base font-bold tracking-tight text-[var(--text-primary)] sm:mt-1.5 sm:text-2xl">
                  Southframe · Minindu Vithanage Photography
                </h3>
              </div>
            </div>
          )}

          {/* BEAT 6: Final 11-Part Disassembly Callouts (Responsive: 2x2 bar on mobile, 4 corners on desktop) */}
          {story.calloutsVisible && (
            <>
              <div className="pointer-events-none absolute inset-0 hidden lg:block">
                {[
                  { part: CAMERA_PARTS[0], style: { left: '16px', bottom: '18px' } },
                  { part: CAMERA_PARTS[2], style: { right: '16px', top: '20px' } },
                  { part: CAMERA_PARTS[3], style: { right: '16px', top: '210px' } },
                  { part: CAMERA_PARTS[1], style: { right: '16px', bottom: '18px' } },
                ].map(({ part, style }) => {
                  const isActive = activeLayer === part.id;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onMouseEnter={() => setActiveLayer(part.id)}
                      onMouseLeave={() => setActiveLayer(null)}
                      onClick={() => handleNavigate(part.craftLink.to)}
                      data-cursor="OPEN"
                      className="pointer-events-auto absolute w-60 border p-3.5 text-left shadow-sm transition-all duration-300"
                      style={{
                        ...style,
                        backgroundColor: isActive
                          ? 'rgba(139, 30, 45, 0.12)'
                          : 'rgba(255, 255, 255, 0.9)',
                        borderColor: isActive ? 'var(--accent-bright)' : 'var(--border-medium)',
                        backdropFilter: 'blur(10px)',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[9px] tracking-[0.22em] uppercase text-[var(--accent-bright)]">
                          {part.code}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      </div>
                      <div className="mt-1 font-display text-sm font-medium text-[var(--text-primary)]">
                        {part.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {part.subtitle}
                      </div>
                      <div className="mt-2 border-t border-[var(--border-subtle)] pt-2 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--text-primary)]">
                        {part.craftLink.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Compact 2x2 Discipline Links */}
              <div className="pointer-events-auto absolute inset-x-0 bottom-4 grid grid-cols-2 gap-2 lg:hidden">
                {CAMERA_PARTS.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => handleNavigate(part.craftLink.to)}
                    className="flex items-center justify-between border border-[var(--border-medium)] bg-white/90 px-3 py-2 text-left backdrop-blur-md"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[8px] tracking-[0.18em] uppercase text-[var(--accent-bright)]">
                        {part.code}
                      </div>
                      <div className="truncate font-display text-[11px] font-medium text-[var(--text-primary)]">
                        {part.craftLink.discipline === 'Multidisciplinary Practice'
                          ? 'Practice & Contact'
                          : part.craftLink.discipline}
                      </div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* BOTTOM SCROLL PROMPT & PROGRESS RAIL */}
        <div className="relative z-20 mx-auto w-full max-w-[1440px]">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-mono text-[10px] sm:text-[11px] text-[var(--text-secondary)]">
              {story.progress < 0.05 ? (
                <button
                  type="button"
                  onClick={scrollToNext}
                  className="inline-flex items-center gap-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-bright)] animate-bounce" />
                  <span>Scroll to explore Photography, Design &amp; Disassembly</span>
                </button>
              ) : (
                <span className="text-[var(--text-muted)]">
                  {story.progress < 0.85
                    ? 'Keep scrolling to follow the story'
                    : 'Full assembly detached · Scroll down to Contact'}
                </span>
              )}
            </div>
          </div>

          <div className="relative h-[2px] w-full overflow-hidden bg-[var(--border-subtle)]">
            <div
              className="h-full transition-none"
              style={{
                width: `${Math.round(story.progress * 100)}%`,
                backgroundColor: 'var(--accent-bright)',
                boxShadow: '0 0 12px var(--accent-glow)',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
