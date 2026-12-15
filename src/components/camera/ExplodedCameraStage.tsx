import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { createTimeline } from 'animejs';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { CAMERA_PARTS, type CameraLayerId } from '../../data/cameraParts';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { MININDU_PHOTOS } from '../../data/minindu';

const LENS_FAN_PRINTS = [
  { src: SOUTHFRAME_PHOTOS[0].src, title: SOUTHFRAME_PHOTOS[0].title, x: -245, y: -145, rot: -24, scale: 0.94 },
  { src: MININDU_PHOTOS[0].src, title: MININDU_PHOTOS[0].title, x: -315, y: 12, rot: -12, scale: 0.9 },
  { src: SOUTHFRAME_PHOTOS[2].src, title: SOUTHFRAME_PHOTOS[2].title, x: -215, y: 155, rot: -22, scale: 0.88 },
  { src: MININDU_PHOTOS[1].src, title: MININDU_PHOTOS[1].title, x: 245, y: -140, rot: 22, scale: 0.94 },
  { src: SOUTHFRAME_PHOTOS[3].src, title: SOUTHFRAME_PHOTOS[3].title, x: 315, y: 16, rot: 12, scale: 0.92 },
  { src: MININDU_PHOTOS[3].src, title: MININDU_PHOTOS[3].title, x: 215, y: 155, rot: 20, scale: 0.88 },
];

interface StoryState {
  progress: number;
  heroOpacity: number;
  beat1Opacity: number; // Camera right, Who is Minindu on left
  beat2Opacity: number; // Camera sideways, Photography divisions in front
  beat3Opacity: number; // Camera forward, Design craft
  beat4Opacity: number; // Solo lens rolls to right, statement on left
  calloutsVisible: boolean;
}

function bandOpacity(p: number, start: number, peakIn: number, peakOut: number, end: number): number {
  if (p <= start || p >= end) return 0;
  if (p < peakIn) return (p - start) / (peakIn - start);
  if (p > peakOut) return (end - p) / (end - peakOut);
  return 1;
}

function computeStoryState(p: number): StoryState {
  return {
    progress: p,
    heroOpacity: Math.max(0, 1 - Math.max(0, (p - 0.015) / 0.065)),
    beat1Opacity: bandOpacity(p, 0.07, 0.11, 0.20, 0.24),
    beat2Opacity: bandOpacity(p, 0.23, 0.27, 0.36, 0.40),
    beat3Opacity: bandOpacity(p, 0.39, 0.43, 0.51, 0.55),
    beat4Opacity: bandOpacity(p, 0.59, 0.625, 0.695, 0.73),
    calloutsVisible: p >= 0.85 && p <= 0.985,
  };
}

