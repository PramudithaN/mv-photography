import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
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
import { isWebKitEngine } from '../../utils/browser';
import { isLoaderRevealed, markModelReady, onLoaderRevealed } from '../../utils/loaderGate';
import { scrollToHomeSection } from '../../utils/scrollToSection';
import { SmoothImage } from '../ui/SmoothImage';

const IS_WEBKIT = isWebKitEngine();

const SelectedProjectsSection = lazy(() =>
  import('./SelectedProjectsSection').then((m) => ({ default: m.SelectedProjectsSection }))
);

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

function sectionInfluence(el: HTMLElement | null, vh: number): number {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const center = rect.top + rect.height * 0.5;
  const dist = Math.abs(center - vh * 0.5);
  const halfSpan = rect.height * 0.5 + vh * 0.45;
  return smoothstep(1 - dist / halfSpan);
}

function formatDisplayPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.replace(/^\+94\s*0(\d)/, '+94 $1');
}

// Module-level session flag & persistent Three.js engine so the 3D camera loads once and appears instantaneously on return
let hasCompletedCameraIntro = false;

interface PersistentCameraEngine {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  driftGroup: THREE.Group;
  pivotRoot: THREE.Group;
  bodyGroup: THREE.Group;
  lensGroup: THREE.Group;
  parts: Record<string, THREE.Object3D | undefined>;
  originPos: Record<string, THREE.Vector3>;
  partBoost: Record<string, number>;
  edgeMat: THREE.LineBasicMaterial;
  wireframeMat: THREE.LineBasicMaterial;
  wireGeometries: Array<{ geo: THREE.BufferGeometry; maxCount: number }>;
  trackedMaterials: Array<{
    mat: THREE.Material;
    origOpacity: number;
    origTransparent: boolean;
    origDepthWrite: boolean;
    origVisible: boolean;
  }>;
  isModelReady: boolean;
  modelLoadStarted: boolean;
  onReadyCallbacks: Set<() => void>;
  startModelLoad: () => void;
}

let persistentEngine: PersistentCameraEngine | null = null;

function getOrCreatePersistentEngine(width: number, height: number): PersistentCameraEngine {
  if (persistentEngine) return persistentEngine;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, width / height, 0.05, 100);
  camera.position.set(0, 0.1, 8.8);
  camera.lookAt(0, 0, 0.15);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xc8c6c2, 1.55);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.15);
  keyLight.position.set(-4.5, 6.5, 7.5);
  keyLight.castShadow = !IS_WEBKIT;
  if (!IS_WEBKIT) {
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
  }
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_WEBKIT ? 1.25 : 2));
  renderer.setSize(width, height);
  // Skip double-pass shadow map rendering on Safari/WebKit (2x GPU FPS with studio 3-point lights)
  renderer.shadowMap.enabled = !IS_WEBKIT;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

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

    const softLeft = ectx.createLinearGradient(40, 20, 190, 95);
    softLeft.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    softLeft.addColorStop(1, 'rgba(239, 238, 235, 0.15)');
    ectx.fillStyle = softLeft;
    ectx.fillRect(40, 22, 145, 54);

    ectx.fillStyle = 'rgba(239, 238, 235, 0.65)';
    ectx.fillRect(320, 32, 120, 28);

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

  const parts: Record<string, THREE.Object3D | undefined> = {};
  const originPos: Record<string, THREE.Vector3> = {};
  const partBoost: Record<string, number> = {};

  const edgeMat = new THREE.LineBasicMaterial({
    color: 0xefeeeb,
    transparent: true,
    opacity: 0.18,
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
  const wireGeometries: Array<{ geo: THREE.BufferGeometry; maxCount: number }> = [];
  const trackedMaterials: PersistentCameraEngine['trackedMaterials'] = [];
  const seenMaterials = new Set<THREE.Material>();
  const onReadyCallbacks = new Set<() => void>();

  const engine: PersistentCameraEngine = {
    scene,
    camera,
    renderer,
    driftGroup,
    pivotRoot,
    bodyGroup,
    lensGroup,
    parts,
    originPos,
    partBoost,
    edgeMat,
    wireframeMat,
    wireGeometries,
    trackedMaterials,
    isModelReady: false,
    modelLoadStarted: false,
    onReadyCallbacks,
    startModelLoad: () => {
      if (engine.modelLoadStarted) return;
      engine.modelLoadStarted = true;

      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(assetUrl('draco/'));
      const loader = new GLTFLoader();
      loader.setDRACOLoader(dracoLoader);

      loader.load(
        assetUrl('models/poliphemus-mkii.glb'),
        (gltf) => {
          const model = gltf.scene;
          model.scale.setScalar(1.72);
          const pendingMeshes: THREE.Mesh[] = [];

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

              const fullWire = new THREE.WireframeGeometry(obj.geometry);
              const maxCount = fullWire.attributes.position?.count ?? 0;
              fullWire.setDrawRange(0, 0);
              wireGeometries.push({ geo: fullWire, maxCount });
              const wireLines = new THREE.LineSegments(fullWire, wireframeMat);
              wireLines.renderOrder = 2;
              obj.add(wireLines);

              pendingMeshes.push(obj);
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
              partBoost[name] = 0;
              bodyGroup.add(obj);
            }
          });
          lensNames.forEach((name) => {
            const obj = byName(name);
            if (obj) {
              parts[name] = obj;
              originPos[name] = obj.position.clone();
              partBoost[name] = 0;
              lensGroup.add(obj);
            }
          });

          renderer.compile(scene, camera);

          let meshCursor = 0;
          const processEdgeBatch = () => {
            const batchEnd = Math.min(pendingMeshes.length, meshCursor + 4);
            for (; meshCursor < batchEnd; meshCursor++) {
              const meshObj = pendingMeshes[meshCursor];
              const edges = new THREE.EdgesGeometry(meshObj.geometry, 28);
              const lines = new THREE.LineSegments(edges, edgeMat);
              lines.renderOrder = 1;
              meshObj.add(lines);
            }
            if (meshCursor < pendingMeshes.length) {
              requestAnimationFrame(processEdgeBatch);
            } else {
              engine.isModelReady = true;
              dracoLoader.dispose();
              markModelReady();
              onReadyCallbacks.forEach((cb) => cb());
              onReadyCallbacks.clear();
            }
          };
          requestAnimationFrame(processEdgeBatch);
        },
        undefined,
        (err) => {
          engine.modelLoadStarted = false;
          console.error('Failed to load poliphemus-mkii.glb:', err);
        }
      );
    },
  };

  persistentEngine = engine;
  return engine;
}

function DesignGridOverlay() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none h-full w-full"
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
      className="group relative flex h-10 w-10 items-center justify-center border border-white/35 bg-white/[0.09] font-sans text-[13px] font-semibold tracking-tight text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-[#7A0909] sm:h-11 sm:w-11 sm:text-[14px]"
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
  frontGlass: { z: 2.15 },
  focusBarrel: { z: 1.6 },
  apertureBarrel: { z: 1.1 },
  rearLensRing: { z: 0.65 },
  throatCollar: { z: 0.28 },
};

const LAYER_TO_PARTS: Partial<Record<CameraLayerId, string[]>> = {
  'cam-front-lens': ['frontGlass', 'focusBarrel'],
  'cam-aperture': ['apertureBarrel', 'rearLensRing'],
  'cam-mount': ['throatCollar'],
  'cam-topdeck': ['topControls', 'evfModule'],
  'cam-body': ['chassis', 'frontGrip'],
  'cam-backplate': ['chassis', 'leftModule', 'rightModule', 'frontGrip'],
};

const INQUIRY_INTENTS = [
  {
    id: 'design',
    label: 'Brand & Visual Design',
    subject: 'Design Project Inquiry',
    message: 'Hi Minindu, I would love to discuss a brand or visual design project.',
  },
  {
    id: 'southframes',
    label: 'Commercial Shoot · Southframes',
    subject: 'Southframes Commercial Shoot Inquiry',
    message: 'Hi Minindu, I am looking to book a commercial or event shoot with Southframes.',
  },
  {
    id: 'editorial',
    label: 'Editorial & Portrait',
    subject: 'Portrait & Editorial Photography Inquiry',
    message: 'Hi Minindu, I would like to inquire about an editorial or portrait session.',
  },
] as const;

