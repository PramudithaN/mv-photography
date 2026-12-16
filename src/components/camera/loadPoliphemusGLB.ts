import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { CameraLayerId } from '../../data/cameraParts';
import type { Poliphemus3DHandles } from './PoliphemusCamera3D';
import { assetUrl } from '../../utils/assetPath';

type LayerKey = keyof Poliphemus3DHandles['layers'];

const LAYER_CALLOUT_MAP: Partial<Record<LayerKey, CameraLayerId>> = {
  rearBack: 'cam-backplate',
  chassis: 'cam-backplate',
  topControls: 'cam-topdeck',
  evfModule: 'cam-topdeck',
  leftModule: 'cam-topdeck',
  rightModule: 'cam-topdeck',
  frontGrip: 'cam-topdeck',
  throatCollar: 'cam-aperture',
  rearLensRing: 'cam-aperture',
  apertureBarrel: 'cam-aperture',
  irisDiaphragm: 'cam-aperture',
  focusBarrel: 'cam-front-lens',
  frontGlass: 'cam-front-lens',
};

export async function loadPoliphemusGLB(): Promise<Poliphemus3DHandles> {
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(assetUrl('draco/'));

  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  const gltf = await loader.loadAsync(assetUrl('models/poliphemus-mkii.glb'));
  dracoLoader.dispose();

  const root = new THREE.Group();
  const modelContainer = new THREE.Group();
  // Scale 2.0 matches the hero framing at camera.position.z = 10.6 (FOV 32°)
  modelContainer.scale.setScalar(2.0);
  modelContainer.add(gltf.scene);
  root.add(modelContainer);

  const layerKeys: LayerKey[] = [
    'rearBack',
    'leftModule',
    'rightModule',
    'chassis',
    'evfModule',
    'topControls',
    'frontGrip',
    'mirrorShutter',
    'throatCollar',
    'rearLensRing',
    'apertureBarrel',
    'irisDiaphragm',
    'focusBarrel',
    'frontGlass',
  ];

  const layers = {} as Poliphemus3DHandles['layers'];
  for (const key of layerKeys) {
    const found = gltf.scene.getObjectByName(key);
    if (found) {
      // Wrap in a Group if it's an Object3D so position/rotation animations stay clean
      if (found instanceof THREE.Group) {
        layers[key] = found;
      } else {
        const wrapper = new THREE.Group();
        wrapper.name = key;
        found.parent?.add(wrapper);
        wrapper.add(found);
        layers[key] = wrapper;
      }
    } else {
      const empty = new THREE.Group();
      empty.name = key;
      modelContainer.add(empty);
      layers[key] = empty;
    }
  }

  // Collect PBR materials and build CAD edge overlays for the scroll morph
  const shadedMaterials: THREE.Material[] = [];
  const edgeLinesByLayer = new Map<CameraLayerId, THREE.LineSegments[]>();
  const allEdgeLines: THREE.LineSegments[] = [];

  const lineMatNormal = new THREE.LineBasicMaterial({
    color: 0x1c1b18,
    transparent: true,
    opacity: 0,
  });
  const lineMatAccent = new THREE.LineBasicMaterial({
    color: 0xc83349,
    transparent: true,
    opacity: 0,
  });

  for (const key of layerKeys) {
    const group = layers[key];
    const calloutId = LAYER_CALLOUT_MAP[key];
    group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      // Ensure PBR materials support transparency for smooth shaded -> CAD morph
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && !shadedMaterials.includes(m)) {
          m.transparent = true;
          m.opacity = 1;
          shadedMaterials.push(m);
        }
      }

      // Add crisp CAD edge lines on major structural meshes (skip tiny text meshes)
      if (!child.name.startsWith('Text_')) {
        const edgesGeom = new THREE.EdgesGeometry(child.geometry, 28);
        const edgeMat = (calloutId === 'cam-aperture' ? lineMatAccent : lineMatNormal).clone();
        const edges = new THREE.LineSegments(edgesGeom, edgeMat);
        edges.renderOrder = 2;
        child.add(edges);
        allEdgeLines.push(edges);
        if (calloutId) {
          const list = edgeLinesByLayer.get(calloutId) ?? [];
          list.push(edges);
          edgeLinesByLayer.set(calloutId, list);
        }
      }
    });
  }

  let currentLineRatio = 0;

  const setMorphProgress = (lineRatio: number) => {
    currentLineRatio = Math.min(1, Math.max(0, lineRatio));
    const shadedOpacity = Math.max(0, 1 - currentLineRatio * 1.15);
    for (const m of shadedMaterials) {
      m.opacity = shadedOpacity;
      m.depthWrite = shadedOpacity > 0.15;
      m.visible = shadedOpacity > 0.02;
    }
    for (const line of allEdgeLines) {
      const mat = line.material as THREE.LineBasicMaterial;
      mat.opacity = currentLineRatio * 0.85;
      line.visible = currentLineRatio > 0.02;
    }
  };

  const setHighlight = (layerId: CameraLayerId | null) => {
    for (const [id, lines] of edgeLinesByLayer.entries()) {
      const isHighlighted = layerId !== null && id === layerId;
      for (const line of lines) {
        const mat = line.material as THREE.LineBasicMaterial;
        mat.color.setHex(isHighlighted ? 0xc83349 : id === 'cam-aperture' ? 0xc83349 : 0x1c1b18);
        mat.opacity = isHighlighted
          ? Math.max(0.95, currentLineRatio)
          : currentLineRatio * (layerId ? 0.35 : 0.85);
      }
    }
  };

  const dispose = () => {
    for (const line of allEdgeLines) {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    }
    gltf.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  };

  return {
    root,
    layers,
    irisBlades: [],
    setMorphProgress,
    setHighlight,
    dispose,
  };
}