export function ExplodedCameraStage() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  const [activeLayer, setActiveLayer] = useState<CameraLayerId | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [story, setStory] = useState<StoryState>(() => computeStoryState(0));

  useEffect(() => {
    const section = sectionRef.current;
    const host = canvasHostRef.current;
    if (!section || !host) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Setup Three.js Clean Light Studio Scene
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

    const pivotRoot = new THREE.Group();
    const bodyGroup = new THREE.Group();
    const lensGroup = new THREE.Group();
    pivotRoot.add(bodyGroup);
    pivotRoot.add(lensGroup);
    scene.add(pivotRoot);

    let tl: ReturnType<typeof createTimeline> | null = null;
    let disposed = false;

    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x141417,
      transparent: true,
      opacity: 0.11,
    });

    // 2. Load User's Real 3D Model: /models/poliphemus-mkii.glb
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load(
      '/models/poliphemus-mkii.glb',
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

        const parts: Record<string, THREE.Object3D | undefined> = {};
        const originPos: Record<string, THREE.Vector3> = {};
        const originRot: Record<string, THREE.Euler> = {};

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

        // 3. Master 6-Beat Anime.js v4 Timeline (0 -> 10000ms)
        tl = createTimeline({
          autoplay: false,
          defaults: { ease: 'inOutCubic' },
        });

        // BEAT 0 -> BEAT 1 (0 -> 1200ms):
        // Camera starts large and slightly higher beneath title in Beat 0, then anchors on RIGHT edge
        tl.add(
          pivotRoot.position,
          { x: [0, 2.75], y: [-0.08, 0.0], z: [0, 0.35], duration: 1200 },
          0
        );
        tl.add(
          pivotRoot.scale,
          { x: [1.46, 1.55], y: [1.46, 1.55], z: [1.46, 1.55], duration: 1200 },
          0
        );
        tl.add(
          pivotRoot.rotation,
          { x: [Math.PI / 2, 0.04], y: [0, -0.14], z: [0, 0], duration: 1200 },
          0
        );

        // BEAT 2 (2200 -> 3000ms):
        // Camera scales back to full view and turns SIDEWAYS (side profile facing left toward text)
        tl.add(
          pivotRoot.scale,
          { x: 1, y: 1, z: 1, duration: 900 },
          2100
        );
        tl.add(
          pivotRoot.position,
          { x: 1.35, y: 0.02, z: 0, duration: 900 },
          2100
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.08, y: -Math.PI / 2 + 0.12, z: 0, duration: 950 },
          2100
        );

        // BEAT 3 (3800 -> 4600ms):
        // Camera rotates FORWARD facing viewer on LEFT/CENTER-LEFT (Design text on RIGHT)
        tl.add(
          pivotRoot.position,
          { x: -1.45, y: 0.02, duration: 950 },
          3700
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.12, y: 0.24, z: 0, duration: 950 },
          3700
        );

        // BEAT 4 (5250 -> 6950ms):
        // 1) Center pivot, detach lens smoothly forward, and sweep camera body completely off-screen
        tl.add(
          pivotRoot.position,
          { x: 0, y: 0, z: 0, duration: 550, ease: 'inOutCubic' },
          5250
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.04, y: 0, z: 0, duration: 550, ease: 'inOutCubic' },
          5250
        );
        tl.add(
          lensGroup.position,
          { x: 0, y: 0.14, z: 1.05, duration: 600, ease: 'outCubic' },
          5300
        );
        tl.add(
          bodyGroup.position,
          { x: -12, y: 0.2, z: -2.0, duration: 600, ease: 'inCubic' },
          5300
        );
        tl.add(
          bodyGroup.scale,
          { x: 0.001, y: 0.001, z: 0.001, duration: 500, ease: 'inQuad' },
          5350
        );

        // 2) Solo lens does a smooth roll spin and settles dead-center face-on before Polaroids bloom
        tl.add(
          lensGroup.rotation,
          { y: Math.PI / 2 - 0.3, x: 0.1, z: Math.PI, duration: 450, ease: 'inOutSine' },
          5500
        );
        tl.add(
          lensGroup.rotation,
          { x: 0.02, y: 0, z: Math.PI * 2, duration: 480, ease: 'outCubic' },
          5850
        );
        tl.add(
          lensGroup.position,
          { x: 0, y: 0.16, z: 0.85, duration: 480, ease: 'outCubic' },
          5850
        );

        // BEAT 5 (7150 -> 8100ms):
        // Camera body glides smoothly back in & lens reattaches cleanly onto bayonet mount
        tl.add(
          bodyGroup.scale,
          { x: 1, y: 1, z: 1, duration: 800, ease: 'outCubic' },
          7150
        );
        tl.add(
          bodyGroup.position,
          { x: 0, y: 0, z: 0, duration: 850, ease: 'outCubic' },
          7150
        );
        tl.add(
          lensGroup.position,
          { x: 0, y: 0, z: 0, duration: 850, ease: 'inOutCubic' },
          7200
        );
        tl.add(
          lensGroup.rotation,
          { x: 0, y: 0, z: Math.PI * 2, duration: 850, ease: 'inOutCubic' },
          7200
        );

        // BEAT 6 (8200 -> 9750ms):
        // Camera turns to 3/4 isometric & ALL SOLID PARTS DETACH cleanly into Designer Section!
        tl.add(
          pivotRoot.position,
          { x: 0, y: 0.05, z: 0, duration: 700 },
          8150
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.34, y: -0.72, z: 0.12, duration: 900, ease: 'outCubic' },
          8150
        );
        tl.add(
          camera.position,
          { x: -1.05, y: 1.35, z: 10.1, duration: 900, ease: 'outCubic' },
          8150
        );
        tl.add(
          edgeMat,
          { opacity: 0.24, duration: 800 },
          8250
        );

        const movePart = (
          key: string,
          delta: { x?: number; y?: number; z?: number },
          startMs: number,
          dur = 1250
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

        // Detach all solid body & lens modules
        movePart('evfModule', { y: 0.56, z: -0.1 }, 8350);
        movePart('topControls', { y: 0.32 }, 8320);
        movePart('leftModule', { x: -0.45 }, 8360);
        movePart('rightModule', { x: 0.45 }, 8360);
        movePart('frontGrip', { x: -0.22, z: 0.32 }, 8380);

        movePart('throatCollar', { z: 0.26 }, 8350);
        movePart('rearLensRing', { z: 0.54 }, 8400);
        movePart('apertureBarrel', { z: 0.84 }, 8450);
        movePart('focusBarrel', { z: 1.16 }, 8500);
        movePart('frontGlass', { z: 1.52 }, 8550);

        if (parts.apertureBarrel && originRot.apertureBarrel) {
          tl.add(
            parts.apertureBarrel.rotation,
            { z: originRot.apertureBarrel.z + 0.65, duration: 1250, ease: 'outSine' },
            8450
          );
        }
        if (parts.focusBarrel && originRot.focusBarrel) {
          tl.add(
            parts.focusBarrel.rotation,
            { z: originRot.focusBarrel.z - 0.45, duration: 1250, ease: 'outSine' },
            8500
          );
        }

        if (prefersReduced) {
          tl.seek(tl.duration * 0.92);
          setStory(computeStoryState(0.92));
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
      camera.aspect = w / h;
      const zoomScale = w < 640 ? 1.52 : w < 1024 ? 1.2 : 1.0;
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
      currentProgress += (targetProgress - currentProgress) * 0.11;

      if (tl && !prefersReduced) {
        tl.seek(currentProgress * tl.duration);
      }

      const nextStory = computeStoryState(currentProgress);

      // Fixed optical lookAt (no pointer-following camera movement)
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
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate(to);
  };

  const scrollPastStage = () => {
    document.getElementById('design')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="camera-blueprint"
      ref={sectionRef}
      className="relative h-[760vh] sm:h-[840vh] bg-[var(--bg-primary)]"
    >
      <div
        className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden bg-blueprint-grid px-4 pb-6 pt-20 sm:px-8 lg:px-12"
      >
        {/* Soft Bright Studio Backdrop */}
        <div className="pointer-events-none absolute inset-0 burgundy-radial" />

        {/* TOP SPACER FOR FIXED NAVBAR */}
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

        {/* STORY BEATS LAYER (z-0 for Beat 4 fanned prints behind lens, z-20 for foreground text) */}
        <div
          className={`relative mx-auto flex w-full max-w-[1440px] flex-1 items-center ${
            story.beat4Opacity > 0.05 ? 'z-0' : 'z-20'
          }`}
        >
          {/* BEAT 1: Camera tucked on RIGHT edge -> Editorial Bio Column on LEFT (matching reference Image 2) */}
          <div
            className="pointer-events-none absolute left-0 max-w-[540px] pr-6 transition-all duration-300"
            style={{
              opacity: story.beat1Opacity,
              transform: `translateY(${(1 - story.beat1Opacity) * 24}px)`,
            }}
          >
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-2 -top-7 text-6xl text-[var(--text-primary)]/12 sm:text-7xl"
                style={{ fontFamily: 'var(--font-script)' }}
              >
                Minindu,
              </span>
              <h2 className="relative font-display text-4xl font-bold tracking-[0.06em] uppercase text-[var(--text-primary)] sm:text-5xl">
                MININDU,
              </h2>
            </div>

            <div className="mt-5 space-y-4 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              <p>
                Working at the intersection of structured visual design and optical storytelling,
                Minindu Vithanage crafts brand identity systems, tactile packaging, and digital
                interfaces defined by restraint and clarity.
              </p>
              <p>
                Every frame obeys the same discipline: measured light, deliberate negative space,
                and architectural tension across both screen and print.
              </p>
              <p>
                From Colombo to global commissions, his practice unites commercial rigor with quiet
                editorial observation.
              </p>
            </div>

            <div className="mt-6 font-mono text-[11px] tracking-[0.14em] text-[var(--text-muted)]">
              @mininduvithanage
            </div>
          </div>

          {/* BEAT 2: Camera SIDEWAYS -> Two Photography Divisions in front of lens on LEFT */}
          <div
            className="pointer-events-none absolute left-0 max-w-lg transition-all duration-300"
            style={{
              opacity: story.beat2Opacity,
              transform: `translateY(${(1 - story.beat2Opacity) * 24}px)`,
            }}
          >
            <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--accent-bright)]">
              02 · TWO PHOTOGRAPHY DIVISIONS
            </span>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              Southframe &amp;{' '}
              <span className="font-serif font-light italic text-[var(--text-secondary)]">
                Personal Studies.
              </span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Commercial campaigns, architecture, and flagship events live under{' '}
              <strong className="font-medium text-[var(--text-primary)]">Southframe</strong>, while
              intimate portraits, monochrome street frames, and fine-art prints belong to{' '}
              <strong className="font-medium text-[var(--text-primary)]">
                Minindu Vithanage Photography
              </strong>
              .
            </p>
            <div
              className={`mt-6 flex flex-wrap gap-3 ${
                story.beat2Opacity > 0.15 ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <Link
                to="/photography/southframe"
                data-cursor="STUDIO"
                className="inline-flex items-center gap-2 border border-[var(--accent-primary)] bg-[var(--accent-tint)] px-4 py-2 font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-primary)] hover:text-white"
              >
                Southframe <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/photography/minindu"
                data-cursor="FINE ART"
                className="inline-flex items-center gap-2 border border-[var(--border-medium)] bg-[var(--bg-surface)]/85 px-4 py-2 font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent-bright)]"
              >
                Minindu Photography <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* BEAT 3: Camera FACES FORWARD on LEFT -> Design Craft on RIGHT */}
          <div
            className="pointer-events-none absolute right-0 max-w-lg text-left sm:text-right transition-all duration-300"
            style={{
              opacity: story.beat3Opacity,
              transform: `translateY(${(1 - story.beat3Opacity) * 24}px)`,
            }}
          >
            <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--accent-bright)]">
              03 · DESIGN DIRECTION
            </span>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              Systems Built with{' '}
              <span className="font-serif font-light italic text-[var(--text-secondary)]">
                Precision.
              </span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              From tactile packaging and Swiss editorial monographs to dark-mode digital products,
              every design decision balances typographic discipline with atmosphere.
            </p>
          </div>

          {/* BEAT 4: Solo Lens Face-On Center with Fanned White-Bordered Photo Prints (matching reference Image 1) */}
          <div
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-400"
            style={{ opacity: story.beat4Opacity }}
          >
            {/* Radial fanned photo cards positioned behind the centered 3D lens */}
            <div className="relative flex h-[450px] w-full max-w-[920px] items-center justify-center">
              {LENS_FAN_PRINTS.map((print, idx) => (
                <div
                  key={idx}
                  className="absolute w-36 sm:w-44 rounded-[2px] bg-[#f5f5f2] p-2 pb-4 shadow-[0_18px_38px_rgba(20,20,23,0.22)] transition-transform duration-500"
                  style={{
                    transform: `translate(${print.x * story.beat4Opacity}px, ${print.y * story.beat4Opacity}px) rotate(${print.rot * story.beat4Opacity}deg) scale(${0.7 + print.scale * 0.3 * story.beat4Opacity})`,
                  }}
                >
                  <img
                    src={print.src}
                    alt={print.title}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="mt-2 truncate text-center font-display text-[10px] font-bold tracking-tight text-[#141417]">
                    {print.title}
                  </div>
                </div>
              ))}
            </div>

            {/* Clean centered tagline well below lens & fanned prints */}
            <div
              className="mt-8 text-center transition-all duration-300"
              style={{
                transform: `translateY(${(1 - story.beat4Opacity) * 18}px)`,
              }}
            >
              <p className="font-sans text-xs tracking-[0.04em] text-[var(--text-secondary)] sm:text-base">
                Capturing light, form, and legacy. One frame at a time.
              </p>
              <h3 className="mt-1.5 font-display text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                Southframe · Minindu Vithanage Photography
              </h3>
            </div>
          </div>

          {/* BEAT 6: Final Disassembly Callouts (Desktop, only interactive when visible) */}
          <div
            className={`absolute inset-0 hidden lg:block transition-opacity duration-500 ${
              story.calloutsVisible ? 'pointer-events-none opacity-100' : 'pointer-events-none opacity-0 invisible'
            }`}
          >
            {story.calloutsVisible &&
              [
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
        </div>

        {/* BOTTOM SCROLL PROMPT & PROGRESS RAIL */}
        <div className="relative z-20 mx-auto w-full max-w-[1440px]">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-mono text-[10px] sm:text-[11px] text-[var(--text-secondary)]">
              {story.progress < 0.05 ? (
                <button
                  type="button"
                  onClick={scrollPastStage}
                  className="inline-flex items-center gap-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-bright)] animate-bounce" />
                  <span>Scroll to explore the story &amp; disassemble camera</span>
                </button>
              ) : (
                <span className="text-[var(--text-muted)]">
                  {story.progress < 0.84
                    ? 'Keep scrolling to follow the lens'
                    : 'Full assembly detached · Entering Design Showcase'}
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