export function UnifiedCameraHome() {
  const { site, designMoodboards, southframePhotos, mininduPhotos, isLoading } = usePortfolio();
  const { theme } = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const heroMosaicItems = useMemo(() => {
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
  }, [southframePhotos, designMoodboards, mininduPhotos]);

  const lensDomeRef = useRef<HTMLDivElement | null>(null);
  const lensInnerGridRef = useRef<HTMLDivElement | null>(null);
  const lensContainerRef = useRef<HTMLDivElement | null>(null);
  const mobileMosaicGridRef = useRef<HTMLDivElement | null>(null);
  const mobileMosaicDriftRef = useRef(0);
  const mobileFisheyeMaskRef = useRef<HTMLDivElement | null>(null);
  const desktopMosaicGridRef = useRef<HTMLDivElement | null>(null);
  const desktopMosaicDriftRef = useRef(0);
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
  const [fisheyeWarpUrl, setFisheyeWarpUrl] = useState<string>('');
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Direct DOM refs for scroll-driven visual layers (avoids 60fps React re-renders)
  const stageBackdropRef = useRef<HTMLDivElement | null>(null);
  const redLayerRef = useRef<HTMLDivElement | null>(null);
  const designGridRef = useRef<HTMLDivElement | null>(null);
  const progressNeedleRef = useRef<HTMLDivElement | null>(null);
  const craftContentRef = useRef<HTMLDivElement | null>(null);
  const wakeLensRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    // Live SVG feDisplacementMap over transformed/blurred DOM grids causes severe
    // frame drops in Safari/WebKit. Skip generating maps on WebKit and use clean
    // GPU-composited optical magnification & glass highlights instead.
    if (IS_WEBKIT) return;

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

      // Full-frame barrel fisheye displacement map centered behind the mobile 3D camera (50%, 62%)
      const fSize = 256;
      const fCanvas = document.createElement('canvas');
      fCanvas.width = fSize;
      fCanvas.height = fSize;
      const fCtx = fCanvas.getContext('2d');
      if (fCtx) {
        const fImg = fCtx.createImageData(fSize, fSize);
        const fData = fImg.data;
        const cx = fSize * 0.5;
        const cy = fSize * 0.62;
        const maxR = fSize * 0.56;
        for (let y = 0; y < fSize; y++) {
          for (let x = 0; x < fSize; x++) {
            const dx = (x - cx) / maxR;
            const dy = (y - cy) / maxR;
            const dist = Math.sqrt(dx * dx + dy * dy);
            let r = 128;
            let g = 128;
            if (dist < 1 && dist > 0.001) {
              // Smooth optical barrel curve: center magnifies & grid lines bow outward around the lens
              const barrel = Math.sin(dist * Math.PI) * 0.92;
              r = Math.round(128 - (dx / dist) * barrel * 127);
              g = Math.round(128 - (dy / dist) * barrel * 127);
            }
            const idx = (y * fSize + x) * 4;
            fData[idx] = Math.max(0, Math.min(255, r));
            fData[idx + 1] = Math.max(0, Math.min(255, g));
            fData[idx + 2] = 128;
            fData[idx + 3] = 255;
          }
        }
        fCtx.putImageData(fImg, 0, 0);
        setFisheyeWarpUrl(fCanvas.toDataURL('image/png'));
      }
    } catch {
      // Fallback to unwarped dome if canvas unavailable
    }
  }, []);

  const updateLensPosition = (smoothStep = false): boolean => {
    const dome = lensDomeRef.current;
    const inner = lensInnerGridRef.current;
    const container = lensContainerRef.current;
    const heroEl = heroSecRef.current;
    const ptr = lastLensPointerRef.current;
    const sm = lensSmoothedRef.current;

    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1440;
    const desktop = vw >= 1024;
    const LENS_HALF = 140;
    const heroRect = heroEl?.getBoundingClientRect();
    const heroBottom = heroRect ? heroRect.bottom : vh;

    let needsMoreFrames = false;

    if (container) {
      const bottomInset = Math.max(0, vh - heroBottom);
      const nextClip = `inset(0px 0px ${bottomInset}px 0px)`;
      if (container.style.clipPath !== nextClip) {
        container.style.clipPath = nextClip;
      }
    }

    // Smooth, slow scroll-driven parallax inside the mobile fisheye lens window
    const mobGrid = mobileMosaicGridRef.current;
    if (!desktop && mobGrid && heroBottom > 0) {
      const targetDriftY = Math.max(-160, Math.min(0, -window.scrollY * 0.24));
      const prevDrift = mobileMosaicDriftRef.current;
      mobileMosaicDriftRef.current = smoothStep
        ? lerp(prevDrift, targetDriftY, 0.08)
        : targetDriftY;
      if (Math.abs(mobileMosaicDriftRef.current - targetDriftY) > 0.25) {
        needsMoreFrames = true;
      } else {
        mobileMosaicDriftRef.current = targetDriftY;
      }
      mobGrid.style.transform = `translate3d(0, ${mobileMosaicDriftRef.current.toFixed(1)}px, 0) scale(1.22)`;

      const mobMask = mobileFisheyeMaskRef.current;
      const stageEl = mobileHeroStageRef.current;
      if (mobMask && stageEl) {
        const sr = stageEl.getBoundingClientRect();
        const cy = Math.round(sr.top + sr.height * 0.5);
        mobMask.style.setProperty('--mob-stage-y', `${cy}px`);
      }
    }

    // Smooth, slow scroll-driven parallax on desktop background grid (synced with liquid-glass lens)
    const deskGrid = desktopMosaicGridRef.current;
    if (desktop && deskGrid && heroBottom > 0) {
      const targetDriftY = Math.max(-180, Math.min(0, -window.scrollY * 0.22));
      const prevDrift = desktopMosaicDriftRef.current;
      desktopMosaicDriftRef.current = smoothStep
        ? lerp(prevDrift, targetDriftY, 0.08)
        : targetDriftY;
      if (Math.abs(desktopMosaicDriftRef.current - targetDriftY) > 0.25) {
        needsMoreFrames = true;
      } else {
        desktopMosaicDriftRef.current = targetDriftY;
      }
      deskGrid.style.transform = `translate3d(0, ${desktopMosaicDriftRef.current.toFixed(1)}px, 0) scale(1.08)`;
    }

    if (!dome) return needsMoreFrames && heroBottom > 0;

    // Skip GPU work entirely when hero is scrolled out of view
    if (heroBottom <= 0) {
      if (dome.style.opacity !== '0') dome.style.opacity = '0';
      return false;
    }

    const targetOpacity = !desktop || !ptr.active ? 0 : ptr.overCopy ? 0.08 : 1;
    if (!sm.initialized && ptr.active) {
      sm.x = ptr.x;
      sm.y = ptr.y;
      sm.initialized = true;
    }

    if (smoothStep && sm.initialized) {
      sm.x = lerp(sm.x, ptr.x, 0.24);
      sm.y = lerp(sm.y, ptr.y, 0.24);
      sm.opacity = lerp(sm.opacity, targetOpacity, ptr.active ? 0.2 : 0.14);
      if (
        Math.abs(sm.x - ptr.x) > 0.35 ||
        Math.abs(sm.y - ptr.y) > 0.35 ||
        Math.abs(sm.opacity - targetOpacity) > 0.008
      ) {
        needsMoreFrames = true;
      } else {
        sm.x = ptr.x;
        sm.y = ptr.y;
        sm.opacity = targetOpacity;
      }
    } else {
      sm.opacity = targetOpacity;
    }

    if (!desktop || (!ptr.active && sm.opacity <= 0.01)) {
      if (dome.style.opacity !== '0') dome.style.opacity = '0';
      return needsMoreFrames;
    }

    const x = sm.x;
    const y = sm.y;
    dome.style.transform = `translate3d(${(x - LENS_HALF).toFixed(1)}px, ${(y - LENS_HALF).toFixed(1)}px, 0)`;
    dome.style.opacity = String(sm.opacity.toFixed(3));

    if (inner) {
      const zoom = 1.28;
      const offsetX = x - x * zoom - (x - LENS_HALF);
      const offsetY = y - y * zoom - (y - LENS_HALF) + desktopMosaicDriftRef.current * zoom;
      inner.style.width = `${vw}px`;
      inner.style.height = `${vh}px`;
      inner.style.transformOrigin = '0 0';
      inner.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) scale(${zoom})`;
    }

    return needsMoreFrames;
  };

  useEffect(() => {
    let lensRaf = 0;
    let running = false;

    const loop = () => {
      if (IS_WEBKIT && document.hidden) {
        running = false;
        lensRaf = 0;
        return;
      }
      const keepGoing = updateLensPosition(true);
      if (!IS_WEBKIT || keepGoing) {
        lensRaf = requestAnimationFrame(loop);
      } else {
        running = false;
        lensRaf = 0;
      }
    };

    const wake = () => {
      if (running || (IS_WEBKIT && document.hidden)) return;
      running = true;
      lensRaf = requestAnimationFrame(loop);
    };

    wakeLensRef.current = wake;
    wake();

    const onScroll = () => {
      if (IS_WEBKIT) wake();
    };
    const onResize = () => {
      updateLensPosition(false);
      if (IS_WEBKIT) wake();
    };
    const onVisibility = () => {
      if (IS_WEBKIT && !document.hidden) wake();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      wakeLensRef.current = null;
      cancelAnimationFrame(lensRaf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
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
    wakeLensRef.current?.();
  };

  const handleHeroMouseLeave = () => {
    lastLensPointerRef.current.active = false;
    wakeLensRef.current?.();
  };

  const storyRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  // 5-Act DOM refs
  const heroSecRef = useRef<HTMLElement | null>(null);
  const mobileHeroStageRef = useRef<HTMLDivElement | null>(null);
  const mobileCraftStageRef = useRef<HTMLDivElement | null>(null);
  const projectsWrapRef = useRef<HTMLDivElement | null>(null);
  const craftSecRef = useRef<HTMLElement | null>(null);
  const bioSecRef = useRef<HTMLElement | null>(null);
  const contactSecRef = useRef<HTMLElement | null>(null);

  const [activeLayer, setActiveLayer] = useState<CameraLayerId | null>(null);
  const activeLayerRef = useRef<CameraLayerId | null>(null);
  activeLayerRef.current = activeLayer;

  const [copied, setCopied] = useState(false);
  const [bioInView, setBioInView] = useState(false);
  const [mobileCraftIdx, setMobileCraftIdx] = useState(0);
  const [selectedIntentId, setSelectedIntentId] = useState<(typeof INQUIRY_INTENTS)[number]['id']>('design');

  const selectedIntent =
    INQUIRY_INTENTS.find((item) => item.id === selectedIntentId) ?? INQUIRY_INTENTS[0];

  const mailtoHref = `mailto:${site.email}?subject=${encodeURIComponent(
    selectedIntent.subject
  )}&body=${encodeURIComponent(selectedIntent.message)}`;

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
      { threshold: 0.16 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const storyEl = storyRef.current;
    const host = canvasHostRef.current;
    if (!storyEl || !host) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const engine = getOrCreatePersistentEngine(width, height);
    const {
      scene,
      camera,
      renderer,
      driftGroup,
      pivotRoot,
      parts,
      originPos,
      partBoost,
      edgeMat,
      wireframeMat,
      wireGeometries,
      trackedMaterials,
    } = engine;

    host.appendChild(renderer.domElement);

    let disposed = false;
    const solidBodyEdgeColor = new THREE.Color(0x242320);
    const darkWireEdgeColor = new THREE.Color(0xe6e3dc);
    const lightThemeEdgeColor = new THREE.Color(0x141412);
    const whiteEdgeColor = new THREE.Color(0xffffff);

    const mountTimeMs = performance.now();
    let introReadyAtMs: number | null = !IS_WEBKIT && engine.isModelReady ? mountTimeMs : null;
    let loaderRevealed = !IS_WEBKIT || prefersReduced || hasCompletedCameraIntro || isLoaderRevealed();
    let modelReady = engine.isModelReady;
    const INTRO_WIRE_DRAW_MS = 600;
    const INTRO_WIRE_HOLD_MS = 320;
    const INTRO_SOLID_FADE_MS = 1050;

    const tryStartIntro = () => {
      if (disposed || introReadyAtMs !== null) return;
      if (modelReady && loaderRevealed) {
        introReadyAtMs = IS_WEBKIT
          ? performance.now()
          : hasCompletedCameraIntro
            ? performance.now()
            : Math.max(performance.now(), mountTimeMs + 320);
      }
    };

    const unsubscribeLoader = IS_WEBKIT
      ? onLoaderRevealed(() => {
          loaderRevealed = true;
          tryStartIntro();
        })
      : () => undefined;

    const onModelReady = () => {
      if (disposed) return;
      modelReady = true;
      tryStartIntro();
    };

    let idleHandle = 0;
    let delayTimer = 0;
    let rafLoad = 0;
    if (!engine.isModelReady) {
      engine.onReadyCallbacks.add(onModelReady);
      if (IS_WEBKIT || engine.modelLoadStarted || hasCompletedCameraIntro) {
        engine.startModelLoad();
      } else {
        rafLoad = requestAnimationFrame(() => {
          if (disposed) return;
          const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
          };
          if (typeof win.requestIdleCallback === 'function') {
            idleHandle = win.requestIdleCallback(() => engine.startModelLoad(), { timeout: 220 });
          } else {
            delayTimer = window.setTimeout(() => engine.startModelLoad(), 60);
          }
        });
      }
    } else {
      tryStartIntro();
    }

    let lastResizeW = window.innerWidth;
    const handleResize = (force = false) => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      if (!force && w < 768 && w === lastResizeW) return;
      lastResizeW = w;
      camera.aspect = w / h;
      const zoomScale = w < 640 ? 1.52 : w < 1024 ? 1.22 : 1.0;
      camera.zoom = 1 / zoomScale;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    handleResize(true);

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

    const cur: CameraPose = {
      px: 1.85,
      py: 0.04,
      pz: 0,
      rx: 0.88,
      ry: -0.22,
      rz: 0.06,
      scale: 1.5,
      camX: 0,
      camY: 0.1,
      camZ: 8.5,
      redBlend: 0,
      wireAmount: 0,
      solidAlpha: 1,
      explode: 0,
      canvasOpacity: 1,
    };

    const computeTargetPose = (): {
      pose: CameraPose;
      pagePct: number;
      heroMosaicFade: number;
    } => {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const isMobile = vw < 768;
      const totalScrollable = Math.max(1, storyEl.offsetHeight - vh);
      const pagePct = clamp01(-storyEl.getBoundingClientRect().top / totalScrollable);

      const wHero = sectionInfluence(heroSecRef.current, vh);
      const wProjects = sectionInfluence(projectsWrapRef.current, vh);
      const wCraft = sectionInfluence(craftSecRef.current, vh);
      const wBio = sectionInfluence(bioSecRef.current, vh);
      const wContact = sectionInfluence(contactSecRef.current, vh);

      // Act 03 (#craft): Crimson background blend
      const targetRedBlend = (() => {
        const el = craftSecRef.current;
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        const redEnter = smoothstep(1 - (r.top - vh * 0.15) / (vh * 0.55));
        const redExit = smoothstep((r.bottom - vh * 0.08) / (vh * 0.42));
        return clamp01(Math.min(redEnter, redExit));
      })();

      // Footer dock influence: smoothly shrink & emerge from under #contact into #footer-camera-anchor
      const footerDock = (() => {
        const anchor = document.getElementById('footer-camera-anchor');
        if (!anchor) return { w: 0, px: 0, py: -1.5, scale: 0.26, footerTop: vh };
        const footerEl = anchor.closest('footer');
        const footerTop = footerEl ? footerEl.getBoundingClientRect().top : anchor.getBoundingClientRect().top;
        const r = anchor.getBoundingClientRect();
        if (footerTop >= vh || r.bottom <= 0) {
          return { w: 0, px: 0, py: -1.5, scale: 0.26, footerTop: vh };
        }
        const enter = smoothstep(clamp01((vh - footerTop) / (vh * (isMobile ? 0.38 : 0.52))));
        const camZ = 9.6;
        const camX = 0;
        const camY = 0;
        const centerX = r.left + r.width * 0.5;
        const centerY = r.top + r.height * 0.5;
        const ndcX = (centerX / vw) * 2 - 1;
        const ndcY = 1 - (centerY / vh) * 2;
        const halfVisibleH =
          (Math.tan((32 * Math.PI) / 360) * camZ) / Math.max(0.25, camera.zoom);
        const halfVisibleW = halfVisibleH * (vw / vh);
        const px = camX + ndcX * halfVisibleW;
        const lookScale = 1 - 0.25 * (camZ / Math.max(1, camZ - 0.1));
        const py =
          (ndcY * halfVisibleH + camY * (0.1 / Math.max(1, camZ - 0.1))) / lookScale;
        const targetScale = isMobile
          ? Math.min(0.18, Math.max(0.14, (r.height / 96) * 0.16))
          : Math.min(0.3, Math.max(0.22, (r.height / 112) * 0.25));
        return { w: enter, px, py, scale: targetScale, footerTop };
      })();

      const localProgressOf = (el: HTMLElement | null) => {
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return clamp01((vh - r.top) / (r.height + vh));
      };
      const pHero = smoothstep(localProgressOf(heroSecRef.current));
      const pProjects = smoothstep(localProgressOf(projectsWrapRef.current));
      const pCraftRaw = localProgressOf(craftSecRef.current);
      const pCraft = smoothstep(pCraftRaw);
      const pBio = smoothstep(localProgressOf(bioSecRef.current));

      // Inside Act 03 (#craft): visible Solid -> Wireframe -> Solid morph on the crimson background
      const craftWireIn = smoothstep(clamp01((pCraftRaw - 0.3) / 0.18));
      const craftWireOut = smoothstep(clamp01((0.72 - pCraftRaw) / 0.16));
      const craftWire = Math.min(craftWireIn, craftWireOut);
      const craftSolidAlpha = lerp(1, 0.12, smoothstep(craftWire));

      // Subtle yaw nudge when hovering a specific kit card in Act 03
      const activeKey = activeLayerRef.current;
      const layerYawBoost =
        activeKey === 'cam-front-lens'
          ? -0.22
          : activeKey === 'cam-aperture'
            ? -0.08
            : activeKey === 'cam-topdeck'
              ? 0.16
              : activeKey === 'cam-backplate'
                ? 0.3
                : 0;

      const projectMobileStage = (
        el: HTMLElement | null,
        camY: number,
        camZ: number,
        fallbackPy: number,
        fallbackScale: number,
        isExploded = false
      ) => {
        if (!el) return { py: fallbackPy, scale: fallbackScale };
        const r = el.getBoundingClientRect();
        if (r.height < 40) return { py: fallbackPy, scale: fallbackScale };
        const centerY = r.top + r.height * (isExploded ? 0.48 : 0.5);
        const ndcY = 1 - (centerY / vh) * 2;
        const halfVisibleH =
          (Math.tan((32 * Math.PI) / 360) * camZ) / Math.max(0.25, camera.zoom);
        // Compensate for tick()'s camera.lookAt(0, cur.py * 0.25, 0.1) pitch
        const lookScale = 1 - 0.25 * (camZ / Math.max(1, camZ - 0.1));
        const py =
          (ndcY * halfVisibleH + camY * (0.1 / Math.max(1, camZ - 0.1))) / lookScale;
        const availPx = Math.max(110, r.height - (isExploded ? 56 : 34));
        const baseScale = isExploded
          ? Math.min(0.54, Math.max(0.38, (availPx / 250) * 0.48))
          : Math.min(0.86, Math.max(0.56, (availPx / 220) * 0.78));
        return { py, scale: baseScale };
      };

      const mobHeroMetrics = isMobile
        ? projectMobileStage(mobileHeroStageRef.current, 0.08, 8.8, -1.04, 0.76, false)
        : null;
      const mobCraftMetrics = isMobile
        ? projectMobileStage(mobileCraftStageRef.current, 0.25, 10.2, 2.25, 0.62, false)
        : null;

      const poses: Array<{ w: number; p: Omit<CameraPose, 'redBlend' | 'canvasOpacity'> }> = [
        {
          // ACT 01: HERO (High 3/4 establishing shot tilting down into poised profile)
          w: wHero,
          p: isMobile
            ? {
                px: 0,
                py: mobHeroMetrics?.py ?? -1.04,
                pz: 0,
                rx: lerp(0.92, 0.16, pHero),
                ry: lerp(-0.22, -0.68, pHero),
                rz: lerp(0.08, -0.05, pHero),
                scale: mobHeroMetrics?.scale ?? 0.76,
                camX: 0,
                camY: lerp(0.08, 0.18, pHero),
                camZ: lerp(8.4, 9.1, pHero),
                wireAmount: 0,
                solidAlpha: 1,
                explode: 0,
              }
            : {
                px: lerp(1.75, 1.35, pHero),
                py: 0.04,
                pz: 0,
                rx: lerp(0.94, 0.14, pHero),
                ry: lerp(-0.24, -0.72, pHero),
                rz: lerp(0.08, -0.06, pHero),
                scale: 1.5,
                camX: lerp(0, 0.18, pHero),
                camY: lerp(0.08, 0.22, pHero),
                camZ: lerp(8.05, 8.85, pHero),
                wireAmount: 0,
                solidAlpha: 1,
                explode: 0,
              },
        },
        {
          // ACT 02: SELECTED WORK (Dismantled Dutch-tilt orbital fly-around safely framed inside viewport)
          w: wProjects,
          p: isMobile
            ? {
                px: Math.sin(Math.PI * pProjects) * 0.25,
                py: lerp(0.1, 0.35, pProjects),
                pz: -0.45,
                rx: lerp(-0.24, 0.68, pProjects),
                ry: lerp(-0.68, 1.85, pProjects),
                rz: lerp(-0.28, 0.32, pProjects),
                scale: 0.66,
                camX: lerp(-0.25, 0.25, pProjects),
                camY: 0.08,
                camZ: 10.2 + Math.sin(Math.PI * pProjects) * 0.8,
                wireAmount: 0,
                solidAlpha: 1,
                explode: 1.15,
              }
            : {
                px: lerp(1.25, -1.75, pProjects),
                py: lerp(-0.08, 0.12, pProjects),
                pz: -0.35,
                rx: lerp(-0.28, 0.72, pProjects),
                ry: lerp(-0.72, 1.95, pProjects),
                rz: lerp(-0.32, 0.36, pProjects),
                scale: 0.92,
                camX: lerp(-0.35, 0.35, pProjects),
                camY: lerp(-0.05, 0.18, pProjects),
                camZ: 10.0 + Math.sin(Math.PI * pProjects) * 0.95,
                wireAmount: 0,
                solidAlpha: 1,
                explode: 1.15,
              },
        },
        {
          // ACT 03: CRAFT & OPTICAL ANATOMY (Assembled ONE-piece camera, visible Solid -> Wireframe -> Solid on red canvas)
          w: wCraft,
          p: isMobile
            ? {
                px: 0,
                py: mobCraftMetrics?.py ?? lerp(2.25, 2.55, pCraft),
                pz: 0,
                rx: lerp(-0.22, 0.2, pCraft),
                ry: lerp(-0.62, 0.48, pCraft) + layerYawBoost,
                rz: lerp(-0.08, 0.06, pCraft),
                scale: mobCraftMetrics?.scale ?? 0.62,
                camX: lerp(-0.25, 0.25, pCraft),
                camY: lerp(0.12, 0.38, pCraft),
                camZ: lerp(10.5, 9.75, pCraft),
                wireAmount: craftWire,
                solidAlpha: craftSolidAlpha,
                explode: 0,
              }
            : {
                px: lerp(1.55, 2.1, pCraft),
                py: 0.08,
                pz: 0,
                rx: lerp(-0.24, 0.22, pCraft),
                ry: lerp(-0.58, 0.52, pCraft) + layerYawBoost,
                rz: lerp(-0.1, 0.06, pCraft),
                scale: 1.06,
                camX: lerp(-0.55, 0.35, pCraft),
                camY: lerp(0.08, 0.52, pCraft),
                camZ: lerp(10.4, 9.45, pCraft),
                wireAmount: craftWire,
                solidAlpha: craftSolidAlpha,
                explode: 0,
              },
        },
        {
          // ACT 04: THE MAKER & PHILOSOPHY (Dismantled steep side-profile & macro counter-spin cleanly inside viewport)
          w: wBio,
          p: isMobile
            ? {
                px: -Math.sin(Math.PI * pBio) * 0.2,
                py: lerp(0.05, 0.2, pBio),
                pz: -0.35,
                rx: lerp(0.55, -0.38, pBio),
                ry: lerp(0.55, 2.75, pBio),
                rz: lerp(0.36, -0.28, pBio),
                scale: 0.66,
                camX: lerp(0.15, -0.15, pBio),
                camY: 0.08,
                camZ: lerp(10.2, 9.6, pBio),
                wireAmount: 0,
                solidAlpha: 1,
                explode: 1.15,
              }
            : {
                px: lerp(0.85, -0.35, pBio),
                py: lerp(0.06, -0.12, pBio),
                pz: 0.1,
                rx: lerp(0.52, -0.42, pBio),
                ry: lerp(0.52, 2.85, pBio),
                rz: lerp(0.38, -0.32, pBio),
                scale: 0.92,
                camX: lerp(0.25, -0.25, pBio),
                camY: lerp(0.18, -0.05, pBio),
                camZ: lerp(10.2, 9.4, pBio),
                wireAmount: 0,
                solidAlpha: 1,
                explode: 1.15,
              },
        },
        {
          // ACT 05: CONTACT (Dismantled overhead bird's-eye drift transitioning toward footer)
          w: wContact * 0.85 * (1 - footerDock.w),
          p: {
            px: -0.25,
            py: 0.08,
            pz: -0.4,
            rx: 0.95,
            ry: 3.35,
            rz: -0.24,
            scale: 0.82,
            camX: -0.25,
            camY: 0.28,
            camZ: 10.8,
            wireAmount: 0,
            solidAlpha: 0.85,
            explode: 1.1,
          },
        },
        {
          // ACT 06: FOOTER DOCK (Small assembled camera matching footer scale, grows back up on scroll)
          w: footerDock.w * (isMobile ? 2.4 : 1.65),
          p: {
            px: footerDock.px,
            py: footerDock.py,
            pz: 0,
            rx: 0.28,
            ry: -0.42,
            rz: 0.04,
            scale: footerDock.scale,
            camX: 0,
            camY: 0,
            camZ: 9.6,
            wireAmount: 0,
            solidAlpha: 1,
            explode: 0,
          },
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

      const heroMosaicFade = smoothstep(clamp01(wHero * 1.15));
      // On mobile, keep the dismantled camera subtly visible behind overlays during Act 02 and Act 04, and full opacity in Hero/Craft/Footer
      const mobileStageVisibility = isMobile
        ? lerp(0.55, 1, smoothstep(clamp01(Math.max(wHero, wCraft, footerDock.w) * 1.45)))
        : 1;
      const nextZ = footerDock.w > 0.01 && footerDock.footerTop < vh ? '30' : '0';
      const nextClip =
        nextZ === '30' ? `inset(${Math.max(0, Math.round(footerDock.footerTop))}px 0 0 0)` : 'none';
      if (host.style.zIndex !== nextZ) host.style.zIndex = nextZ;
      if (host.style.clipPath !== nextClip) host.style.clipPath = nextClip;
      return {
        pagePct,
        heroMosaicFade,
        pose: {
          ...out,
          redBlend: targetRedBlend,
          canvasOpacity: mobileStageVisibility,
        },
      };
    };

    let hasSnappedInitialPose = false;
    let lastTimeMs = performance.now();
    let rafId = 0;
    let lastDrawProgress = -1;
    let lastWireCount = -1;
    let lastSolidState: 'solid' | 'hidden' | number = -1;
    let lastTrackedCount = -1;
    let lastPct = -1;
    let lastRed = -1;
    let lastHeroFade = -1;
    let lastCanvasOp = -1;
    let lastCraftOpacity = -1;
    let lastCraftY = -999;
    let lastPoseScrollY = -1;
    let lastPoseLayer: CameraLayerId | null = null;
    let cachedPose: ReturnType<typeof computeTargetPose> | null = null;

    const tick = (timeMs: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (timeMs - lastTimeMs) * 0.001));
      lastTimeMs = timeMs;
      const curScrollY = window.scrollY;
      const curLayer = activeLayerRef.current;
      let poseResult: ReturnType<typeof computeTargetPose>;
      if (
        IS_WEBKIT &&
        cachedPose &&
        hasSnappedInitialPose &&
        curScrollY === lastPoseScrollY &&
        curLayer === lastPoseLayer
      ) {
        poseResult = cachedPose;
      } else {
        poseResult = computeTargetPose();
        cachedPose = poseResult;
        lastPoseScrollY = curScrollY;
        lastPoseLayer = curLayer;
      }
      const { pose: tgt, pagePct, heroMosaicFade } = poseResult;
      const kPos = prefersReduced || !hasSnappedInitialPose ? 1 : 1 - Math.exp(-3.8 * dt);
      const kRot = prefersReduced || !hasSnappedInitialPose ? 1 : 1 - Math.exp(-3.2 * dt);
      const kMorph = prefersReduced || !hasSnappedInitialPose ? 1 : 1 - Math.exp(-3.0 * dt);
      hasSnappedInitialPose = true;

      cur.px = lerp(cur.px, tgt.px, kPos);
      cur.py = lerp(cur.py, tgt.py, kPos);
      cur.pz = lerp(cur.pz, tgt.pz, kPos);
      cur.rx = lerp(cur.rx, tgt.rx, kRot);
      cur.ry = lerp(cur.ry, tgt.ry, kRot);
      cur.rz = lerp(cur.rz, tgt.rz, kRot);
      cur.scale = lerp(cur.scale, tgt.scale, kPos);
      cur.camX = lerp(cur.camX, tgt.camX, kPos);
      cur.camY = lerp(cur.camY, tgt.camY, kPos);
      cur.camZ = lerp(cur.camZ, tgt.camZ, kPos);
      cur.redBlend = lerp(cur.redBlend, tgt.redBlend, kMorph);
      cur.wireAmount = lerp(cur.wireAmount, tgt.wireAmount, kMorph);
      cur.solidAlpha = lerp(cur.solidAlpha, tgt.solidAlpha, kMorph);
      cur.explode = lerp(cur.explode, tgt.explode, kMorph);
      cur.canvasOpacity = lerp(cur.canvasOpacity, tgt.canvasOpacity, kPos);

      const kMouse = 1 - Math.exp(-4.2 * dt);
      curMouseX = lerp(curMouseX, mouseX, kMouse);
      curMouseY = lerp(curMouseY, mouseY, kMouse);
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

      // Apply DOM-locked 11-part explosion + interactive activeLayer highlight boost
      const highlightedParts = activeLayerRef.current
        ? (LAYER_TO_PARTS[activeLayerRef.current] ?? [])
        : [];
      Object.entries(EXPLODE_DELTAS).forEach(([key, delta]) => {
        const obj = parts[key];
        const orig = originPos[key];
        if (!obj || !orig) return;
        const targetBoost = highlightedParts.includes(key) ? 0.35 : 0;
        partBoost[key] = lerp(partBoost[key] ?? 0, targetBoost, prefersReduced ? 1 : 0.14);
        const factor = cur.explode + partBoost[key];
        obj.position.set(
          orig.x + (delta.x ?? 0) * factor,
          orig.y + (delta.y ?? 0) * factor,
          orig.z + (delta.z ?? 0) * factor
        );
      });

      const isDarkMode = themeRef.current === 'dark';

      // Exact 15dd909 wireframe-first intro -> smoothstep crossfade into full textured camera
      const skipIntro = prefersReduced || hasCompletedCameraIntro;
      const nowMs = performance.now();
      const introElapsed = introReadyAtMs === null ? 0 : Math.max(0, nowMs - introReadyAtMs);
      const totalIntroMs = INTRO_WIRE_DRAW_MS + INTRO_WIRE_HOLD_MS + INTRO_SOLID_FADE_MS;
      if (introReadyAtMs !== null && introElapsed >= totalIntroMs) {
        hasCompletedCameraIntro = true;
      }
      const introWireDraw =
        introReadyAtMs === null
          ? 0
          : skipIntro
            ? 1
            : smoothstep(clamp01(introElapsed / INTRO_WIRE_DRAW_MS));
      const introSolidBlend =
        introReadyAtMs === null
          ? 0
          : skipIntro || introElapsed >= totalIntroMs
            ? 1
            : smoothstep(
                clamp01((introElapsed - INTRO_WIRE_DRAW_MS - INTRO_WIRE_HOLD_MS) / INTRO_SOLID_FADE_MS)
              );
      const effectiveWire = Math.max(cur.wireAmount, (1 - introSolidBlend) * introWireDraw);
      const effectiveSolid = cur.solidAlpha * introSolidBlend;

      const wireEase = smoothstep(effectiveWire);
      const drawProgress =
        introReadyAtMs === null
          ? 0
          : introSolidBlend < 1
            ? Math.max(introWireDraw, smoothstep(clamp01(cur.wireAmount * 1.15)))
            : smoothstep(clamp01(cur.wireAmount * 1.15));
      const onDarkCanvas = clamp01(cur.redBlend * 1.6);
      const wireTargetEdge = isDarkMode ? darkWireEdgeColor : lightThemeEdgeColor;
      edgeMat.color.copy(solidBodyEdgeColor).lerp(wireTargetEdge, clamp01(wireEase + onDarkCanvas));
      const solidEdgeBaseOpacity = isDarkMode ? 0.18 : 0.32;
      edgeMat.opacity = lerp(solidEdgeBaseOpacity, 0.92, wireEase);

      wireframeMat.color.copy(wireTargetEdge).lerp(whiteEdgeColor, onDarkCanvas);
      wireframeMat.visible = drawProgress > 0.01;
      wireframeMat.opacity = wireEase * (onDarkCanvas > 0.3 ? 0.24 : 0.34);
      if (Math.abs(drawProgress - lastDrawProgress) > 0.001 || wireGeometries.length !== lastWireCount) {
        lastDrawProgress = drawProgress;
        lastWireCount = wireGeometries.length;
        for (let i = 0; i < wireGeometries.length; i++) {
          const wg = wireGeometries[i];
          wg.geo.setDrawRange(0, Math.floor((wg.maxCount / 2) * drawProgress) * 2);
        }
      }

      const solidVis = clamp01(effectiveSolid);
      const nextSolidState: 'solid' | 'hidden' | number =
        solidVis >= 0.99 ? 'solid' : solidVis <= 0.02 ? 'hidden' : solidVis;
      if (nextSolidState !== lastSolidState || trackedMaterials.length !== lastTrackedCount) {
        lastSolidState = nextSolidState;
        lastTrackedCount = trackedMaterials.length;
        for (let i = 0; i < trackedMaterials.length; i++) {
          const entry = trackedMaterials[i];
          if (nextSolidState === 'solid') {
            entry.mat.visible = entry.origVisible;
            entry.mat.opacity = entry.origOpacity;
            entry.mat.transparent = entry.origTransparent;
            entry.mat.depthWrite = entry.origDepthWrite;
          } else if (nextSolidState === 'hidden') {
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
      }

      camera.position.set(cur.camX, cur.camY, cur.camZ);
      camera.lookAt(0, cur.py * 0.25, 0.1);
      renderer.render(scene, camera);

      // Direct DOM updates — zero React re-renders during scroll/animation
      if (Math.abs(pagePct - lastPct) >= 0.002) {
        lastPct = pagePct;
        if (progressNeedleRef.current) {
          progressNeedleRef.current.style.width = `${(pagePct * 100).toFixed(2)}%`;
        }
      }
      if (Math.abs(cur.redBlend - lastRed) >= 0.004) {
        lastRed = cur.redBlend;
        if (redLayerRef.current) {
          redLayerRef.current.style.opacity = cur.redBlend.toFixed(3);
        }
        if (designGridRef.current) {
          if (cur.redBlend <= 0.01) {
            designGridRef.current.style.display = 'none';
          } else {
            designGridRef.current.style.display = 'block';
            designGridRef.current.style.opacity = (cur.redBlend * 0.45).toFixed(3);
          }
        }
        if (progressNeedleRef.current) {
          progressNeedleRef.current.style.backgroundColor =
            cur.redBlend > 0.45 ? '#FFFFFF' : 'var(--accent-primary)';
        }
        const craftOp = Math.max(0.15, Math.min(1, (cur.redBlend - 0.05) / 0.4));
        const craftY = Math.round((1 - Math.min(1, (cur.redBlend - 0.04) / 0.45)) * 20);
        if (
          craftContentRef.current &&
          (Math.abs(craftOp - lastCraftOpacity) >= 0.01 || craftY !== lastCraftY)
        ) {
          lastCraftOpacity = craftOp;
          lastCraftY = craftY;
          craftContentRef.current.style.opacity = craftOp.toFixed(3);
          craftContentRef.current.style.transform = `translate3d(0, ${craftY}px, 0)`;
        }
      }
      if (Math.abs(heroMosaicFade - lastHeroFade) >= 0.008) {
        lastHeroFade = heroMosaicFade;
        if (lensContainerRef.current) {
          lensContainerRef.current.style.opacity = heroMosaicFade.toFixed(3);
        }
      }
      if (Math.abs(cur.canvasOpacity - lastCanvasOp) >= 0.008) {
        lastCanvasOp = cur.canvasOpacity;
        if (stageBackdropRef.current) {
          stageBackdropRef.current.style.opacity = cur.canvasOpacity.toFixed(3);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!disposed && !rafId) {
        lastTimeMs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onResize = () => {
      lastPoseScrollY = -1;
      handleResize(false);
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      unsubscribeLoader();
      engine.onReadyCallbacks.delete(onModelReady);
      if (rafLoad) cancelAnimationFrame(rafLoad);
      if (idleHandle) {
        const win = window as Window & { cancelIdleCallback?: (id: number) => void };
        win.cancelIdleCallback?.(idleHandle);
      }
      if (delayTimer) window.clearTimeout(delayTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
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

  // Smart non-zero metrics for Act 04
  const aboutMetrics = useMemo(() => {
    const totalFrames = southframePhotos.length + mininduPhotos.length;
    const totalDesign = designMoodboards.length;
    const totalClients = (site.clients ?? []).length;

    const list: Array<{ value: string | number; label: string }> = [
      { value: totalFrames, label: 'Archive Frames' },
      { value: totalDesign, label: 'Design Works' },
    ];
    if (totalClients > 0) {
      list.push({ value: totalClients, label: totalClients === 1 ? 'Client' : 'Clients' });
    } else {
      list.push({ value: '03', label: 'Creative Divisions' });
    }
    return list;
  }, [southframePhotos.length, mininduPhotos.length, designMoodboards.length, site.clients]);

  const clients = site.clients ?? [];
  const gearList = site.gear ?? [];
  const portraitSrc = site.authorImage || (!isLoading ? MININDU_PHOTOS[3]?.src || '' : '');

  return (
    <div id="camera-blueprint" ref={storyRef} className="relative w-full">
      {/* FIXED CONTINUOUS 3D CAMERA STAGE */}
      <div
        ref={stageBackdropRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--bg-primary)] transition-colors duration-300"
        style={{ opacity: 1 }}
      >
        <div className="pointer-events-none absolute inset-0 burgundy-radial" />

        {(lensWarpUrl || fisheyeWarpUrl) && (
          <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0">
            <defs>
              {lensWarpUrl && (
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
              )}
              {fisheyeWarpUrl && (
                <filter
                  id="mobile-fisheye-warp"
                  x="-10%"
                  y="-10%"
                  width="120%"
                  height="120%"
                  filterUnits="objectBoundingBox"
                  colorInterpolationFilters="sRGB"
                >
                  <feImage
                    href={fisheyeWarpUrl}
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    preserveAspectRatio="none"
                    result="fisheyeMap"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="fisheyeMap"
                    scale="84"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              )}
            </defs>
          </svg>
        )}

        {/* HERO Blurred Background Mosaic + Curved Liquid-Glass Lens */}
        {heroMosaicItems.length > 0 && (
          <div
            ref={lensContainerRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
            style={{ opacity: 1 }}
          >
            {/* Mobile: Render only on < 1024px to avoid loading duplicate eager images */}
            {!isDesktop && (
              <div
                ref={mobileFisheyeMaskRef}
                className="relative h-full w-full"
                style={{
                  maskImage:
                    'radial-gradient(ellipse 88% 38% at 50% var(--mob-stage-y, 62%), rgba(0,0,0,1) 0%, rgba(0,0,0,0.72) 45%, rgba(0,0,0,0.18) 74%, transparent 96%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 88% 38% at 50% var(--mob-stage-y, 62%), rgba(0,0,0,1) 0%, rgba(0,0,0,0.72) 45%, rgba(0,0,0,0.18) 74%, transparent 96%)',
                }}
              >
                <div
                  className={`h-full w-full ${
                    fisheyeWarpUrl ? '[filter:url(#mobile-fisheye-warp)]' : ''
                  }`}
                >
                  <div
                    ref={mobileMosaicGridRef}
                    className={`grid h-full w-full grid-cols-3 gap-0 opacity-[0.66] saturate-[0.95] will-change-transform sm:grid-cols-5 ${
                      IS_WEBKIT ? 'blur-[2px]' : 'blur-[4px]'
                    }`}
                    style={{ transform: 'translate3d(0, 0, 0) scale(1.22)' }}
                  >
                    {heroMosaicItems.map((item, idx) => (
                      <div key={`bg-mob-${item.id}-${idx}`} className="h-full w-full overflow-hidden">
                        {IS_WEBKIT ? (
                          <img
                            src={item.src}
                            alt=""
                            loading="eager"
                            decoding="async"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <SmoothImage
                            src={item.src}
                            alt=""
                            loading="eager"
                            className="h-full w-full object-cover object-top"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Soft frosted glass depth veil so the 3D camera pops cleanly */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      theme === 'dark'
                        ? 'radial-gradient(ellipse 85% 40% at 50% var(--mob-stage-y, 62%), rgba(13,13,11,0.12) 0%, rgba(13,13,11,0.48) 58%, rgba(13,13,11,0.9) 100%)'
                        : 'radial-gradient(ellipse 85% 40% at 50% var(--mob-stage-y, 62%), rgba(239,238,235,0.14) 0%, rgba(239,238,235,0.5) 58%, rgba(239,238,235,0.9) 100%)',
                  }}
                />
              </div>
            )}

            {/* Desktop: Full-bleed blurred mosaic behind interactive liquid-glass lens */}
            {isDesktop && (
              <>
                <div className="h-full w-full">
                  <div
                    ref={desktopMosaicGridRef}
                    className={`grid h-full w-full grid-cols-8 gap-0 opacity-[0.24] saturate-[0.65] will-change-transform ${
                      IS_WEBKIT ? 'blur-[5px]' : 'blur-[9px]'
                    }`}
                    style={{ transform: 'translate3d(0, 0, 0) scale(1.08)' }}
                  >
                    {heroMosaicItems.map((item, idx) => (
                      <div key={`bg-${item.id}-${idx}`} className="h-full w-full overflow-hidden">
                        {IS_WEBKIT ? (
                          <img
                            src={item.src}
                            alt=""
                            loading="eager"
                            decoding="async"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <SmoothImage
                            src={item.src}
                            alt=""
                            loading="eager"
                            className="h-full w-full object-cover object-top"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                  <div
                    className="absolute inset-0 transition-colors duration-300"
                    style={{ backgroundColor: 'var(--bg-mosaic-scrim)' }}
                  />
                </div>

                <div
                  ref={lensDomeRef}
                  className="pointer-events-none fixed left-0 top-0 h-[280px] w-[280px] overflow-hidden rounded-full opacity-0 transition-opacity duration-300"
                  style={{
                    willChange: 'transform, opacity',
                    boxShadow:
                      theme === 'dark'
                        ? '0 40px 84px -8px rgba(0,0,0,0.85), 0 16px 36px -6px rgba(0,0,0,0.65), 0 0 32px -12px rgba(209,36,36,0.2)'
                        : '0 36px 76px -10px rgba(10,10,10,0.42), 0 14px 30px -6px rgba(10,10,10,0.22)',
                  }}
                >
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
                      className="grid grid-cols-8 gap-0 opacity-100"
                    >
                      {heroMosaicItems.map((item, idx) => (
                        <div key={`lens-${item.id}-${idx}`} className="h-full w-full overflow-hidden">
                          <img
                            src={item.src}
                            alt=""
                            loading="eager"
                            decoding="async"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  {!IS_WEBKIT && (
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
                  )}
                  <div
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      boxShadow:
                        theme === 'dark'
                          ? 'inset 2px 1px 8px rgba(209,36,36,0.28), inset -2px -1px 8px rgba(120,190,255,0.18), inset 0 1px 10px rgba(239,238,235,0.26), inset 0 -18px 36px rgba(0,0,0,0.68)'
                          : 'inset 2px 1px 6px rgba(255,95,95,0.22), inset -2px -1px 6px rgba(70,210,255,0.22), inset 0 3px 16px rgba(255,255,255,0.9), inset 0 -16px 32px rgba(0,0,0,0.32)',
                    }}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* Deep Studio Crimson Layer locked to Act 03 (#craft) */}
        <div
          ref={redLayerRef}
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: 0,
            background: 'radial-gradient(circle at 52% 45%, #8d0b14 0%, #68040b 48%, #2e0004 100%)',
          }}
        />
        <div
          ref={designGridRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full"
          style={{ display: 'none', opacity: 0 }}
        >
          <DesignGridOverlay />
        </div>

        {/* Minimal persistent scroll progress needle */}
        <div className="absolute inset-x-0 bottom-0 z-20 h-[3px] bg-[var(--border-subtle)]">
          <div
            ref={progressNeedleRef}
            className="h-full"
            style={{
              width: '0%',
              backgroundColor: 'var(--accent-primary)',
            }}
          />
        </div>
      </div>

      {/* Live Transparent 3D WebGL Canvas (lifted to z-30 only when docked inside Footer) */}
      <div
        ref={canvasHostRef}
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      />

      {/* 5-ACT EDITORIAL PORTFOLIO FLOW */}
      <div className="relative z-10">
        {/* ACT 01: HERO (Arrival & Positioning, Dynamic Flex Stage on Every Screen) */}
        <section
          ref={heroSecRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
          className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden border-b-[1.5px] border-[var(--border-rule)] px-6 pt-16 pb-[64px] min-[360px]:pt-20 sm:px-10 sm:pt-24 sm:pb-16 lg:px-16 lg:pt-28 lg:pb-8"
        >
          {/* Subtle Architectural Watermark & Studio Corner Crop Marks */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="absolute -bottom-8 right-[-2vw] select-none font-display text-[clamp(8rem,22vw,20rem)] font-semibold leading-none tracking-[-0.05em] text-[var(--text-primary)] opacity-[0.04]">
              01
            </span>
            <span className="absolute left-6 top-24 hidden h-5 w-5 border-l border-t border-[var(--border-medium)] lg:left-16 lg:block" />
            <span className="absolute right-6 top-24 hidden h-5 w-5 border-r border-t border-[var(--border-medium)] lg:right-16 lg:block" />
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start pt-2 lg:my-auto lg:flex-none lg:pt-0">
            <div className="flex w-full flex-1 flex-col lg:w-fit lg:max-w-full lg:flex-none">
              {/* Eyebrow with compact human studio avatar chip */}
              <div
                data-lens-hide="true"
                className="hero-rise flex w-fit flex-wrap items-center gap-x-2 gap-y-1.5 font-archivo text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)] sm:gap-x-3 sm:gap-y-2"
                style={{ animationDelay: '60ms' }}
              >
                <button
                  type="button"
                  onClick={() => scrollToHomeSection('about-intro', 'smooth')}
                  aria-label={`About ${site.name}`}
                  className="h-7 w-7 shrink-0 overflow-hidden border border-[var(--border-medium)] bg-[var(--bg-card)] transition-colors hover:border-[var(--accent-primary)] sm:h-8 sm:w-8"
                  data-cursor="ABOUT"
                >
                  {portraitSrc && (
                    <img
                      src={portraitSrc}
                      alt={site.name}
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                </button>
                <span className="whitespace-nowrap border border-[var(--border-rule)] bg-[var(--bg-card)] px-2 py-1 text-[9px] tracking-[0.08em] text-[var(--text-primary)] sm:px-2.5 sm:text-[10px] sm:tracking-[0.12em]">
                  01 · Visual Designer &amp; Photographer
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="h-1.5 w-1.5 shrink-0 bg-[var(--accent-primary)]" />
                  <span>Available for Commissions</span>
                </span>
              </div>

              <h1
                className="hero-rise mt-3 w-fit text-[clamp(2.35rem,8vw,7.25rem)] font-medium leading-[0.86] tracking-[-0.04em] text-[var(--text-primary)] sm:mt-4"
                style={{ animationDelay: '150ms' }}
              >
                Minindu
                <br />
                Vithanage<span className="text-[var(--accent-primary)]">.</span>
              </h1>

              <p
                className="hero-rise mt-3 max-w-md text-[13.5px] leading-[1.5] tracking-[-0.01em] text-[var(--text-secondary)] min-[360px]:text-[15px] sm:mt-5 sm:text-lg sm:leading-[1.55]"
                style={{ animationDelay: '250ms' }}
              >
                Crafting bold brand identities, surreal photo manipulations, and commercial photography across Sri Lanka and worldwide.
              </p>

              {/* Streamlined 2-CTA Hierarchy (Balanced full-width 2-col on mobile) */}
              <div
                className="hero-rise mt-4 grid w-full grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3"
                style={{ animationDelay: '340ms' }}
              >
                <button
                  type="button"
                  onClick={() => scrollToHomeSection('projects', 'smooth')}
                  className="inline-flex items-center justify-center gap-2 border border-[#D12424] bg-[#D12424] px-3 py-3 text-[11px] font-medium tracking-[0.01em] text-white transition-colors duration-300 hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] sm:px-6 sm:py-3.5 sm:text-sm"
                  data-cursor="WORK"
                >
                  <span className="truncate">Selected Work</span>
                  <ArrowDown className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToHomeSection('contact', 'smooth')}
                  className="inline-flex items-center justify-center gap-2 border border-[var(--border-medium)] bg-[var(--bg-card)]/85 px-3 py-3 text-[11px] font-medium tracking-[0.01em] text-[var(--text-primary)] backdrop-blur-sm transition-colors duration-300 hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] sm:px-6 sm:py-3.5 sm:text-sm"
                  data-cursor="INQUIRE"
                >
                  <span className="truncate">Start a Project</span>
                  <ArrowRight className="pamidor-arrow h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                </button>
              </div>

              {/* Minimal Mobile Camera Viewfinder HUD (flex-1 dynamically fills available height on any phone) */}
              <div
                ref={mobileHeroStageRef}
                aria-hidden="true"
                className="pointer-events-none relative my-1.5 flex min-h-[96px] max-h-[420px] w-full flex-1 flex-col justify-between p-2.5 min-[360px]:my-2.5 min-[360px]:min-h-[132px] sm:my-3 lg:hidden"
              >
                {/* Corner Crop Brackets */}
                <span className="absolute left-0 top-0 h-3.5 w-3.5 border-l border-t border-[var(--text-primary)]/45" />
                <span className="absolute right-0 top-0 h-3.5 w-3.5 border-r border-t border-[var(--text-primary)]/45" />
                <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b border-l border-[var(--text-primary)]/45" />
                <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b border-r border-[var(--text-primary)]/45" />

                <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.14em] uppercase text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 animate-pulse bg-[#D12424]" />
                    AF-C · 35MM
                  </span>
                  <span>f/1.4 · 1/250</span>
                </div>

                <div className="text-center font-archivo text-[9px] tracking-[0.16em] uppercase text-[var(--text-secondary)]/80">
                  Drag to tilt camera
                </div>
              </div>
            </div>
          </div>

          {/* Centered Scroll Cue */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-center pt-1 sm:pt-3">
            <button
              type="button"
              onClick={() => scrollToHomeSection('projects', 'smooth')}
              className="inline-flex items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.12em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-primary)] animate-bounce" />
              Scroll to explore
            </button>
          </div>
        </section>

        {/* ACT 02: SELECTED WORK & THREE DIVISIONS (Prove the Craft First) */}
        <div ref={projectsWrapRef} className="relative z-10">
          <Suspense fallback={<div className="min-h-[600px]" />}>
            <SelectedProjectsSection />
          </Suspense>
        </div>

        {/* ACT 03: CRAFT, TOOLS & OPTICAL ANATOMY (Crimson Wireframe + Exploded 3D Camera) */}
        <section
          id="craft"
          ref={craftSecRef}
          data-cursor-invert="true"
          className="relative overflow-x-clip border-t-[3px] border-[#EFEEEB] px-6 py-20 text-white sm:px-10 lg:px-16 lg:py-28"
        >
          <div className="relative z-10 mx-auto max-w-[1440px]">
            {/* Mobile dedicated top 3D optical stage so exploded camera never overlaps heading or cards */}
            <div
              ref={mobileCraftStageRef}
              aria-hidden="true"
              className="h-[220px] w-full sm:h-[260px] lg:hidden"
            />

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              {/* Left 6 Cols on Desktop: Editorial Craft Statement + Tools + Interactive Kit Cards */}
              <div
                ref={craftContentRef}
                className="lg:col-span-6"
                style={{
                  opacity: 0.15,
                  transform: 'translate3d(0, 20px, 0)',
                }}
              >
                <span className="inline-flex items-center gap-2 border border-white/30 bg-[#0D0D0B]/85 px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-white backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 bg-[#D12424]" />
                  03 · Craft &amp; Optical Anatomy
                </span>

                <h2 className="mt-4 text-[clamp(2.1rem,4.8vw,4.25rem)] font-medium leading-[0.94] tracking-[-0.03em] text-white">
                  Precision optics, bold visuals &amp; kit<span className="text-white/60">.</span>
                </h2>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                  Hover or tap any layer of the kit below to inspect the optical anatomy behind every commercial production, composite, and visual system.
                </p>

                {/* Adobe Creative Suite + High-Contrast Design Archive CTA */}
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <AdobeToolBadge code="Ps" />
                    <AdobeToolBadge code="Ai" />
                    <AdobeToolBadge code="Ae" />
                    <AdobeToolBadge code="Pr" />
                  </div>

                  <Link
                    to="/design"
                    data-cursor="ARCHIVE"
                    className="inline-flex items-center gap-2.5 border border-white bg-white px-5 py-2.5 font-archivo text-[11px] font-medium tracking-[0.1em] uppercase text-[#0D0D0B] transition-colors duration-300 hover:border-white hover:bg-[#0D0D0B] hover:text-white"
                  >
                    <span>Open Design Archive</span>
                    <ArrowRight className="pamidor-arrow h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Mobile Tap-to-Inspect Kit Tabs (inspects 3D camera layer in-place without accidental navigation) */}
                {gearList.length > 0 && (
                  <div className="mt-8 sm:hidden">
                    <div className="flex flex-wrap gap-2">
                      {gearList.map((gear, idx) => {
                        const isSelected = idx === mobileCraftIdx;
                        const cleanCode = gear.code.replace(/^\d+\s*[·\-:]\s*/, '');
                        const displayIndex = String(idx + 1).padStart(2, '0');
                        return (
                          <button
                            key={`mob-tab-${gear.id}`}
                            type="button"
                            onClick={() => {
                              setMobileCraftIdx(idx);
                              setActiveLayer(gear.cameraPart);
                            }}
                            className={`border px-3 py-2 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase transition-colors ${
                              isSelected
                                ? 'border-white bg-white text-[#0D0D0B]'
                                : 'border-white/25 bg-[#0D0D0B]/80 text-white/85'
                            }`}
                          >
                            {displayIndex} · {cleanCode}
                          </button>
                        );
                      })}
                    </div>

                    {gearList[mobileCraftIdx] && (() => {
                      const activeGear = gearList[mobileCraftIdx];
                      const cleanCode = activeGear.code.replace(/^\d+\s*[·\-:]\s*/, '');
                      const displayIndex = String(mobileCraftIdx + 1).padStart(2, '0');
                      return (
                        <div className="mt-3 border-[1.5px] border-white/30 bg-[#0D0D0B]/92 p-4 backdrop-blur-md">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[#ff8a8a]">
                              {displayIndex} · {cleanCode} · Inspecting
                            </span>
                            <span className="h-1.5 w-1.5 animate-pulse bg-[#D12424]" />
                          </div>
                          <div className="mt-1.5 font-sans text-base font-medium text-white">
                            {activeGear.title}
                          </div>
                          {activeGear.subtitle && (
                            <p className="mt-1 text-xs leading-relaxed text-white/75">
                              {activeGear.subtitle}
                            </p>
                          )}
                          {activeGear.items.length > 0 && (
                            <ul className="mt-3 space-y-1 border-t border-white/15 pt-2.5 text-xs text-white/90">
                              {activeGear.items.map((entry, itemIdx) => (
                                <li key={`mob-item-${itemIdx}`} className="truncate">
                                  {entry}
                                </li>
                              ))}
                            </ul>
                          )}
                          <button
                            type="button"
                            onClick={() => handleNavigate(activeGear.linkTo)}
                            className="mt-4 inline-flex w-full items-center justify-between border border-white/25 bg-white/[0.06] px-3.5 py-2.5 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-white transition-colors hover:border-white hover:bg-white hover:text-[#0D0D0B]"
                          >
                            <span>{activeGear.linkLabel}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Desktop Interactive Kit & Workflow Cards */}
                {gearList.length > 0 && (
                  <div
                    className={`mt-10 hidden gap-3.5 sm:grid sm:grid-cols-2 ${
                      gearList.length === 1 ? 'sm:grid-cols-1' : ''
                    }`}
                  >
                    {gearList.map((gear, idx) => {
                      const isActive = activeLayer === gear.cameraPart;
                      const cleanCode = gear.code.replace(/^\d+\s*[·\-:]\s*/, '');
                      const displayIndex = String(idx + 1).padStart(2, '0');
                      return (
                        <button
                          key={gear.id}
                          type="button"
                          onMouseEnter={() => setActiveLayer(gear.cameraPart)}
                          onMouseLeave={() => setActiveLayer(null)}
                          onFocus={() => setActiveLayer(gear.cameraPart)}
                          onBlur={() => setActiveLayer(null)}
                          onClick={() => handleNavigate(gear.linkTo)}
                          data-cursor="OPEN"
                          className={`group flex flex-col justify-between border-[1.5px] p-4 text-left backdrop-blur-md transition-all duration-200 active:scale-[0.985] sm:p-5 ${
                            isActive
                              ? 'border-white bg-[#0D0D0B]/95 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.65)]'
                              : 'border-white/20 bg-[#0D0D0B]/75 hover:border-white/60 hover:bg-[#0D0D0B]/90'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[#ff8a8a]">
                                {displayIndex} · {cleanCode}
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/60 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                            </div>
                            <div className="mt-2 font-sans text-base font-medium leading-tight text-white">
                              {gear.title}
                            </div>
                            {gear.subtitle && (
                              <div className="mt-1 text-xs leading-relaxed text-white/70">
                                {gear.subtitle}
                              </div>
                            )}
                            {gear.items.length > 0 && (
                              <ul className="mt-3 space-y-1 border-t border-white/15 pt-2.5 text-xs leading-snug text-white/90">
                                {gear.items.map((entry, itemIdx) => (
                                  <li key={`${gear.id}-item-${itemIdx}`} className="truncate">
                                    {entry}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                          <div className="mt-3.5 border-t border-white/15 pt-2.5 font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-white/80 transition-colors group-hover:text-white">
                            {gear.linkLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right 6 Cols on Desktop: Dedicated Unobstructed 3D Wireframe/Exploded Camera Stage */}
              <div aria-hidden="true" className="hidden lg:col-span-6 lg:block lg:min-h-[560px]" />
            </div>
          </div>
        </section>

        {/* ACT 04: THE MAKER & PHILOSOPHY (Relocated after Work & Craft, Theme-Aware Light/Dark) */}
        <section
          id="about-intro"
          ref={bioSecRef}
          className="relative z-10 overflow-hidden border-t-[3px] border-[var(--border-rule)] bg-transparent text-[var(--text-primary)] transition-colors duration-300"
        >
          <div className="grid w-full grid-cols-1 lg:min-h-[620px] lg:grid-cols-12">
            {/* Left: Editorial Portrait with clean headroom */}
            <div className="group relative aspect-[4/5] w-full overflow-hidden bg-[#141414] sm:aspect-[16/10] lg:col-span-5 lg:aspect-auto lg:h-full">
              {portraitSrc && (
                <img
                  src={portraitSrc}
                  alt={site.name}
                  loading="lazy"
                  className="h-full w-full object-cover object-[50%_20%] grayscale-[20%] transition-all duration-700 ease-out group-hover:scale-[1.03] group-hover:grayscale-0 lg:absolute lg:inset-0"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 sm:bottom-7 sm:left-7 sm:right-7">
                <div>
                  <span className="inline-block bg-[#D12424] px-2.5 py-0.5 font-archivo text-[9px] font-medium tracking-[0.14em] uppercase text-white">
                    Founder · {site.studioName || 'Southframes'}
                  </span>
                  <div className="mt-2 font-display text-2xl font-medium leading-none tracking-[-0.03em] text-white sm:text-3xl">
                    {site.name}
                  </div>
                </div>
                <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-white/80">
                  @minindu01
                </span>
              </div>
            </div>

            {/* Right: Theme-Aware Frosted Manifesto revealing 3D camera behind it */}
            <div
              className="webkit-no-heavy-blur webkit-bio-bg flex flex-col justify-between px-6 py-12 backdrop-blur-[6px] transition-colors duration-300 sm:px-10 sm:py-14 lg:col-span-7 lg:px-14 lg:py-14 xl:px-20"
              style={{
                backgroundColor:
                  theme === 'dark' ? 'rgba(21, 21, 19, 0.72)' : 'rgba(239, 238, 235, 0.76)',
              }}
            >
              <div>
                <div className="relative flex items-center justify-between gap-4 pb-4">
                  <span
                    style={{ transitionDelay: '40ms' }}
                    className={`inline-flex items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      bioInView ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 bg-[#D12424]" />
                    04 · The Maker &amp; Philosophy
                  </span>
                  <span
                    style={{ transitionDelay: '120ms' }}
                    className={`hidden font-archivo text-[10px] tracking-[0.12em] uppercase text-[var(--text-secondary)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inline ${
                      bioInView ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                    }`}
                  >
                    {site.location}
                  </span>
                  <span
                    aria-hidden="true"
                    style={{ transitionDelay: '80ms' }}
                    className={`absolute inset-x-0 bottom-0 h-px origin-left bg-[var(--border-rule)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      bioInView ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </div>

                {/* Masked kinetic editorial headline reveal */}
                <h2 className="mt-6 text-[clamp(2.1rem,4.4vw,4rem)] font-medium leading-[0.98] tracking-[-0.035em] text-[var(--text-primary)] lg:mt-7">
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
                  style={{ transitionDelay: '340ms' }}
                  className={`mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-base ${
                    bioInView ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                  }`}
                >
                  {site.bio || site.extendedBio}
                </p>

                {/* Numbered Studio Discipline Index */}
                <div className="mt-6 grid grid-cols-1 gap-0 border-t border-[var(--border-rule)] sm:grid-cols-2 lg:mt-7">
                  {[
                    { num: '01', label: 'Brand Identity' },
                    { num: '02', label: 'Photo Manipulation' },
                    { num: '03', label: 'Commercial Shoots' },
                    { num: '04', label: 'Editorial Direction' },
                  ].map((item, idx) => (
                    <div
                      key={item.num}
                      style={{ transitionDelay: `${400 + idx * 65}ms` }}
                      className={`flex items-center gap-4 border-b border-[var(--border-rule)] py-3 pr-4 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        bioInView ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                      }`}
                    >
                      <span className="font-mono text-[11px] text-[var(--accent-primary)]">
                        {item.num}
                      </span>
                      <span className="text-sm font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-base">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Smart Non-Zero Portfolio Counters */}
              <div className="mt-8 grid grid-cols-3 gap-6 border-t border-[var(--border-rule)] pt-6">
                {aboutMetrics.map((stat, idx) => (
                  <div
                    key={stat.label}
                    style={{ transitionDelay: `${520 + idx * 70}ms` }}
                    className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      bioInView ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                    }`}
                  >
                    <div className="font-display text-3xl font-medium leading-none tracking-[-0.04em] text-[var(--text-primary)] sm:text-4xl lg:text-5xl">
                      {typeof stat.value === 'number' && stat.value < 10
                        ? String(stat.value).padStart(2, '0')
                        : stat.value}
                    </div>
                    <div className="mt-2 font-archivo text-[9px] font-medium tracking-[0.12em] uppercase text-[var(--text-secondary)] sm:text-[10px]">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Clients & Collaborators Strip (renders cleanly inside Act 04 when populated) */}
          {clients.length > 0 && (
            <div className="border-t border-[var(--border-rule)] bg-[var(--bg-primary)] px-6 py-12 sm:px-10 lg:px-16">
              <div className="mx-auto max-w-[1440px]">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <span className="paren-label text-[var(--text-secondary)]">
                    Trusted By · Clients &amp; Collaborators
                  </span>
                  <span className="font-archivo text-[10px] tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                    {clients.length} Selected {clients.length === 1 ? 'Partnership' : 'Partnerships'}
                  </span>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
                  {clients.map((client) => (
                    <div
                      key={client.id}
                      className="group flex flex-col justify-center gap-2 border-l border-[var(--border-rule)] pl-4 transition-colors hover:border-[#D12424]"
                    >
                      {client.logo ? (
                        <div className="inline-flex h-10 w-fit items-center bg-[#EFEEEB] px-2.5 py-1">
                          <img
                            src={client.logo}
                            alt={client.name}
                            loading="lazy"
                            className="max-h-7 max-w-[130px] w-auto object-contain object-left grayscale opacity-85 transition-all duration-300 group-hover:grayscale-0 group-hover:opacity-100"
                          />
                        </div>
                      ) : (
                        <span
                          className="text-base font-medium tracking-[-0.02em] text-[var(--text-primary)] opacity-80 transition-opacity group-hover:opacity-100 sm:text-lg"
                          style={{ fontFamily: 'var(--font-space)' }}
                        >
                          {client.name}
                        </span>
                      )}
                      <div className="min-w-0">
                        {client.logo && (
                          <div className="truncate text-xs font-medium text-[var(--text-primary)] opacity-85 transition-opacity group-hover:opacity-100">
                            {client.name}
                          </div>
                        )}
                        {client.sector && (
                          <div className="truncate font-archivo text-[9px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                            {client.sector}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ACT 05: GUIDED INQUIRY & CONVERSION */}
        <section
          id="contact"
          ref={contactSecRef}
          className="relative z-20 border-t-[3px] border-[#D12424] bg-[var(--bg-primary)] px-6 py-20 sm:px-10 lg:px-16 lg:py-28"
        >
          <div className="mx-auto mb-8 flex max-w-[1440px] flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-4">
            <span className="inline-flex items-center gap-2 whitespace-nowrap border border-[var(--border-rule)] bg-[var(--bg-card)] px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--text-primary)]">
              <span className="h-1.5 w-1.5 bg-[#D12424]" />
              05 · Contact &amp; Commissions
            </span>
            <span className="whitespace-nowrap font-archivo text-[10px] tracking-[0.1em] uppercase text-[var(--text-secondary)]">
              Direct Inquiry
            </span>
          </div>

          <div className="relative mx-auto flex min-h-[640px] max-w-[1440px] items-center justify-center overflow-hidden bg-[#181816] px-4 py-14 sm:px-8 lg:py-20">
            {(southframePhotos[2]?.src ||
              southframePhotos[0]?.src ||
              (!isLoading ? SOUTHFRAME_PHOTOS[2]?.src || SOUTHFRAME_PHOTOS[0]?.src : '')) && (
              <img
                src={
                  southframePhotos[2]?.src ||
                  southframePhotos[0]?.src ||
                  SOUTHFRAME_PHOTOS[2]?.src ||
                  SOUTHFRAME_PHOTOS[0]?.src ||
                  ''
                }
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 grayscale"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0B]/75 via-[#0D0D0B]/35 to-[#0D0D0B]/55"
            />

            <div
              data-cursor-invert="true"
              className="relative z-10 w-full max-w-[820px] bg-[#0D0D0B] px-5 py-9 text-white shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] sm:px-12 sm:py-12"
            >
              <span className="paren-label text-[#9E9991]">Get In Touch</span>
              <h2 className="mt-3 text-[clamp(2.1rem,5vw,4.1rem)] font-medium leading-[0.95] tracking-[-0.025em] uppercase text-white">
                Open the Frame<span className="text-[var(--accent-primary)]">.</span>
              </h2>

              {/* Quick Project Intent Selector */}
              <div className="mt-6">
                <div className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[#9E9991]">
                  What are we creating?
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
                  {INQUIRY_INTENTS.map((intent) => {
                    const active = intent.id === selectedIntentId;
                    return (
                      <button
                        key={intent.id}
                        type="button"
                        onClick={() => setSelectedIntentId(intent.id)}
                        className={`border px-3 py-2 text-left font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors sm:text-center ${
                          active
                            ? 'border-[#D12424] bg-[#D12424] text-white'
                            : 'border-white/20 bg-white/[0.03] text-white/80 hover:border-white/50 hover:text-white'
                        }`}
                      >
                        {intent.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Direct Email + Copy */}
              <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-[#BFBAB2]">
                <span>Direct email:</span>
                <a
                  href={mailtoHref}
                  className="break-all border-b border-white/30 pb-0.5 text-white transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                >
                  {site.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  data-cursor="COPY"
                  className="inline-flex items-center gap-1.5 border border-white/20 px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-white/85 transition-colors hover:border-[var(--accent-primary)] hover:text-white"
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

              {/* Connect & Socials Grid (non-truncating handles, normalized links, unique keys) */}
              <div className="mt-8 border-t border-white/15 pt-7">
                <div className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[#9E9991]">
                  Connect &amp; Channels
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                  {site.socials.map((soc, idx) => {
                    const isWhatsapp = `${soc.id} ${soc.label}`.toLowerCase().includes('whatsapp');
                    const displayHandle = isWhatsapp ? formatDisplayPhone(soc.handle) : soc.handle;
                    const resolvedHref =
                      isWhatsapp && !soc.href.includes('text=')
                        ? `${soc.href}${soc.href.includes('?') ? '&' : '?'}text=${encodeURIComponent(
                            selectedIntent.message
                          )}`
                        : soc.href;

                    return (
                      <a
                        key={`${soc.id || soc.label}-${soc.handle || idx}`}
                        href={resolvedHref}
                        target="_blank"
                        rel="noreferrer noopener"
                        data-cursor="OPEN"
                        className="group flex items-center justify-between gap-2 border border-white/15 bg-white/[0.03] px-3 py-3 transition-colors duration-200 hover:border-[var(--accent-primary)] hover:bg-white/[0.07] sm:gap-3 sm:px-4 sm:py-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/15 bg-white/[0.04] text-white/80 transition-colors duration-200 group-hover:border-[var(--accent-primary)] group-hover:text-[var(--accent-primary)] sm:h-9 sm:w-9">
                            <SocialIcon id={soc.id} label={soc.label} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[#9E9991] transition-colors group-hover:text-[var(--accent-primary)] sm:gap-2 sm:text-[10px]">
                              <span>{String(idx + 1).padStart(2, '0')}</span>
                              <span className="truncate">{soc.label}</span>
                            </div>
                            <div className="mt-0.5 truncate text-xs font-medium leading-snug text-white sm:text-sm">
                              {displayHandle}
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="hidden h-4 w-4 shrink-0 text-white/50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)] sm:block" />
                      </a>
                    );
                  })}

                  {site.phone && (
                    <a
                      href={`tel:${site.phone.replace(/[^+\d]/g, '')}`}
                      data-cursor="CALL"
                      className="group flex items-center justify-between gap-2 border border-white/15 bg-white/[0.03] px-3 py-3 transition-colors duration-200 hover:border-[var(--accent-primary)] hover:bg-white/[0.07] sm:gap-3 sm:px-4 sm:py-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/15 bg-white/[0.04] text-white/80 transition-colors duration-200 group-hover:border-[var(--accent-primary)] group-hover:text-[var(--accent-primary)] sm:h-9 sm:w-9">
                          <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[#9E9991] transition-colors group-hover:text-[var(--accent-primary)] sm:gap-2 sm:text-[10px]">
                            <span>{String(site.socials.length + 1).padStart(2, '0')}</span>
                            <span className="truncate">Direct Line</span>
                          </div>
                          <div className="mt-0.5 truncate text-xs font-medium leading-snug text-white sm:text-sm">
                            {formatDisplayPhone(site.phone)}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="hidden h-4 w-4 shrink-0 text-white/50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)] sm:block" />
                    </a>
                  )}
                </div>

                <div className="mt-8 flex flex-col items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                  <a href={mailtoHref} className="btn-pamidor-light" data-cursor="EMAIL">
                    <span>Start Conversation</span>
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
