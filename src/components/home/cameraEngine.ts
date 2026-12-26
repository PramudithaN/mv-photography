import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { MutableRefObject } from 'react';
import { type CameraLayerId } from '../../data/cameraParts';
import { assetUrl } from '../../utils/assetPath';
import { isWebKitEngine } from '../../utils/browser';
import { isLoaderRevealed, markModelReady, onLoaderRevealed } from '../../utils/loaderGate';

const IS_WEBKIT = isWebKitEngine();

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

export interface CameraEngineRefs {
  storyRef: MutableRefObject<HTMLDivElement | null>;
  canvasHostRef: MutableRefObject<HTMLDivElement | null>;
  heroSecRef: MutableRefObject<HTMLElement | null>;
  mobileHeroStageRef: MutableRefObject<HTMLDivElement | null>;
  mobileCraftStageRef: MutableRefObject<HTMLDivElement | null>;
  projectsWrapRef: MutableRefObject<HTMLDivElement | null>;
  craftSecRef: MutableRefObject<HTMLElement | null>;
  bioSecRef: MutableRefObject<HTMLElement | null>;
  contactSecRef: MutableRefObject<HTMLElement | null>;
  stageBackdropRef: MutableRefObject<HTMLDivElement | null>;
  redLayerRef: MutableRefObject<HTMLDivElement | null>;
  designGridRef: MutableRefObject<HTMLDivElement | null>;
  progressNeedleRef: MutableRefObject<HTMLDivElement | null>;
  craftContentRef: MutableRefObject<HTMLDivElement | null>;
  lensContainerRef: MutableRefObject<HTMLDivElement | null>;
  activeLayerRef: MutableRefObject<CameraLayerId | null>;
  themeRef: MutableRefObject<'dark' | 'light'>;
}

export function mountCameraEngine(refs: CameraEngineRefs): () => void {
  const storyEl = refs.storyRef.current;
  const host = refs.canvasHostRef.current;
  if (!storyEl || !host) return () => undefined;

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
    occludedByContact: boolean;
  } => {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const isMobile = vw < 768;
    const totalScrollable = Math.max(1, storyEl.offsetHeight - vh);
    const pagePct = clamp01(-storyEl.getBoundingClientRect().top / totalScrollable);

    const wHero = sectionInfluence(refs.heroSecRef.current, vh);
    const wProjects = sectionInfluence(refs.projectsWrapRef.current, vh);
    const wCraft = sectionInfluence(refs.craftSecRef.current, vh);
    const wBio = sectionInfluence(refs.bioSecRef.current, vh);
    const wContact = sectionInfluence(refs.contactSecRef.current, vh);

    const targetRedBlend = (() => {
      const el = refs.craftSecRef.current;
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      const redEnter = smoothstep(1 - (r.top - vh * 0.15) / (vh * 0.55));
      const redExit = smoothstep((r.bottom - vh * 0.08) / (vh * 0.42));
      return clamp01(Math.min(redEnter, redExit));
    })();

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

    const contactRect = refs.contactSecRef.current?.getBoundingClientRect();
    const occludedByContact = Boolean(
      contactRect &&
        contactRect.top <= 0 &&
        contactRect.bottom >= vh &&
        footerDock.w <= 0.01
    );

    const localProgressOf = (el: HTMLElement | null) => {
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      return clamp01((vh - r.top) / (r.height + vh));
    };
    const pHero = smoothstep(localProgressOf(refs.heroSecRef.current));
    const pProjects = smoothstep(localProgressOf(refs.projectsWrapRef.current));
    const pCraftRaw = localProgressOf(refs.craftSecRef.current);
    const pCraft = smoothstep(pCraftRaw);
    const pBio = smoothstep(localProgressOf(refs.bioSecRef.current));

    const craftWireIn = smoothstep(clamp01((pCraftRaw - 0.3) / 0.18));
    const craftWireOut = smoothstep(clamp01((0.72 - pCraftRaw) / 0.16));
    const craftWire = Math.min(craftWireIn, craftWireOut);
    const craftSolidAlpha = lerp(1, 0.12, smoothstep(craftWire));

    const activeKey = refs.activeLayerRef.current;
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
      ? projectMobileStage(refs.mobileHeroStageRef.current, 0.08, 8.8, -1.04, 0.76, false)
      : null;
    const mobCraftMetrics = isMobile
      ? projectMobileStage(refs.mobileCraftStageRef.current, 0.25, 10.2, 2.25, 0.62, false)
      : null;

    const poses: Array<{ w: number; p: Omit<CameraPose, 'redBlend' | 'canvasOpacity'> }> = [
      {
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
      occludedByContact,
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
    const curLayer = refs.activeLayerRef.current;
    let poseResult: ReturnType<typeof computeTargetPose>;
    if (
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
    const { pose: tgt, pagePct, heroMosaicFade, occludedByContact } = poseResult;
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

    if (!occludedByContact) {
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

      const highlightedParts = refs.activeLayerRef.current
        ? (LAYER_TO_PARTS[refs.activeLayerRef.current] ?? [])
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

      const isDarkMode = refs.themeRef.current === 'dark';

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
    }

    if (Math.abs(pagePct - lastPct) >= 0.002) {
      lastPct = pagePct;
      if (refs.progressNeedleRef.current) {
        refs.progressNeedleRef.current.style.width = `${(pagePct * 100).toFixed(2)}%`;
      }
    }
    if (Math.abs(cur.redBlend - lastRed) >= 0.004) {
      lastRed = cur.redBlend;
      if (refs.redLayerRef.current) {
        refs.redLayerRef.current.style.opacity = cur.redBlend.toFixed(3);
      }
      if (refs.designGridRef.current) {
        if (cur.redBlend <= 0.01) {
          refs.designGridRef.current.style.display = 'none';
        } else {
          refs.designGridRef.current.style.display = 'block';
          refs.designGridRef.current.style.opacity = (cur.redBlend * 0.45).toFixed(3);
        }
      }
      if (refs.progressNeedleRef.current) {
        refs.progressNeedleRef.current.style.backgroundColor =
          cur.redBlend > 0.45 ? '#FFFFFF' : 'var(--accent-primary)';
      }
      const craftOp = Math.max(0.15, Math.min(1, (cur.redBlend - 0.05) / 0.4));
      const craftY = Math.round((1 - Math.min(1, (cur.redBlend - 0.04) / 0.45)) * 20);
      if (
        refs.craftContentRef.current &&
        (Math.abs(craftOp - lastCraftOpacity) >= 0.01 || craftY !== lastCraftY)
      ) {
        lastCraftOpacity = craftOp;
        lastCraftY = craftY;
        refs.craftContentRef.current.style.opacity = craftOp.toFixed(3);
        refs.craftContentRef.current.style.transform = `translate3d(0, ${craftY}px, 0)`;
      }
    }
    if (Math.abs(heroMosaicFade - lastHeroFade) >= 0.008) {
      lastHeroFade = heroMosaicFade;
      if (refs.lensContainerRef.current) {
        refs.lensContainerRef.current.style.opacity = heroMosaicFade.toFixed(3);
        refs.lensContainerRef.current.style.visibility =
          heroMosaicFade <= 0.01 ? 'hidden' : 'visible';
      }
    }
    if (Math.abs(cur.canvasOpacity - lastCanvasOp) >= 0.008) {
      lastCanvasOp = cur.canvasOpacity;
      if (refs.stageBackdropRef.current) {
        refs.stageBackdropRef.current.style.opacity = cur.canvasOpacity.toFixed(3);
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
}
