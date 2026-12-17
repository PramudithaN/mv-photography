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
import { assetUrl } from '../../utils/assetPath';
import { scrollToHomeSection } from '../../utils/scrollToSection';

interface StoryState {
  progress: number;
  heroOpacity: number;
  beat1Opacity: number; // Camera right-cropped, Minindu bio on left
  beat2Opacity: number; // Camera sideways left, 2 Photography Archival Cards on right
  beat3Opacity: number; // Camera forward right (white wireframe), Design manifesto + software stack on left
  redBlend: number; // Seamless 0 -> 1 -> 0 white-to-red background & solid-to-wireframe camera blend
  beat4Opacity: number; // Solo lens center + 6 fanned Polaroids
  beat6Opacity: number; // Smooth Beat 6 callouts entrance/exit
  calloutsVisible: boolean; // Beat 6: Full 11-part disassembly
}

const LENS_FAN_PRINTS = [
  { src: SOUTHFRAME_PHOTOS[3].src, title: SOUTHFRAME_PHOTOS[3].title },
  { src: MININDU_PHOTOS[0].src, title: MININDU_PHOTOS[0].title },
  { src: SOUTHFRAME_PHOTOS[0].src, title: SOUTHFRAME_PHOTOS[0].title },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeAnnularSector(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  const outerStart = polarToCartesian(cx, cy, rOuter, startDeg);
  const outerEnd = polarToCartesian(cx, cy, rOuter, endDeg);
  const innerEnd = polarToCartesian(cx, cy, rInner, endDeg);
  const innerStart = polarToCartesian(cx, cy, rInner, startDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function DesignGridOverlay({ opacity }: { opacity: number }) {
  if (opacity <= 0.005) return null;

  const nodes = [
    { cx: 1120, cy: 140, r: 95, dotX: 1120, dotY: 140, label: '7 -> 1023 - 250' },
    { cx: 1010, cy: 240, r: 120, dotX: 955, dotY: 195, label: '5 -> 912 - 328' },
    { cx: 990, cy: 430, r: 140, dotX: 1075, dotY: 420, label: '4 -> 974 - 629' },
    { cx: 830, cy: 360, r: 85, dotX: 845, dotY: 280, label: '3 -> 792, 488' },
    { cx: 1080, cy: 560, r: 125, dotX: 1150, dotY: 620, label: '1064, 1064' },
    { cx: 290, cy: 330, r: 105, dotX: 245, dotY: 270, label: '248, 616' },
    { cx: 240, cy: 590, r: 115, dotX: 215, dotY: 535, label: '12 -> 226 - 971' },
    { cx: 345, cy: 685, r: 130, dotX: 410, dotY: 730, label: '11 -> 429 - 1174' },
  ];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      style={{ opacity: opacity * 0.45 }}
    >
      {/* Full-bleed dashed crosshair axes */}
      <line
        x1="720"
        y1="0"
        x2="720"
        y2="900"
        stroke="rgba(255,255,255,0.20)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <line
        x1="0"
        y1="450"
        x2="1440"
        y2="450"
        stroke="rgba(255,255,255,0.20)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      {/* Dashed framing square */}
      <rect
        x="430"
        y="195"
        width="580"
        height="510"
        fill="none"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      {/* Fine technical circles, anchor dots, target squares & coordinate labels */}
      {nodes.map((n, i) => (
        <g key={i}>
          <circle
            cx={n.cx}
            cy={n.cy}
            r={n.r}
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="0.75"
          />
          <rect
            x={n.dotX - 10}
            y={n.dotY - 10}
            width="20"
            height="20"
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="0.65"
          />
          <circle cx={n.dotX} cy={n.dotY} r="2.2" fill="rgba(255,255,255,0.65)" />
          <text
            x={n.dotX + 8}
            y={n.dotY + 3}
            fill="rgba(255,255,255,0.38)"
            fontSize="8.5"
            fontFamily="var(--font-mono), monospace"
            letterSpacing="0.04em"
          >
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function AdobeToolLogo({ code }: { code: 'Ps' | 'Ai' | 'Ae' | 'Pr' }) {
  const maskId = `adobe-logo-mask-${code}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      className="h-8 w-8 text-white transition-transform duration-300 group-hover:scale-110 sm:h-9 sm:w-9"
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="36" height="36" rx="7" fill="white" />
          <text
            x="18"
            y="24"
            textAnchor="middle"
            fill="black"
            fontSize="16.5"
            fontWeight="700"
            fontFamily="var(--font-sans), system-ui, -apple-system, sans-serif"
            letterSpacing="-0.5"
          >
            {code}
          </text>
        </mask>
      </defs>
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="6.5"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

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

function easeInOutSmoother(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c * (c * (c * 6 - 15) + 10);
}

function bandOpacity(
  p: number,
  start: number,
  peakIn: number,
  peakOut: number,
  end: number,
  easeFn: (t: number) => number = easeInOutCubic
): number {
  if (p <= start || p >= end) return 0;
  if (p < peakIn) return easeFn((p - start) / (peakIn - start));
  if (p > peakOut) return easeFn((end - p) / (end - peakOut));
  return 1;
}

function computeStoryState(p: number): StoryState {
  return {
    progress: p,
    heroOpacity: easeInOutCubic(Math.max(0, 1 - Math.max(0, (p - 0.01) / 0.05))),
    beat1Opacity: bandOpacity(p, 0.105, 0.125, 0.16, 0.18),
    beat2Opacity: bandOpacity(p, 0.25, 0.275, 0.335, 0.36),
    beat3Opacity: bandOpacity(p, 0.43, 0.455, 0.515, 0.54, easeInOutCubic),
    redBlend: bandOpacity(p, 0.33, 0.455, 0.515, 0.64, easeInOutSmoother),
    beat4Opacity: bandOpacity(p, 0.61, 0.655, 0.705, 0.745, easeInOutSmoother),
    beat6Opacity: bandOpacity(p, 0.845, 0.895, 0.99, 1.02, easeInOutSmoother),
    calloutsVisible: p >= 0.845 && p <= 1.0,
  };
}

export function ExplodedCameraStage() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const calloutSvgRef = useRef<SVGSVGElement | null>(null);
  const calloutBoxRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const calloutPathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const calloutFlowRefs = useRef<Record<string, SVGPathElement | null>>({});
  const calloutDotRefs = useRef<Record<string, SVGCircleElement | null>>({});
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
    const darkEdgeColor = new THREE.Color(0x141417);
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

        // BEAT 0 -> BEAT 1 (50 -> 1050ms):
        // Camera starts gliding immediately on first scroll, arriving in upper-right before Beat 1 text & portrait appear
        tl.add(
          pivotRoot.position,
          { x: [0, 2.05], y: [-0.08, 0.46], z: [0, 0.25], duration: 1000, ease: 'inOutCubic' },
          50
        );
        tl.add(
          pivotRoot.scale,
          { x: [1.46, 1.10], y: [1.46, 1.10], z: [1.46, 1.10], duration: 1000, ease: 'inOutCubic' },
          50
        );
        tl.add(
          pivotRoot.rotation,
          { x: [Math.PI / 2, 0.06], y: [0, -0.22], z: [0, 0], duration: 1000, ease: 'inOutCubic' },
          50
        );

        // BEAT 1 HOLD DRIFT (1050 -> 1800ms): keep camera subtly alive while reading
        tl.add(
          pivotRoot.rotation,
          { y: -0.32, duration: 750, ease: 'linear' },
          1050
        );
        tl.add(
          pivotRoot.position,
          { y: 0.50, duration: 750, ease: 'linear' },
          1050
        );

        // TRANSITION TO BEAT 2 (1800 -> 2500ms):
        // Beat 1 text is already gone; camera glides to LEFT before Photography cards appear at 2500ms
        tl.add(
          pivotRoot.scale,
          { x: 1.18, y: 1.18, z: 1.18, duration: 700, ease: 'inOutCubic' },
          1800
        );
        tl.add(
          pivotRoot.position,
          { x: -2.25, y: 0.02, z: 0.0, duration: 700, ease: 'inOutCubic' },
          1800
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.08, y: Math.PI / 2 - 0.16, z: 0, duration: 700, ease: 'inOutCubic' },
          1800
        );

        // BEAT 2 HOLD DRIFT (2500 -> 3600ms)
        tl.add(
          pivotRoot.rotation,
          { y: Math.PI / 2 - 0.04, duration: 1100, ease: 'linear' },
          2500
        );
        tl.add(
          pivotRoot.position,
          { y: -0.04, duration: 1100, ease: 'linear' },
          2500
        );

        // TRANSITION TO BEAT 3 (3600 -> 4300ms):
        // Beat 2 cards are already gone; camera glides to RIGHT before Design Polaroids appear at 4300ms
        tl.add(
          pivotRoot.scale,
          { x: 1.12, y: 1.12, z: 1.12, duration: 700, ease: 'inOutCubic' },
          3600
        );
        tl.add(
          pivotRoot.position,
          { x: 1.25, y: 0.04, z: 0.0, duration: 700, ease: 'inOutCubic' },
          3600
        );
        tl.add(
          pivotRoot.rotation,
          { x: 0.12, y: -0.24, z: 0, duration: 700, ease: 'inOutCubic' },
          3600
        );

        // BEAT 3 HOLD DRIFT (4300 -> 5400ms)
        tl.add(
          pivotRoot.rotation,
          { x: 0.06, y: -0.10, duration: 1100, ease: 'linear' },
          4300
        );

        // TRANSITION TO BEAT 4 (5400 -> 6150ms):
        // Beat 3 text is already gone; camera centers, body exits, solo lens faces front before 6150ms
        tl.add(
          pivotRoot.scale,
          { x: 0.92, y: 0.92, z: 0.92, duration: 500, ease: 'inOutCubic' },
          5400
        );
        tl.add(
          pivotRoot.position,
          { x: 0, y: 0.04, z: 0, duration: 500, ease: 'inOutCubic' },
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
          { x: 0.0, y: 0, z: Math.PI * 2, duration: 400, ease: 'outCubic' },
          5800
        );
        tl.add(
          lensGroup.position,
          { x: -0.05, y: 0.04, z: 0.85, duration: 400, ease: 'outCubic' },
          5800
        );

        // BEAT 4 HOLD DRIFT (6200 -> 7250ms): coaxial Z spin keeps lens concentric with circular photo ring
        tl.add(
          lensGroup.rotation,
          { z: Math.PI * 2 + 0.55, duration: 1050, ease: 'linear' },
          6200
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

        // BEAT 6 HOLD DRIFT (8800 -> 10000ms)
        tl.add(
          pivotRoot.rotation,
          { y: -0.58, duration: 1200, ease: 'linear' },
          8800
        );
        tl.add(
          camera.position,
          { x: -0.85, duration: 1200, ease: 'linear' },
          8800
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

    let lastViewportWidth = window.innerWidth;
    const handleResize = (force = false) => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const mobile = w < 768;
      // Ignore minor height-only resizes on mobile caused by browser URL bar show/hide
      if (!force && mobile && w === lastViewportWidth) {
        return;
      }
      lastViewportWidth = w;
      isMobileRef.current = mobile;
      setIsMobile(mobile);
      camera.aspect = w / h;
      const zoomScale = w < 640 ? 1.72 : w < 1024 ? 1.24 : 1.0;
      camera.zoom = 1 / zoomScale;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    handleResize(true);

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
      const lerpFactor = isMobileRef.current ? 0.12 : 0.065;
      currentProgress += (targetProgress - currentProgress) * lerpFactor;

      if (tl && !prefersReduced) {
        tl.seek(currentProgress * tl.duration);
      }

      // Continuous scroll-driven orbital float + mechanical lens ring motion so every scroll animates the camera
      if (!prefersReduced) {
        const p = currentProgress;
        driftGroup.rotation.set(
          Math.sin(p * Math.PI * 8) * 0.055,
          Math.sin(p * Math.PI * 10) * 0.09,
          Math.sin(p * Math.PI * 6) * 0.025
        );
        driftGroup.position.set(0, Math.sin(p * Math.PI * 8) * 0.045, 0);

        // Coaxial mechanical breathing (pure Z/Y translation so off-center barrel pivots never skew)
        if (p < 0.80) {
          if (parts.frontGlass && originPos.frontGlass) {
            parts.frontGlass.position.z = originPos.frontGlass.z + Math.sin(p * 12) * 0.04;
          }
          if (parts.focusBarrel && originPos.focusBarrel) {
            parts.focusBarrel.position.z = originPos.focusBarrel.z + Math.sin(p * 12 + 0.6) * 0.028;
          }
          if (parts.evfModule && originPos.evfModule) {
            parts.evfModule.position.y = originPos.evfModule.y + Math.sin(p * 10) * 0.025;
          }
        }
      }

      // Stateless mobile stage framing: centered visually at world X=0 and sized to fill each beat cleanly
      if (isMobileRef.current) {
        const w1 = bandOpacity(currentProgress, 0.04, 0.10, 0.17, 0.23); // Beat 1: Minindu bio
        const w2 = bandOpacity(currentProgress, 0.18, 0.24, 0.35, 0.41); // Beat 2: Photography divisions
        const w3 = bandOpacity(currentProgress, 0.36, 0.42, 0.52, 0.58); // Beat 3: Design section
        const w6 = bandOpacity(currentProgress, 0.80, 0.87, 1.0, 1.01);  // Beat 6: Exploded assembly

        const w6Explode = bandOpacity(currentProgress, 0.81, 0.89, 1.0, 1.01);
        const mobileScale = 1 - 0.10 * w1 + 0.42 * w2 - 0.16 * w3 - 0.18 * w6;
        const mobileY = 1.02 * w1 + 1.18 * w2 + 1.85 * w3 + 0.62 * w6;
        // Keep pivotRoot horizontally centered all the way until Beat 4 finishes centering pivotRoot.position.x at 0.59
        const centerWeight = bandOpacity(currentProgress, 0.03, 0.05, 0.60, 0.64);
        // Side-profile lens in Beat 2 extends in +X; exploded assembly in Beat 6 leans left in -X as parts separate
        const visualOffsetX = -0.58 * w2 + 0.62 * w6Explode;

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
      const redBlend = nextStory.redBlend;
      // Smooth S-curve crossfade: wireframe traces in gently while solid dissolves without depthWrite popping
      const wireEase = easeInOutSmoother(Math.min(1, redBlend * 1.15));
      const solidDissolve = easeInOutSmoother(redBlend);

      // Seamless Solid <-> Connected White Wireframe transition for Beat 3 (Design section)
      if (currentProgress < 0.80) {
        edgeMat.color.copy(darkEdgeColor).lerp(whiteEdgeColor, wireEase);
        edgeMat.opacity = 0.11 + wireEase * (0.85 - 0.11);
      } else {
        edgeMat.color.copy(darkEdgeColor);
      }

      wireframeMat.visible = wireEase > 0.002;
      wireframeMat.opacity = wireEase * (isMobileRef.current ? 0.28 : 0.42);
      for (let i = 0; i < wireGeometries.length; i++) {
        const wg = wireGeometries[i];
        const segCount = Math.floor((wg.maxCount / 2) * wireEase) * 2;
        wg.geo.setDrawRange(0, segCount);
      }

      const meshAlpha = 1 - solidDissolve;
      const hideSolid = solidDissolve >= 0.995;
      const isBlending = solidDissolve > 0.002 && !hideSolid;

      for (let i = 0; i < trackedMaterials.length; i++) {
        const entry = trackedMaterials[i];
        if (solidDissolve <= 0.002) {
          entry.mat.visible = entry.origVisible;
          entry.mat.opacity = entry.origOpacity;
          entry.mat.transparent = entry.origTransparent;
          entry.mat.depthWrite = entry.origDepthWrite;
        } else if (isBlending) {
          entry.mat.visible = entry.origVisible;
          entry.mat.transparent = true;
          entry.mat.opacity = entry.origOpacity * meshAlpha;
          entry.mat.depthWrite = entry.origDepthWrite;
        } else {
          entry.mat.visible = false;
          entry.mat.opacity = 0;
          entry.mat.transparent = true;
          entry.mat.depthWrite = false;
        }
      }

      camera.lookAt(0, 0, 0.25);
      renderer.render(scene, camera);

      // Update Beat 6 3D-to-2D leader arrows connecting each corner card to its exploded 3D part
      const svgEl = calloutSvgRef.current;
      if (nextStory.beat6Opacity > 0.01 && !isMobileRef.current && svgEl) {
        const hostRect = host.getBoundingClientRect();
        const svgRect = svgEl.getBoundingClientRect();
        const partMap: Array<{ id: string; obj: THREE.Object3D | undefined; isLeft: boolean; isTop: boolean; idx: number }> = [
          { id: 'cam-front-lens', obj: parts.frontGlass, isLeft: true, isTop: false, idx: 0 },
          { id: 'cam-aperture', obj: parts.apertureBarrel, isLeft: true, isTop: true, idx: 1 },
          { id: 'cam-topdeck', obj: parts.evfModule, isLeft: false, isTop: true, idx: 2 },
          { id: 'cam-backplate', obj: parts.chassis, isLeft: false, isTop: false, idx: 3 },
        ];
        const worldCenter = new THREE.Vector3();

        for (let i = 0; i < partMap.length; i++) {
          const item = partMap[i];
          const boxEl = calloutBoxRefs.current[item.id];
          const pathEl = calloutPathRefs.current[item.id];
          const flowEl = calloutFlowRefs.current[item.id];
          const dotEl = calloutDotRefs.current[item.id];
          if (!boxEl || !pathEl || !flowEl || !dotEl || !item.obj) continue;

          if (item.obj instanceof THREE.Mesh && item.obj.geometry) {
            if (!item.obj.geometry.boundingBox) item.obj.geometry.computeBoundingBox();
            item.obj.geometry.boundingBox!.getCenter(worldCenter);
            worldCenter.applyMatrix4(item.obj.matrixWorld);
          } else {
            item.obj.getWorldPosition(worldCenter);
          }
          worldCenter.project(camera);

          const hx = (worldCenter.x * 0.5 + 0.5) * hostRect.width;
          const hy = (-worldCenter.y * 0.5 + 0.5) * hostRect.height;
          const tx = Math.max(16, Math.min(svgRect.width - 16, hostRect.left + hx - svgRect.left));
          const ty = Math.max(16, Math.min(svgRect.height - 16, hostRect.top + hy - svgRect.top));

          const br = boxEl.getBoundingClientRect();
          const bx = (item.isLeft ? br.right : br.left) - svgRect.left;
          const by = (item.isTop ? br.bottom - 28 : br.top + 28) - svgRect.top;
          const elbowX = bx + (item.isLeft ? 38 : -38);

          const d = `M ${bx.toFixed(1)} ${by.toFixed(1)} L ${elbowX.toFixed(1)} ${by.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`;
          pathEl.setAttribute('d', d);
          flowEl.setAttribute('d', d);
          dotEl.setAttribute('cx', tx.toFixed(1));
          dotEl.setAttribute('cy', ty.toFixed(1));

          const lineP = Math.max(0, Math.min(1, (nextStory.beat6Opacity - item.idx * 0.08) / 0.72));
          const totalLen = pathEl.getTotalLength();
          pathEl.style.strokeDasharray = `${totalLen}`;
          pathEl.style.strokeDashoffset = `${totalLen * (1 - lineP)}`;
          pathEl.style.opacity = `${lineP}`;
          flowEl.style.opacity = `${Math.max(0, (lineP - 0.35) / 0.65) * 0.85}`;
          dotEl.style.opacity = `${Math.max(0, (lineP - 0.55) / 0.45)}`;
        }
      }

      setStory((prev) => {
        if (Math.abs(prev.progress - currentProgress) < 0.0008) return prev;
        return nextStory;
      });

      rafId = requestAnimationFrame(tick);
    };

    const onResize = () => {
      handleResize();
      updateTargetFromScroll();
    };
    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', onResize);
    updateTargetFromScroll();
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTargetFromScroll);
      window.removeEventListener('resize', onResize);
      tl?.pause();
      dracoLoader.dispose();
      edgeMat.dispose();
      wireframeMat.dispose();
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
      scrollToHomeSection(id, 'smooth');
      return;
    }
    navigate(to);
  };

  const scrollToContact = () => {
    scrollToHomeSection('contact', 'smooth');
  };

  const scrollToNext = () => {
    window.scrollTo({ top: window.innerHeight * 0.9, behavior: 'smooth' });
  };

  return (
    <section
      id="camera-blueprint"
      ref={sectionRef}
      className="relative h-[950vh] sm:h-[1800vh] bg-[var(--bg-primary)]"
    >
      <div className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden bg-blueprint-grid px-4 pb-6 pt-20 sm:px-8 lg:px-12">
        <div className="pointer-events-none absolute inset-0 burgundy-radial" />
        {/* Seamless Crimson Studio Overlay for Design Section (Beat 3) */}
        <div
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            opacity: story.redBlend,
            background:
              'radial-gradient(circle at 52% 45%, #8d0b14 0%, #68040b 48%, #2e0004 100%)',
          }}
        />
        <DesignGridOverlay opacity={story.redBlend} />
        <div className="h-2" />

        {/* BEAT 1 EDITORIAL PORTRAIT + CONCENTRIC BURGUNDY RINGS (Positioned cleanly in center-right lower space, zero overlap with text or camera) */}
        {story.beat1Opacity > 0.01 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[74px] top-20 z-[5] hidden overflow-hidden md:block"
            style={{
              opacity: story.beat1Opacity,
              transform: `translate3d(0, ${(1 - story.beat1Opacity) * 24}px, 0) scale(${0.96 + story.beat1Opacity * 0.04})`,
            }}
          >
            <div className="relative mx-auto h-full w-full max-w-[1440px]">
              <div className="absolute bottom-0 left-[52%] -translate-x-1/2 flex items-end justify-center w-[340px] lg:w-[400px] xl:w-[430px]">
                {/* Concentric burgundy circle + orbital rings + curved arrow */}
                <svg
                  viewBox="0 0 520 520"
                  className="pointer-events-none absolute bottom-[-30px] left-1/2 w-[420px] -translate-x-1/2 overflow-visible lg:w-[470px]"
                >
                  <defs>
                    <marker
                      id="beat1-curve-arrow"
                      viewBox="0 0 10 10"
                      refX="7"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto"
                    >
                      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--accent-primary)" />
                    </marker>
                  </defs>
                  {/* Solid burgundy disc behind upper torso */}
                  <circle cx="260" cy="336" r="142" fill="var(--accent-primary)" />
                  {/* Concentric orbital rings */}
                  <circle
                    cx="260"
                    cy="336"
                    r="168"
                    fill="none"
                    stroke="rgba(139, 30, 45, 0.72)"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx="260"
                    cy="336"
                    r="194"
                    fill="none"
                    stroke="rgba(139, 30, 45, 0.42)"
                    strokeWidth="1"
                  />
                  <circle
                    cx="260"
                    cy="336"
                    r="222"
                    fill="none"
                    stroke="rgba(139, 30, 45, 0.2)"
                    strokeWidth="0.9"
                  />
                  {/* Curved burgundy arrow in open gap pointing toward "MININDU," bio */}
                  <path
                    d="M 118 206 Q 62 184 58 106"
                    fill="none"
                    stroke="var(--accent-primary)"
                    strokeWidth="1.25"
                    markerEnd="url(#beat1-curve-arrow)"
                  />
                </svg>

                {/* B&W cutout portrait */}
                <img
                  src={assetUrl('images/minindu-cutout.png')}
                  alt="Minindu Vithanage portrait"
                  className="relative z-10 h-auto w-[290px] object-contain object-bottom drop-shadow-[0_14px_30px_rgba(20,20,23,0.18)] lg:w-[340px] xl:w-[365px]"
                />
              </div>
            </div>
          </div>
        )}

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
          {/* BEAT 1: Camera Upper-Right, Portrait Center, Bio Left */}
          {story.beat1Opacity > 0.01 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-10 mx-auto max-w-[440px] border border-[var(--border-subtle)] bg-[#e4e4e2]/88 p-4 backdrop-blur-md md:inset-x-auto md:bottom-auto md:left-0 md:-mt-6 md:max-w-[430px] md:border-0 md:bg-transparent md:p-0 md:pr-6 md:backdrop-blur-none lg:max-w-[460px]"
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

          {/* BEAT 3: Camera Forward RIGHT (White Wireframe) -> Design Manifesto + Software Stack (Bottom-docked on mobile, left on desktop) */}
          {story.beat3Opacity > 0.01 && (
            <div
              className={`absolute inset-x-0 bottom-2 mx-auto w-full max-w-[580px] rounded-sm bg-gradient-to-t from-[#2e0004]/95 via-[#58040a]/85 to-transparent px-3 pb-2 pt-8 md:inset-x-auto md:bottom-auto md:left-0 md:bg-none md:p-0 ${
                story.beat3Opacity > 0.2 ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
              style={{
                opacity: story.beat3Opacity,
                transform: `translate3d(${isMobile ? 0 : (1 - story.beat3Opacity) * -32}px, ${(1 - story.beat3Opacity) * 16}px, 0) scale(${0.96 + story.beat3Opacity * 0.04})`,
              }}
            >
              <div className="mb-8 flex items-center gap-3 font-mono text-[9px] tracking-[0.26em] uppercase text-white/75 sm:mb-16 sm:text-[10px] sm:text-white/60">
                <span>DESIGN PRACTICE</span>
                <span className="h-1 w-1 rounded-full bg-[#f5d0a9]/70" />
                <span>VISUAL DIRECTION</span>
              </div>

              <div className="relative">
                <h2 className="font-sans text-[1.9rem] leading-[0.98] tracking-[-0.03em] text-white sm:text-6xl lg:text-[3.85rem]">
                  <span className="relative inline-block font-extrabold">
                    {/* Floating Copy | Paste popover above "Great design" */}
                    <span
                      aria-hidden="true"
                      className="absolute -top-9 left-1/2 -translate-x-1/2 flex items-center rounded-lg border border-white/15 bg-[#1b1b1e]/95 text-[10px] font-normal tracking-normal text-white shadow-[0_10px_28px_rgba(0,0,0,0.45)] sm:-top-12 sm:text-xs"
                    >
                      <span className="px-3 py-1 sm:px-3.5 sm:py-1.5">Copy</span>
                      <span className="h-4 w-[1px] bg-white/15" />
                      <span className="px-3 py-1 sm:px-3.5 sm:py-1.5">Paste</span>
                      <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-white/15 bg-[#1b1b1e]/95" />
                    </span>

                    {/* Selection highlight & iOS handles around "Great design" */}
                    <span className="relative inline-block bg-[#60a5fa]/30 px-1.5 py-0.5">
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 top-0 w-[2px] bg-[#60a5fa]"
                      >
                        <span className="absolute -bottom-1.5 -left-[4px] h-2.5 w-2.5 rounded-full bg-[#60a5fa]" />
                      </span>
                      Great design
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 top-0 w-[2px] bg-[#60a5fa]"
                      >
                        <span className="absolute -left-[4px] -top-1.5 h-2.5 w-2.5 rounded-full bg-[#60a5fa]" />
                      </span>
                    </span>
                  </span>{' '}
                  <span className="font-light text-white/95">speaks</span>
                  <span className="mt-1 block font-light text-white/95">
                    before you read it.
                  </span>
                </h2>

                <p className="mt-2 font-sans text-sm font-light tracking-[-0.01em] text-white/90 sm:mt-3 sm:text-xl lg:text-2xl">
                  every detail is <strong className="font-bold text-white">crafted with intent.</strong>
                </p>
              </div>

              <p className="mt-3 max-w-[490px] font-sans text-xs leading-relaxed text-white/80 sm:mt-6 sm:text-sm sm:text-white/75">
                Crafting brand identities, editorial systems, UI/UX interfaces, and motion
                direction with clarity and precision.
              </p>

              {/* Software Stack Icons: Photoshop, Illustrator, After Effects, Premiere Pro */}
              <div className="mt-4 sm:mt-8">
                <div className="mb-2.5 font-mono text-[9px] tracking-[0.24em] uppercase text-white/60 sm:mb-3 sm:text-white/55">
                  TOOLS OF THE CRAFT
                </div>
                <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-7">
                  {(
                    [
                      { code: 'Ps', name: 'Photoshop' },
                      { code: 'Ai', name: 'Illustrator' },
                      { code: 'Ae', name: 'After Effects' },
                      { code: 'Pr', name: 'Premiere Pro' },
                    ] as const
                  ).map((tool) => (
                    <div
                      key={tool.code}
                      className="group flex flex-col items-center gap-1 text-center sm:gap-1.5"
                      title={tool.name}
                    >
                      <AdobeToolLogo code={tool.code} />
                      <span className="font-mono text-[8px] tracking-[0.06em] uppercase text-white/85 sm:text-[9px] sm:tracking-[0.12em]">
                        {tool.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 sm:mt-8">
                <Link
                  to="/design"
                  data-cursor="OPEN"
                  className="group inline-flex min-h-[44px] items-center gap-3 border border-white/40 bg-white/10 px-5 py-3 font-mono text-[11px] tracking-[0.2em] uppercase text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white hover:text-[#68040b]"
                >
                  <span>Explore Design Moodboards</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          )}

          {/* BEAT 4: Centered Solo Lens with Clock-Arm Circular Photo Sectors */}
          {story.beat4Opacity > 0.01 && (() => {
            const clockAngle = (story.progress - 0.68) * 190;
            const popScale = 0.34 + Math.pow(story.beat4Opacity, 1.55) * 0.66;
            const cx = 320;
            const cy = 320;
            return (
              <div
                className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center"
                style={{ opacity: story.beat4Opacity }}
              >
                <div className="relative flex h-[min(370px,90vw)] w-[min(370px,90vw)] items-center justify-center sm:h-[580px] sm:w-[580px]">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 640 640"
                    className="h-full w-full overflow-visible"
                    style={{
                      transform: `scale(${popScale})`,
                    }}
                  >
                    <defs>
                      <clipPath id="beat4-sector-outer">
                        <path d={describeAnnularSector(cx, cy, 134, 278, 42, 270)} />
                      </clipPath>
                      <clipPath id="beat4-sector-upper">
                        <path d={describeAnnularSector(cx, cy, 140, 236, -85, 30)} />
                      </clipPath>
                      <clipPath id="beat4-sector-cutout">
                        <path d={describeAnnularSector(cx, cy, 206, 266, 38, 132)} />
                      </clipPath>
                    </defs>

                    {/* Subtle architectural dial rings */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={278}
                      fill="none"
                      stroke="rgba(20,20,23,0.08)"
                      strokeWidth="1"
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={198}
                      fill="none"
                      stroke="rgba(20,20,23,0.08)"
                      strokeWidth="1"
                    />

                    {/* Arm 1 (Clockwise): Large Lower Photo Sweep */}
                    <g
                      style={{
                        transform: `rotate(${clockAngle}deg)`,
                        transformOrigin: `${cx}px ${cy}px`,
                      }}
                    >
                      <g clipPath="url(#beat4-sector-outer)">
                        <image
                          href={LENS_FAN_PRINTS[0].src}
                          x={30}
                          y={30}
                          width={580}
                          height={580}
                          preserveAspectRatio="xMidYMid slice"
                        />
                      </g>
                      {/* Clean ivory arc cutout */}
                      <path
                        d={describeAnnularSector(cx, cy, 178, 202, 40, 134)}
                        fill="var(--bg-primary)"
                      />
                    </g>

                    {/* Arm 2 (Counter-Clockwise): Upper Photo Sector */}
                    <g
                      style={{
                        transform: `rotate(${-clockAngle * 0.9}deg)`,
                        transformOrigin: `${cx}px ${cy}px`,
                      }}
                    >
                      <g clipPath="url(#beat4-sector-upper)">
                        <image
                          href={LENS_FAN_PRINTS[1].src}
                          x={70}
                          y={60}
                          width={500}
                          height={500}
                          preserveAspectRatio="xMidYMid slice"
                        />
                      </g>
                    </g>

                    {/* Arm 3 (Clockwise faster): Outer Right Accent Photo Slice */}
                    <g
                      style={{
                        transform: `rotate(${clockAngle * 1.25}deg)`,
                        transformOrigin: `${cx}px ${cy}px`,
                      }}
                    >
                      <g clipPath="url(#beat4-sector-cutout)">
                        <image
                          href={LENS_FAN_PRINTS[2].src}
                          x={50}
                          y={50}
                          width={540}
                          height={540}
                          preserveAspectRatio="xMidYMid slice"
                        />
                      </g>
                    </g>

                    {/* Arm 4 (Counter-Clockwise): Signature Burgundy Arc */}
                    <g
                      style={{
                        transform: `rotate(${-clockAngle * 1.35}deg)`,
                        transformOrigin: `${cx}px ${cy}px`,
                      }}
                    >
                      <path
                        d={describeAnnularSector(cx, cy, 134, 162, -90, -34)}
                        fill="#a5282c"
                      />
                    </g>
                  </svg>
                </div>

                <div
                  className="absolute inset-x-0 bottom-20 px-4 text-center sm:bottom-24"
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
            );
          })()}

          {/* BEAT 6: Final 11-Part Disassembly Callouts (Responsive: 2x2 bar on mobile, 4 corners + 3D-projected arrows on desktop) */}
          {story.beat6Opacity > 0.01 && (
            <>
              <div className="pointer-events-none absolute inset-0 hidden lg:block">
                {/* SVG Leader Arrows in exact same coordinate container as the 4 corner cards */}
                <svg
                  ref={calloutSvgRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <defs>
                    <marker
                      id="callout-arrow"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5.5"
                      markerHeight="5.5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="rgba(20, 20, 23, 0.65)" />
                    </marker>
                    <marker
                      id="callout-arrow-active"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6.5"
                      markerHeight="6.5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--accent-bright)" />
                    </marker>
                  </defs>
                  {CAMERA_PARTS.map((part) => {
                    const isActive = activeLayer === part.id;
                    return (
                      <g key={part.id}>
                        {/* Base solid draw-in line */}
                        <path
                          ref={(el) => {
                            calloutPathRefs.current[part.id] = el;
                          }}
                          fill="none"
                          stroke={isActive ? 'var(--accent-bright)' : 'rgba(20, 20, 23, 0.25)'}
                          strokeWidth={isActive ? '1.6' : '1.1'}
                          markerEnd={isActive ? 'url(#callout-arrow-active)' : 'url(#callout-arrow)'}
                        />
                        {/* Animated flowing pulse dash overlay */}
                        <path
                          ref={(el) => {
                            calloutFlowRefs.current[part.id] = el;
                          }}
                          className="callout-flow-line"
                          fill="none"
                          stroke={isActive ? 'var(--accent-bright)' : 'rgba(139, 30, 45, 0.55)'}
                          strokeWidth={isActive ? '1.8' : '1.25'}
                          strokeDasharray="6 10"
                        />
                        <circle
                          ref={(el) => {
                            calloutDotRefs.current[part.id] = el;
                          }}
                          r={isActive ? 4.5 : 3}
                          fill={isActive ? 'var(--accent-bright)' : 'rgba(20, 20, 23, 0.75)'}
                        />
                      </g>
                    );
                  })}
                </svg>
                {[
                  { part: CAMERA_PARTS[0], style: { left: '16px', bottom: '20px' }, isLeft: true, isTop: false, idx: 0 },
                  { part: CAMERA_PARTS[1], style: { left: '16px', top: '20px' }, isLeft: true, isTop: true, idx: 1 },
                  { part: CAMERA_PARTS[2], style: { right: '16px', top: '20px' }, isLeft: false, isTop: true, idx: 2 },
                  { part: CAMERA_PARTS[3], style: { right: '16px', bottom: '20px' }, isLeft: false, isTop: false, idx: 3 },
                ].map(({ part, style, isLeft, isTop, idx }) => {
                  const isActive = activeLayer === part.id;
                  const boxP = Math.max(0, Math.min(1, (story.beat6Opacity - idx * 0.08) / 0.72));
                  const slideX = isLeft ? (1 - boxP) * -22 : (1 - boxP) * 22;
                  const slideY = isTop ? (1 - boxP) * -12 : (1 - boxP) * 12;
                  return (
                    <button
                      key={part.id}
                      ref={(el) => {
                        calloutBoxRefs.current[part.id] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setActiveLayer(part.id)}
                      onMouseLeave={() => setActiveLayer(null)}
                      onClick={() => handleNavigate(part.craftLink.to)}
                      data-cursor="OPEN"
                      className={`pointer-events-auto absolute w-60 border p-3.5 text-left shadow-sm transition-colors duration-300 ${
                        boxP > 0.25 ? 'pointer-events-auto' : 'pointer-events-none'
                      }`}
                      style={{
                        ...style,
                        opacity: boxP,
                        transform: `translate3d(${slideX}px, ${slideY}px, 0) scale(${0.95 + boxP * 0.05})`,
                        backgroundColor: isActive
                          ? 'rgba(139, 30, 45, 0.12)'
                          : 'rgba(255, 255, 255, 0.92)',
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
              <div
                className="pointer-events-auto absolute inset-x-0 bottom-4 grid grid-cols-2 gap-2 lg:hidden"
                style={{
                  opacity: story.beat6Opacity,
                  transform: `translateY(${(1 - story.beat6Opacity) * 14}px)`,
                }}
              >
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
          <div className="mb-2 flex items-center justify-between gap-2 sm:mb-3">
            <div className="min-w-0 font-mono text-[10px] sm:text-[11px] text-[var(--text-secondary)]">
              {story.progress < 0.05 ? (
                <button
                  type="button"
                  onClick={scrollToNext}
                  className="inline-flex min-h-[44px] items-center gap-2 text-left text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[var(--accent-bright)] animate-bounce" />
                  <span>Scroll to explore Photography, Design &amp; Disassembly</span>
                </button>
              ) : (
                <span
                  className={story.redBlend > 0.45 ? 'text-white/80' : 'text-[var(--text-muted)]'}
                >
                  {story.progress < 0.85
                    ? 'Keep scrolling to follow the story'
                    : 'Full assembly detached · Scroll down to Contact'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={scrollToContact}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors md:hidden ${
                story.redBlend > 0.45
                  ? 'text-white/80 hover:text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--accent-bright)]'
              }`}
            >
              Skip <ArrowDown className="h-3 w-3" />
            </button>
          </div>

          <div
            className="relative flex h-4 w-full items-end"
            aria-label="Story scroll progress"
            role="progressbar"
            aria-valuenow={Math.round(story.progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {/* Inactive focus-ring tick stripes */}
            <div
              className="h-[8px] w-full"
              style={{
                backgroundImage:
                  story.redBlend > 0.45
                    ? 'repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.25) 0px, rgba(255, 255, 255, 0.25) 1.5px, transparent 1.5px, transparent 8px)'
                    : 'repeating-linear-gradient(90deg, rgba(20, 20, 23, 0.22) 0px, rgba(20, 20, 23, 0.22) 1.5px, transparent 1.5px, transparent 8px)',
              }}
            />
            {/* Active focus-ring tick stripes up to current scroll position */}
            <div
              className="pointer-events-none absolute bottom-0 left-0 h-[8px] overflow-hidden"
              style={{
                width: `${(story.progress * 100).toFixed(2)}%`,
                backgroundImage:
                  story.redBlend > 0.45
                    ? 'repeating-linear-gradient(90deg, #ffffff 0px, #ffffff 1.5px, transparent 1.5px, transparent 8px)'
                    : 'repeating-linear-gradient(90deg, var(--accent-bright) 0px, var(--accent-bright) 1.5px, transparent 1.5px, transparent 8px)',
              }}
            />
            {/* Long indicator needle at the current scroll position */}
            <div
              className="pointer-events-none absolute bottom-0 h-4 w-[2px]"
              style={{
                left: `clamp(0px, calc(${(story.progress * 100).toFixed(2)}% - 1px), calc(100% - 2px))`,
                backgroundColor: story.redBlend > 0.45 ? '#ffffff' : 'var(--accent-bright)',
                boxShadow:
                  story.redBlend > 0.45
                    ? '0 0 10px rgba(255,255,255,0.55)'
                    : '0 0 10px var(--accent-glow)',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
