import * as THREE from 'three';
import type { CameraLayerId } from '../../data/cameraParts';

export interface Poliphemus3DHandles {
  root: THREE.Group;
  layers: {
    rearBack: THREE.Group;
    leftModule: THREE.Group;
    rightModule: THREE.Group;
    chassis: THREE.Group;
    evfModule: THREE.Group;
    topControls: THREE.Group;
    frontGrip: THREE.Group;
    mirrorShutter: THREE.Group;
    throatCollar: THREE.Group;
    rearLensRing: THREE.Group;
    apertureBarrel: THREE.Group;
    irisDiaphragm: THREE.Group;
    focusBarrel: THREE.Group;
    frontGlass: THREE.Group;
  };
  irisBlades: THREE.Group[];
  setMorphProgress: (lineRatio: number) => void;
  setHighlight: (layerId: CameraLayerId | null) => void;
  dispose: () => void;
}

function createZLatheGeometry(points: Array<[number, number]>, segments = 52): THREE.BufferGeometry {
  const vecs = points.map(([r, z]) => new THREE.Vector2(r, z));
  const geom = new THREE.LatheGeometry(vecs, segments);
  geom.rotateX(Math.PI / 2);
  return geom;
}

export function buildPoliphemusCamera3D(): Poliphemus3DHandles {
  const root = new THREE.Group();

  // Studio Shaded Materials (Dark Charcoal + Satin Slate + Burgundy/Maroon Grip & Accents)
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x26262e,
    roughness: 0.45,
    metalness: 0.25,
    transparent: true,
    opacity: 1,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x131318,
    roughness: 0.55,
    metalness: 0.35,
    transparent: true,
    opacity: 1,
  });

  const satinSilverMat = new THREE.MeshStandardMaterial({
    color: 0x8e8a84,
    roughness: 0.32,
    metalness: 0.65,
    transparent: true,
    opacity: 1,
  });

  const burgundyMat = new THREE.MeshStandardMaterial({
    color: 0x8b1e2d,
    roughness: 0.38,
    metalness: 0.2,
    transparent: true,
    opacity: 1,
  });

  const brightRedMat = new THREE.MeshStandardMaterial({
    color: 0xc83349,
    roughness: 0.3,
    metalness: 0.15,
    transparent: true,
    opacity: 1,
  });

  // CAD Hidden-Line Occluder (fades in as shaded surfaces fade out)
  const occluderMat = new THREE.MeshBasicMaterial({
    color: 0x09090b,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 1.5,
    transparent: true,
    opacity: 0,
  });

  // CAD Line-Art Materials
  const primaryLineMat = new THREE.LineBasicMaterial({
    color: 0xf2efe9,
    transparent: true,
    opacity: 0.18,
  });

  const secondaryLineMat = new THREE.LineBasicMaterial({
    color: 0x858079,
    transparent: true,
    opacity: 0.14,
  });

  const accentLineMat = new THREE.LineBasicMaterial({
    color: 0xc83349,
    transparent: true,
    opacity: 0.4,
  });

  const highlightLineMat = new THREE.LineBasicMaterial({
    color: 0xc83349,
    transparent: true,
    opacity: 1,
  });

  const shadedMats = [bodyMat, darkTrimMat, satinSilverMat, burgundyMat, brightRedMat];

  const groupMap: Record<CameraLayerId, THREE.Group[]> = {
    'cam-backplate': [],
    'cam-body': [],
    'cam-topdeck': [],
    'cam-shutter': [],
    'cam-mount': [],
    'cam-aperture': [],
    'cam-front-lens': [],
  };

  const tagGroup = (id: CameraLayerId, g: THREE.Group) => {
    groupMap[id].push(g);
    return g;
  };

  /**
   * Builds a dual-mode part:
   * - Shaded studio surface mesh (visible at 0% scroll)
   * - Dark occluder mesh + crisp EdgesGeometry wireframe (morphs in on scroll)
   */
  const createMorphPart = (
    geometry: THREE.BufferGeometry,
    shadedMat: THREE.MeshStandardMaterial,
    lineMat: THREE.LineBasicMaterial,
    thresholdAngle = 18,
    useOccluder = true
  ): THREE.Group => {
    const grp = new THREE.Group();

    const shadedMesh = new THREE.Mesh(geometry, shadedMat);
    grp.add(shadedMesh);

    if (useOccluder) {
      const occMesh = new THREE.Mesh(geometry, occluderMat);
      grp.add(occMesh);
    }

    const edges = new THREE.EdgesGeometry(geometry, thresholdAngle);
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.userData.baseMaterial = lineMat;
    grp.add(lines);

    return grp;
  };

  // =========================================================================
  // 1. MODULAR REAR DIGITAL BACK (102MP Sensor Module) — #cam-backplate
  // =========================================================================
  const rearBack = tagGroup('cam-backplate', new THREE.Group());
  {
    const backShell = createMorphPart(new THREE.BoxGeometry(3.25, 1.84, 0.24), bodyMat, primaryLineMat);
    backShell.position.set(0, 0, -0.78);
    rearBack.add(backShell);

    const screenRecess = createMorphPart(new THREE.BoxGeometry(2.1, 1.35, 0.06), darkTrimMat, secondaryLineMat);
    screenRecess.position.set(0.08, -0.05, -0.89);
    rearBack.add(screenRecess);

    // 44x33mm Medium Format Sensor Gate (burgundy highlight)
    const sensorGate = createMorphPart(new THREE.BoxGeometry(1.68, 1.24, 0.04), burgundyMat, accentLineMat, 15, false);
    sensorGate.position.set(0, 0, -0.64);
    rearBack.add(sensorGate);

    // Side latch rails
    [-1.56, 1.56].forEach((xPos) => {
      const rail = createMorphPart(new THREE.BoxGeometry(0.12, 1.5, 0.16), darkTrimMat, secondaryLineMat);
      rail.position.set(xPos, 0, -0.72);
      rearBack.add(rail);
    });
  }
  root.add(rearBack);

  // =========================================================================
  // 2. LEFT & RIGHT MODULAR SIDE BLOCKS (Poliphemus MKII silhouette)
  // =========================================================================
  const leftModule = tagGroup('cam-body', new THREE.Group());
  {
    const block = createMorphPart(new THREE.BoxGeometry(0.46, 1.55, 0.88), bodyMat, primaryLineMat);
    block.position.set(-1.92, 0, -0.15);
    leftModule.add(block);

    const lug = createMorphPart(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12), darkTrimMat, accentLineMat);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(-2.18, 0.35, -0.15);
    leftModule.add(lug);
  }
  root.add(leftModule);

  const rightModule = tagGroup('cam-body', new THREE.Group());
  {
    const block = createMorphPart(new THREE.BoxGeometry(0.38, 1.48, 0.84), bodyMat, primaryLineMat);
    block.position.set(1.88, 0, -0.15);
    rightModule.add(block);

    const lug = createMorphPart(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12), darkTrimMat, accentLineMat);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(2.12, 0.35, -0.15);
    rightModule.add(lug);
  }
  root.add(rightModule);

  // =========================================================================
  // 3. MAIN MODULAR BODY CHASSIS (#cam-body)
  // =========================================================================
  const chassis = tagGroup('cam-body', new THREE.Group());
  {
    const mainBlock = createMorphPart(new THREE.BoxGeometry(3.36, 1.88, 1.02), bodyMat, primaryLineMat);
    mainBlock.position.set(0, 0, -0.14);
    chassis.add(mainBlock);

    // Chamfered modular vertical ribs on front face
    [-1.25, 1.25].forEach((xOff) => {
      const rib = createMorphPart(new THREE.BoxGeometry(0.45, 1.72, 0.08), darkTrimMat, secondaryLineMat);
      rib.position.set(xOff, 0, 0.39);
      chassis.add(rib);
    });

    // Bottom baseplate
    const base = createMorphPart(new THREE.BoxGeometry(3.4, 0.14, 1.08), darkTrimMat, secondaryLineMat);
    base.position.set(0, -1.0, -0.14);
    chassis.add(base);
  }
  root.add(chassis);

  // =========================================================================
  // 4. SCULPTED ERGONOMIC FRONT GRIP MODULE (Poliphemus wooden/burgundy grip!)
  // =========================================================================
  const frontGrip = tagGroup('cam-body', new THREE.Group());
  {
    // Forward-jutting sculpted grip block on left-front (matching top-down Poliphemus MKII)
    const gripBody = createMorphPart(new THREE.BoxGeometry(0.68, 1.42, 0.72), burgundyMat, accentLineMat);
    gripBody.position.set(-1.32, -0.08, 0.68);
    frontGrip.add(gripBody);

    // Top white/silver shutter release ring + dark center button
    const shutterCollar = createMorphPart(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 22), satinSilverMat, primaryLineMat);
    shutterCollar.position.set(-1.32, 0.68, 0.72);
    frontGrip.add(shutterCollar);

    const shutterPin = createMorphPart(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 18), darkTrimMat, accentLineMat);
    shutterPin.position.set(-1.32, 0.72, 0.72);
    frontGrip.add(shutterPin);

    // Two signature indicator dots on top of grip (visible in top-down hero!)
    [-1.44, -1.2].forEach((xDot) => {
      const dot = createMorphPart(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 14), brightRedMat, accentLineMat);
      dot.position.set(xDot, 0.66, 0.92);
      frontGrip.add(dot);
    });
  }
  root.add(frontGrip);

  // =========================================================================
  // 5. TOP CONTROLS, HOT-SHOE & KNURLED DIAL (#cam-topdeck)
  // =========================================================================
  const topControls = tagGroup('cam-topdeck', new THREE.Group());
  {
    // Stepped top deck plate
    const plate = createMorphPart(new THREE.BoxGeometry(3.32, 0.18, 0.98), bodyMat, primaryLineMat);
    plate.position.set(0, 1.02, -0.14);
    topControls.add(plate);

    // Left knurled mode/ISO dial
    const modeDial = createMorphPart(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 24), darkTrimMat, primaryLineMat);
    modeDial.position.set(-0.98, 1.18, -0.12);
    topControls.add(modeDial);

    // Center dark hot-shoe mount
    const hotShoe = createMorphPart(new THREE.BoxGeometry(0.46, 0.1, 0.44), darkTrimMat, accentLineMat);
    hotShoe.position.set(-0.22, 1.15, -0.12);
    topControls.add(hotShoe);

    // Modular stepped top-right sync blocks (signature Poliphemus MKII silhouette)
    const stepBlock = createMorphPart(new THREE.BoxGeometry(0.66, 0.24, 0.78), bodyMat, primaryLineMat);
    stepBlock.position.set(0.92, 1.16, -0.12);
    topControls.add(stepBlock);
  }
  root.add(topControls);

  // =========================================================================
  // 6. ELECTRONIC VIEWFINDER / EVF MODULE (#cam-topdeck)
  // =========================================================================
  const evfModule = tagGroup('cam-topdeck', new THREE.Group());
  {
    const evfHousing = createMorphPart(new THREE.BoxGeometry(0.76, 0.42, 0.92), bodyMat, primaryLineMat);
    evfHousing.position.set(0.68, 1.38, -0.22);
    evfModule.add(evfHousing);

    // Dark rubberized eyecup protruding at rear
    const eyecup = createMorphPart(new THREE.BoxGeometry(0.56, 0.34, 0.32), darkTrimMat, accentLineMat);
    eyecup.position.set(0.68, 1.38, -0.78);
    evfModule.add(eyecup);
  }
  root.add(evfModule);

  // =========================================================================
  // 7. INTERNAL MIRROR BOX & FOCAL-PLANE SHUTTER (#cam-shutter)
  // =========================================================================
  const mirrorShutter = tagGroup('cam-shutter', new THREE.Group());
  {
    const chamber = createMorphPart(new THREE.BoxGeometry(1.5, 1.24, 0.65), darkTrimMat, secondaryLineMat, 18, false);
    chamber.position.set(0, 0, 0.14);
    mirrorShutter.add(chamber);

    const reflexMirror = createMorphPart(new THREE.BoxGeometry(1.22, 0.98, 0.03), burgundyMat, accentLineMat, 15);
    reflexMirror.rotation.x = -Math.PI / 4;
    reflexMirror.position.set(0, -0.02, 0.22);
    mirrorShutter.add(reflexMirror);
  }
  root.add(mirrorShutter);

  // =========================================================================
  // 8. TAPERED CONICAL THROAT COLLAR (#cam-mount — Poliphemus flared mount!)
  // =========================================================================
  const throatCollar = tagGroup('cam-mount', new THREE.Group());
  {
    const collarGeom = createZLatheGeometry(
      [
        [0.88, 0.0],
        [1.12, 0.0],
        [1.36, 0.36],
        [1.36, 0.56],
        [1.06, 0.56],
        [0.88, 0.24],
        [0.88, 0.0],
      ],
      56
    );
    const collar = createMorphPart(collarGeom, darkTrimMat, primaryLineMat, 20);
    collar.position.set(0, 0, 0.42);
    throatCollar.add(collar);

    // 48 fine ribs on throat collar
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI * 2) / 48;
      const rib = createMorphPart(new THREE.BoxGeometry(0.024, 0.024, 0.18), darkTrimMat, secondaryLineMat, 25, false);
      rib.position.set(Math.cos(a) * 1.37, Math.sin(a) * 1.37, 0.88);
      rib.rotation.z = a;
      throatCollar.add(rib);
    }
  }
  root.add(throatCollar);

  // =========================================================================
  // 9. REAR LENS RING WITH BURGUNDY BADGE & SWITCH (#cam-mount)
  // =========================================================================
  const rearLensRing = tagGroup('cam-mount', new THREE.Group());
  {
    const ringGeom = createZLatheGeometry(
      [
        [1.04, 0.0],
        [1.34, 0.0],
        [1.34, 0.42],
        [1.04, 0.42],
        [1.04, 0.0],
      ],
      56
    );
    const ring = createMorphPart(ringGeom, bodyMat, primaryLineMat, 20);
    ring.position.set(0, 0, 0.98);
    rearLensRing.add(ring);

    // Signature top-mounted burgundy/red nameplate bar (matching Poliphemus red badge!)
    const redPlate = createMorphPart(new THREE.BoxGeometry(0.76, 0.06, 0.18), brightRedMat, accentLineMat);
    redPlate.position.set(0.42, 1.34, 1.18);
    rearLensRing.add(redPlate);

    // AF/MF toggle switch on top-left of lens barrel
    const switchBox = createMorphPart(new THREE.BoxGeometry(0.28, 0.08, 0.18), darkTrimMat, primaryLineMat);
    switchBox.position.set(-0.52, 1.34, 1.18);
    rearLensRing.add(switchBox);
  }
  root.add(rearLensRing);

  // =========================================================================
  // 10. KNURLED APERTURE CONTROL RING (#cam-aperture)
  // =========================================================================
  const apertureBarrel = tagGroup('cam-aperture', new THREE.Group());
  {
    const barrelGeom = createZLatheGeometry(
      [
        [1.02, 0.0],
        [1.38, 0.0],
        [1.38, 0.28],
        [1.02, 0.28],
        [1.02, 0.0],
      ],
      56
    );
    const barrel = createMorphPart(barrelGeom, darkTrimMat, primaryLineMat, 18);
    barrel.position.set(0, 0, 1.42);
    apertureBarrel.add(barrel);

    // Raised grip lugs around aperture ring
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      const grip = createMorphPart(new THREE.BoxGeometry(0.03, 0.03, 0.24), satinSilverMat, secondaryLineMat, 25, false);
      grip.position.set(Math.cos(a) * 1.39, Math.sin(a) * 1.39, 1.56);
      grip.rotation.z = a;
      apertureBarrel.add(grip);
    }
  }
  root.add(apertureBarrel);

  // =========================================================================
  // 11. 8-BLADE MECHANICAL IRIS DIAPHRAGM (#cam-aperture)
  // =========================================================================
  const irisDiaphragm = tagGroup('cam-aperture', new THREE.Group());
  const irisBlades: THREE.Group[] = [];
  {
    const ringGeom = createZLatheGeometry(
      [
        [0.92, -0.04],
        [1.24, -0.04],
        [1.24, 0.08],
        [0.92, 0.08],
        [0.92, -0.04],
      ],
      48
    );
    const ring = createMorphPart(ringGeom, darkTrimMat, accentLineMat, 20);
    ring.position.set(0, 0, 1.72);
    irisDiaphragm.add(ring);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(0.45, 0.18, 0.78, -0.26);
    bladeShape.lineTo(0.32, -0.46);
    bladeShape.quadraticCurveTo(0.08, -0.24, 0, 0);

    const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.02, bevelEnabled: false });

    const irisCenter = new THREE.Group();
    irisCenter.position.set(0, 0, 1.74);
    for (let i = 0; i < 8; i++) {
      const holder = new THREE.Group();
      holder.rotation.z = (i * Math.PI * 2) / 8;

      const pivot = new THREE.Group();
      pivot.position.set(0, 0.9, i * 0.002);

      const blade = createMorphPart(
        bladeGeom,
        i % 2 === 0 ? darkTrimMat : burgundyMat,
        i % 2 === 0 ? primaryLineMat : accentLineMat,
        18
      );
      pivot.add(blade);

      holder.add(pivot);
      irisCenter.add(holder);
      irisBlades.push(pivot);
    }
    irisDiaphragm.add(irisCenter);
  }
  root.add(irisDiaphragm);

  // =========================================================================
  // 12. DISTANCE SCALE & FOCUS BARREL (#cam-front-lens)
  // =========================================================================
  const focusBarrel = tagGroup('cam-front-lens', new THREE.Group());
  {
    const barrelGeom = createZLatheGeometry(
      [
        [1.04, 0.0],
        [1.32, 0.0],
        [1.32, 0.44],
        [1.04, 0.44],
        [1.04, 0.0],
      ],
      56
    );
    const barrel = createMorphPart(barrelGeom, bodyMat, primaryLineMat, 20);
    barrel.position.set(0, 0, 1.82);
    focusBarrel.add(barrel);

    // Distance window recess on top of barrel
    const scaleWin = createMorphPart(new THREE.BoxGeometry(0.74, 0.06, 0.24), darkTrimMat, accentLineMat);
    scaleWin.position.set(0, 1.32, 2.04);
    focusBarrel.add(scaleWin);

    // Burgundy optical pinstripe
    const redRing = createMorphPart(new THREE.TorusGeometry(1.33, 0.016, 8, 56), brightRedMat, accentLineMat, 25, false);
    redRing.position.set(0, 0, 2.24);
    focusBarrel.add(redRing);
  }
  root.add(focusBarrel);

  // =========================================================================
  // 13. FRONT ASPHERICAL GLASS ELEMENT & BEZEL (#cam-front-lens)
  // =========================================================================
  const frontGlass = tagGroup('cam-front-lens', new THREE.Group());
  {
    const bezelGeom = createZLatheGeometry(
      [
        [1.06, 0.0],
        [1.26, 0.0],
        [1.26, 0.22],
        [1.1, 0.22],
        [1.06, 0.08],
        [1.06, 0.0],
      ],
      56
    );
    const bezel = createMorphPart(bezelGeom, bodyMat, primaryLineMat, 20);
    bezel.position.set(0, 0, 2.28);
    frontGlass.add(bezel);

    // Front multi-coated convex lens dome
    const domeGeom = createZLatheGeometry(
      [
        [0.0, 0.18],
        [0.55, 0.12],
        [1.04, 0.0],
        [0.55, -0.05],
        [0.0, -0.06],
      ],
      44
    );
    const dome = createMorphPart(domeGeom, darkTrimMat, accentLineMat, 24, false);
    dome.position.set(0, 0, 2.34);
    frontGlass.add(dome);
  }
  root.add(frontGlass);

  // Morph smoothly between Shaded Studio Camera (0.0) and Technical CAD Line Art (1.0)
  const setMorphProgress = (lineRatio: number) => {
    const clamped = Math.max(0, Math.min(1, lineRatio));
    const shadedOp = Math.max(0, 1 - clamped * 1.25);
    const occluderOp = Math.min(1, clamped * 1.35);

    shadedMats.forEach((m) => {
      m.opacity = shadedOp;
      m.visible = shadedOp > 0.01;
    });

    occluderMat.opacity = occluderOp;
    occluderMat.visible = occluderOp > 0.01;

    primaryLineMat.opacity = 0.16 + clamped * 0.78;
    secondaryLineMat.opacity = 0.1 + clamped * 0.54;
    accentLineMat.opacity = 0.35 + clamped * 0.65;
  };

  const setHighlight = (layerId: CameraLayerId | null) => {
    (Object.keys(groupMap) as CameraLayerId[]).forEach((key) => {
      const isHighlighted = layerId === key;
      groupMap[key].forEach((grp) => {
        grp.traverse((obj) => {
          if (obj instanceof THREE.LineSegments && obj.userData.baseMaterial) {
            obj.material = isHighlighted ? highlightLineMat : obj.userData.baseMaterial;
          }
        });
      });
    });
  };

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
      }
    });
    shadedMats.forEach((m) => m.dispose());
    occluderMat.dispose();
    primaryLineMat.dispose();
    secondaryLineMat.dispose();
    accentLineMat.dispose();
    highlightLineMat.dispose();
  };

  return {
    root,
    layers: {
      rearBack,
      leftModule,
      rightModule,
      chassis,
      evfModule,
      topControls,
      frontGrip,
      mirrorShutter,
      throatCollar,
      rearLensRing,
      apertureBarrel,
      irisDiaphragm,
      focusBarrel,
      frontGlass,
    },
    irisBlades,
    setMorphProgress,
    setHighlight,
    dispose,
  };
}
