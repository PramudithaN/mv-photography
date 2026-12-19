import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { CAMERA_PARTS, type CameraLayerId } from '../../data/cameraParts';
import { SITE_INFO } from '../../data/site';
import { MININDU_PHOTOS } from '../../data/minindu';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { assetUrl } from '../../utils/assetPath';
import { scrollToHomeSection } from '../../utils/scrollToSection';
import { SelectedProjectsSection } from './SelectedProjectsSection';
import { SkillsetBandSection } from './SkillsetBandSection';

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

function AdobeToolBadge({ code }: { code: 'Ps' | 'Ai' | 'Ae' | 'Pr' }) {
  return (
    <div className="flex h-11 w-11 items-center justify-center border border-white/30 bg-black/25 font-sans text-sm font-bold tracking-tight text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]">
      {code}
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

export function UnifiedCameraHome() {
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

  const [modelLoaded, setModelLoaded] = useState(false);
  const [activeLayer, setActiveLayer] = useState<CameraLayerId | null>(null);
  const [progress, setProgress] = useState(0);
  const [redBlend, setRedBlend] = useState(0);
  const [canvasOpacity, setCanvasOpacity] = useState(1);

  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    discipline: 'Brand Identity & UI/UX',
    message: '',
  });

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

    scene.add(new THREE.HemisphereLight(0xffffff, 0xc8c6c2, 1.6));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(-4, 7, 8);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xf5f3ef, 1.2);
    fillLight.position.set(5, -3, 5);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.95);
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
    renderer.toneMappingExposure = 1.06;
    host.appendChild(renderer.domElement);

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
      color: 0x0a0a0a,
      transparent: true,
      opacity: 0.12,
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
    const darkEdgeColor = new THREE.Color(0x0a0a0a);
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
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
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

        setModelLoaded(true);
      },
      undefined,
      (err) => {
        console.error('Failed to load poliphemus-mkii.glb:', err);
      }
    );

    const handleResize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      const zoomScale = w < 640 ? 1.55 : w < 1024 ? 1.22 : 1.0;
      camera.zoom = 1 / zoomScale;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    handleResize();

    // Current smoothed camera pose
    const cur: CameraPose = {
      px: 1.55,
      py: -0.06,
      pz: 0,
      rx: 0.24,
      ry: -0.45,
      rz: 0,
      scale: 1.18,
      camX: 0,
      camY: 0.1,
      camZ: 8.8,
      redBlend: 0,
      wireAmount: 0,
      solidAlpha: 1,
      explode: 0,
      canvasOpacity: 1,
    };

    const computeTargetPose = (): { pose: CameraPose; pagePct: number } => {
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

      // Design Direction gets strict red background & white wireframe strictly when visible
      const targetRedBlend = (() => {
        const el = designSecRef.current;
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        const enter = smoothstep(1 - (r.top - vh * 0.25) / (vh * 0.65));
        const exit = smoothstep((r.bottom - vh * 0.15) / (vh * 0.55));
        return clamp01(Math.min(enter, exit));
      })();

      // Contact smoothly fades camera out so the dark contact card & footer are crisp
      const contactFade = (() => {
        const el = contactSecRef.current;
        if (!el) return 1;
        const r = el.getBoundingClientRect();
        return smoothstep((r.top - vh * 0.18) / (vh * 0.55));
      })();

      // Disassembly explodes ONLY while #disassembly is actually framed on screen
      const targetExplode = (() => {
        const el = disassemblySecRef.current;
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        const center = r.top + r.height * 0.5;
        const t = 1 - Math.abs(center - vh * 0.5) / (r.height * 0.6 + vh * 0.35);
        return smoothstep(clamp01(t * 1.15));
      })();

      // Per-section curated camera placements (best negative-space framing for each layout)
      const poses: Array<{ w: number; p: Omit<CameraPose, 'redBlend' | 'canvasOpacity'> }> = [
        {
          // HERO: Classic 3/4 optical portrait on right-center, leaving left title & chips completely clear
          w: wHero,
          p: isMobile
            ? { px: 0, py: -0.95, pz: 0, rx: 0.22, ry: -0.35, rz: 0, scale: 0.92, camX: 0, camY: 0.1, camZ: 9.2, wireAmount: 0, solidAlpha: 1, explode: 0 }
            : { px: 1.75, py: -0.05, pz: 0, rx: 0.24, ry: -0.48, rz: 0.02, scale: 1.24, camX: 0, camY: 0.1, camZ: 8.6, wireAmount: 0, solidAlpha: 1, explode: 0 },
        },
        {
          // PRACTICE & BIO: Straight-on studio front 3/4 on right side opposite left editorial bio
          w: wBio,
          p: isMobile
            ? { px: 0, py: 0.9, pz: 0, rx: 0.1, ry: -0.18, rz: 0, scale: 0.85, camX: 0, camY: 0.1, camZ: 9.2, wireAmount: 0, solidAlpha: 0.35, explode: 0 }
            : { px: 2.15, py: 0.08, pz: 0.1, rx: 0.08, ry: -0.22, rz: 0, scale: 1.15, camX: 0, camY: 0.1, camZ: 8.8, wireAmount: 0, solidAlpha: 1, explode: 0 },
        },
        {
          // SELECTED PROJECTS: Clean studio rest behind solid #EFEEEB accordion (camera stays subtly parked)
          w: wProjects,
          p: { px: -2.2, py: 0.0, pz: -0.4, rx: 0.12, ry: 1.25, rz: 0, scale: 1.05, camX: 0, camY: 0.1, camZ: 9.2, wireAmount: 0, solidAlpha: 0.12, explode: 0 },
        },
        {
          // DESIGN DIRECTION (DEEP STUDIO RED): Crisp white wireframe side-profile/3/4 on right opposite manifesto
          w: wDesign,
          p: isMobile
            ? { px: 0, py: 0.95, pz: 0, rx: 0.18, ry: -0.32, rz: 0, scale: 0.9, camX: 0, camY: 0.05, camZ: 9.2, wireAmount: 1.0, solidAlpha: 0.08, explode: 0 }
            : { px: 2.0, py: 0.05, pz: 0.1, rx: 0.16, ry: -0.38, rz: 0.04, scale: 1.2, camX: 0, camY: 0.05, camZ: 8.6, wireAmount: 1.0, solidAlpha: 0.06, explode: 0 },
        },
        {
          // SKILLSET (DARK #0D0D0B): Sculptural faint wireframe on far right edge flanking dark titles
          w: wSkillset,
          p: isMobile
            ? { px: 0, py: 0, pz: -0.5, rx: 0.25, ry: 0.45, rz: 0, scale: 0.85, camX: 0, camY: 0, camZ: 9.5, wireAmount: 0.5, solidAlpha: 0.08, explode: 0 }
            : { px: 2.55, py: 0.0, pz: -0.3, rx: 0.22, ry: -0.62, rz: 0, scale: 1.1, camX: 0, camY: 0, camZ: 9.2, wireAmount: 0.55, solidAlpha: 0.1, explode: 0 },
        },
        {
          // DISASSEMBLY: Isometric centered-upper exploded 11-part showcase clearly above the 4 bottom cards
          w: wDisassembly,
          p: isMobile
            ? { px: 0, py: 0.45, pz: 0, rx: 0.34, ry: -0.62, rz: 0.1, scale: 0.72, camX: -0.3, camY: 0.9, camZ: 10.6, wireAmount: 0, solidAlpha: 1, explode: targetExplode }
            : { px: 0.0, py: 0.56, pz: 0, rx: 0.34, ry: -0.66, rz: 0.1, scale: 1.0, camX: -0.85, camY: 1.18, camZ: 10.4, wireAmount: 0, solidAlpha: 1, explode: targetExplode },
        },
        {
          // CONTACT: Clean fade-out right before the dark floating card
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

      return {
        pagePct,
        pose: {
          ...out,
          redBlend: targetRedBlend,
          canvasOpacity: contactFade,
        },
      };
    };

    let rafId = 0;
    const tick = (timeMs: number) => {
      const { pose: tgt, pagePct } = computeTargetPose();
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

      // Gentle alive breathing float
      const t = prefersReduced ? 0 : timeMs * 0.0007;
      driftGroup.position.set(0, Math.sin(t) * 0.035, 0);
      driftGroup.rotation.set(Math.sin(t * 0.8) * 0.02, Math.cos(t * 0.65) * 0.035, 0);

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
      const wireEase = smoothstep(cur.wireAmount);
      edgeMat.color.copy(darkEdgeColor).lerp(whiteEdgeColor, wireEase);
      edgeMat.opacity = lerp(0.14, 0.86, wireEase);

      wireframeMat.visible = wireEase > 0.01;
      wireframeMat.opacity = wireEase * 0.52;
      for (let i = 0; i < wireGeometries.length; i++) {
        const wg = wireGeometries[i];
        wg.geo.setDrawRange(0, Math.floor((wg.maxCount / 2) * wireEase) * 2);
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
      setCanvasOpacity((prev) => (Math.abs(prev - cur.canvasOpacity) < 0.01 ? prev : cur.canvasOpacity));

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('resize', handleResize);
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      dracoLoader.dispose();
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
      await navigator.clipboard.writeText(SITE_INFO.email);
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
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#EFEEEB]"
        style={{ opacity: canvasOpacity }}
      >
        <div className="pointer-events-none absolute inset-0 burgundy-radial" />

        {/* Deep Studio Red Layer — strictly locked to #design DOM bounds */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: redBlend,
            background: 'radial-gradient(circle at 52% 45%, #8d0b14 0%, #68040b 48%, #2e0004 100%)',
          }}
        />
        <DesignGridOverlay opacity={redBlend} />

        {/* Live 3D WebGL Canvas explicitly ABOVE background & red layers */}
        <div ref={canvasHostRef} className="relative z-10 h-full w-full" />

        {!modelLoaded && (
          <div className="absolute inset-0 z-20 flex items-center justify-center font-archivo text-[11px] font-medium tracking-[0.14em] uppercase text-[#6B6862]">
            Loading 3D Camera Assembly...
          </div>
        )}

        {/* Minimal persistent scroll progress needle */}
        <div className="absolute inset-x-0 bottom-0 z-20 h-[3px] bg-black/5">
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
        {/* 1. HERO */}
        <section
          ref={heroSecRef}
          className="relative flex min-h-[100svh] flex-col justify-between px-6 pt-28 pb-10 sm:px-10 lg:px-16"
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start">
            <span className="paren-label text-[#6B6862]">Vol. 01 · Colombo &amp; Galle</span>
            <h1 className="mt-3 text-[clamp(2.75rem,6.6vw,5.75rem)] font-medium leading-[0.88] tracking-[-0.03em] text-[#0A0A0A]">
              Minindu<br />Vithanage
            </h1>
            <p className="mt-4 max-w-sm text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.45] tracking-[-0.01em] text-[#6B6862]">
              Brands, products &amp; optical stories. Every frame built with precision.
            </p>
            <div className="mt-5 flex max-w-sm flex-wrap gap-2">
              {['Brand Design', 'UI/UX', 'Art Direction', 'Southframe', 'Photography'].map(
                (chip) => (
                  <span key={chip} className="chip-pamidor bg-[#EFEEEB]/75">
                    {chip}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between">
            <button
              type="button"
              onClick={() => scrollToHomeSection('about-intro', 'smooth')}
              className="inline-flex items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#6B6862] transition-colors hover:text-[var(--accent-primary)]"
            >
              <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-primary)] animate-bounce" />
              Scroll to move camera &amp; story
            </button>
            <span className="hidden font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#6B6862] sm:inline">
              {Math.round(progress * 100)}% · Live 3D Scroll
            </span>
          </div>
        </section>

        {/* 2. PRACTICE & BIO (Camera on right facing front) */}
        <section
          id="about-intro"
          ref={bioSecRef}
          className="relative flex min-h-[95svh] items-center px-6 py-24 sm:px-10 lg:px-16"
        >
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="bg-[#EFEEEB]/88 p-6 backdrop-blur-[4px] lg:col-span-6 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
              <span className="paren-label text-[#6B6862]">Practice &amp; Philosophy</span>
              <h2 className="mt-4 text-[clamp(2.25rem,5.2vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.03em] text-[#0A0A0A]">
                Minindu<span className="text-[var(--accent-primary)]">.</span>
              </h2>
              <p className="mt-6 text-[clamp(1.125rem,1.8vw,1.5rem)] font-medium leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
                Working at the intersection of structured design and optical storytelling, crafting
                brand systems, interfaces, and commercial photography through{' '}
                <span className="text-[var(--accent-primary)]">Southframe</span> alongside personal
                studies.
              </p>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#6B6862] sm:text-base">
                {SITE_INFO.extendedBio}
              </p>

              <div className="mt-8 flex items-center gap-5">
                <div className="h-20 w-20 shrink-0 -rotate-[5deg] overflow-hidden bg-[#0D0D0B] shadow-[0_14px_32px_-10px_rgba(10,10,10,0.3)]">
                  <img
                    src={MININDU_PHOTOS[3].src}
                    alt={MININDU_PHOTOS[3].alt}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="text-xs text-[#6B6862]">
                  <div className="font-archivo font-medium tracking-[0.08em] uppercase text-[#0A0A0A]">
                    @minindu01
                  </div>
                  <div className="mt-0.5">{SITE_INFO.location}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. SELECTED PROJECTS (Clean crisp #EFEEEB accordion) */}
        <div ref={projectsWrapRef} className="relative z-10">
          <SelectedProjectsSection />
        </div>

        {/* 4. DESIGN DIRECTION (Deep Studio Red + Crisp White 3D Wireframe on right) */}
        <section
          id="design"
          ref={designSecRef}
          data-cursor-invert="true"
          className="relative flex min-h-[105svh] items-center px-6 py-28 text-white sm:px-10 lg:px-16"
        >
          <div className="mx-auto w-full max-w-[1440px]">
            <div className="max-w-xl">
              <span className="paren-label text-white/80">Design Direction · Systems</span>
              <h2 className="mt-5 text-[clamp(2.5rem,6vw,5.25rem)] font-medium leading-[0.94] tracking-[-0.03em] text-white">
                Great design is measured light &amp; structure.
              </h2>
              <p className="mt-6 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
                From monolithic brand identities and packaging to Swiss-grid digital platforms,
                every pixel obeys the same discipline as a 50mm lens.
              </p>

              <div className="mt-8 flex items-center gap-3">
                <AdobeToolBadge code="Ps" />
                <AdobeToolBadge code="Ai" />
                <AdobeToolBadge code="Ae" />
                <AdobeToolBadge code="Pr" />
              </div>

              <div className="mt-10 flex flex-wrap gap-4">
                <Link to="/design" className="btn-pamidor-light" data-cursor="ARCHIVE">
                  <span>Open Design Archive</span>
                  <ArrowRight className="pamidor-arrow h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5. SKILLSET DARK NIGHT BAND */}
        <div ref={skillsetWrapRef} className="relative z-10">
          <SkillsetBandSection />
        </div>

        {/* 6. EXPLODED 11-PART DISASSEMBLY (Camera centered-upper, cards cleanly below) */}
        <section
          id="disassembly"
          ref={disassemblySecRef}
          className="relative flex min-h-[108svh] flex-col justify-between px-6 pt-24 pb-16 sm:px-10 lg:px-16"
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start">
            <span className="paren-label text-[var(--accent-primary)]">
              Full Assembly · 11 Components
            </span>
            <h2 className="mt-3 text-[clamp(2rem,4.5vw,3.75rem)] font-medium leading-[0.95] tracking-[-0.03em] text-[#0A0A0A]">
              Anatomy of the Practice
            </h2>
          </div>

          <div className="mx-auto mt-auto grid w-full max-w-[1440px] grid-cols-1 gap-4 pt-64 sm:grid-cols-2 lg:grid-cols-4 lg:pt-72">
            {CAMERA_PARTS.map((part) => {
              const isActive = activeLayer === part.id;
              return (
                <button
                  key={part.id}
                  type="button"
                  onMouseEnter={() => setActiveLayer(part.id)}
                  onMouseLeave={() => setActiveLayer(null)}
                  onClick={() => handleNavigate(part.craftLink.to)}
                  data-cursor="OPEN"
                  className="group border-[1.5px] p-4 text-left backdrop-blur-md transition-colors duration-300"
                  style={{
                    backgroundColor: isActive ? 'rgba(209, 36, 36, 0.14)' : 'rgba(239, 238, 235, 0.94)',
                    borderColor: isActive ? 'var(--accent-primary)' : '#CCC9C4',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--accent-primary)]">
                      {part.code}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#6B6862] transition-colors group-hover:text-[var(--accent-primary)]" />
                  </div>
                  <div className="mt-2 font-sans text-base font-medium text-[#0A0A0A]">
                    {part.name}
                  </div>
                  <div className="mt-0.5 text-xs text-[#6B6862]">{part.subtitle}</div>
                  <div className="mt-3 border-t border-[#CCC9C4] pt-2.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#0A0A0A]">
                    {part.craftLink.label}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 7. OPEN THE FRAME: SOLID CANVAS + FLOATING DARK CONTACT CARD */}
        <section
          id="contact"
          ref={contactSecRef}
          className="relative z-20 bg-[#EFEEEB] px-6 py-24 sm:px-10 lg:px-16 lg:py-32"
        >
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
              <span className="paren-label text-[#9E9991]">Leave Your Details</span>
              <h2 className="mt-4 text-[clamp(2.25rem,5.2vw,4.25rem)] font-medium leading-[0.95] tracking-[-0.025em] uppercase text-white">
                Open the Frame<span className="text-[var(--accent-primary)]">.</span>
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[#BFBAB2]">
                <span>Or just write:</span>
                <a
                  href={`mailto:${SITE_INFO.email}`}
                  className="border-b border-white/30 pb-0.5 text-white transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                >
                  {SITE_INFO.email}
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

              {submitted ? (
                <div className="mt-10 border-t border-white/15 pt-10">
                  <span className="paren-label text-[var(--accent-primary)]">
                    Transmission Received
                  </span>
                  <h3 className="mt-3 text-2xl font-medium text-white sm:text-3xl">
                    Thank you, {formState.name || 'friend'}.
                  </h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-[#BFBAB2]">
                    Your inquiry regarding <strong>{formState.discipline}</strong> has been logged.
                    Expect a reply usually the same day.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setFormState({
                        name: '',
                        email: '',
                        phone: '',
                        discipline: 'Brand Identity & UI/UX',
                        message: '',
                      });
                    }}
                    className="btn-pamidor-light mt-8"
                  >
                    <span>Send Another Brief</span>
                    <ArrowRight className="pamidor-arrow h-4 w-4" />
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSubmitted(true);
                  }}
                  className="mt-10 space-y-7"
                >
                  <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]">
                        Name
                      </label>
                      <input
                        id="contact-name"
                        required
                        type="text"
                        value={formState.name}
                        onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                        placeholder="Your name or studio"
                        className="mt-2 w-full border-b border-white/25 bg-transparent pb-2.5 text-base text-white placeholder:text-white/40 focus:border-white/75 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]">
                        Email
                      </label>
                      <input
                        id="contact-email"
                        required
                        type="email"
                        value={formState.email}
                        onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                        placeholder="you@domain.com"
                        className="mt-2 w-full border-b border-white/25 bg-transparent pb-2.5 text-base text-white placeholder:text-white/40 focus:border-white/75 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-phone" className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]">
                        Phone (Optional)
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        value={formState.phone}
                        onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                        placeholder="+94 76 000 0000"
                        className="mt-2 w-full border-b border-white/25 bg-transparent pb-2.5 text-base text-white placeholder:text-white/40 focus:border-white/75 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-discipline" className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]">
                        Reason
                      </label>
                      <select
                        id="contact-discipline"
                        value={formState.discipline}
                        onChange={(e) => setFormState((s) => ({ ...s, discipline: e.target.value }))}
                        className="mt-2 w-full border-b border-white/25 bg-[#0D0D0B] pb-2.5 text-base text-white focus:border-white/75 focus:outline-none"
                      >
                        <option value="Brand Identity & UI/UX">Design: Brand Identity &amp; UI/UX</option>
                        <option value="Southframe Commercial Shoot">Southframe: Commercial &amp; Events</option>
                        <option value="Minindu Vithanage Photography">Personal: Editorial &amp; Portrait</option>
                        <option value="Combined Direction">Combined: Design + Photography</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="contact-message" className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={3}
                      value={formState.message}
                      onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                      placeholder="Tell me about your timeline, goals, or location..."
                      className="mt-2 w-full resize-none border-b border-white/25 bg-transparent pb-2.5 text-base text-white placeholder:text-white/40 focus:border-white/75 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                    <button type="submit" className="btn-pamidor-light" data-cursor="SEND">
                      <span>Send Details</span>
                      <ArrowRight className="pamidor-arrow h-4 w-4" />
                    </button>
                    <p className="text-xs text-[#9E9991]">No spam. A real reply, usually the same day.</p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
