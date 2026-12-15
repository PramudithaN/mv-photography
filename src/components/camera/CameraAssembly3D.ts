import * as THREE from 'three';
import type { CameraLayerId } from '../../data/cameraParts';

export interface Camera3DHandles {
  root: THREE.Group;
  layers: {
    backplate: THREE.Group;
    filmSpool: THREE.Group;
    chassis: THREE.Group;
    mirrorShutter: THREE.Group;
    topDeck: THREE.Group;
    pentaprism: THREE.Group;
    mountRing: THREE.Group;
    contactsRing: THREE.Group;
    focusBarrel: THREE.Group;
    spacerRing: THREE.Group;
    apertureUnit: THREE.Group;
    focusGroup: THREE.Group;
    element02: THREE.Group;
    frontElement: THREE.Group;
  };
  irisBlades: THREE.Group[];
  setHighlight: (layerId: CameraLayerId | null) => void;
  dispose: () => void;
}

interface ThemeColors {
  bg: number;
  linePrimary: number;
  lineSecondary: number;
  accentBright: number;
  accentPrimary: number;
}

function readThemeColors(): ThemeColors {
  const styles = getComputedStyle(document.documentElement);
  const parseHex = (val: string, fallback: number) => {
    const trimmed = val.trim();
    if (trimmed.startsWith('#')) {
      return new THREE.Color(trimmed).getHex();
    }
    return fallback;
  };

  return {
    bg: parseHex(styles.getPropertyValue('--bg-primary'), 0x09090b),
    linePrimary: 0xf2efe9,
    lineSecondary: 0x6f6b65,
    accentBright: parseHex(styles.getPropertyValue('--accent-bright'), 0xc83349),
    accentPrimary: parseHex(styles.getPropertyValue('--accent-primary'), 0x8b1e2d),
  };
}

/**
 * Builds a single CAD hidden-line part:
 * - Solid dark charcoal occluder mesh with polygonOffset so rear edges are hidden cleanly
 * - Crisp EdgesGeometry wireframe lines on top
 */
function createCadMesh(
  geometry: THREE.BufferGeometry,
  edgeMat: THREE.LineBasicMaterial,
  occluderMat: THREE.MeshBasicMaterial,
  thresholdAngle = 18,
  occlude = true
): THREE.Group {
  const group = new THREE.Group();
  if (occlude) {
    const mesh = new THREE.Mesh(geometry, occluderMat);
    group.add(mesh);
  }
  const edges = new THREE.EdgesGeometry(geometry, thresholdAngle);
  const lines = new THREE.LineSegments(edges, edgeMat);
  lines.userData.baseMaterial = edgeMat;
  group.add(lines);
  return group;
}

/**
 * Creates a machined ring/tube profile using LatheGeometry oriented along Z axis.
 */
function createZLatheGeometry(points: Array<[number, number]>, segments = 48): THREE.BufferGeometry {
  const vecs = points.map(([r, z]) => new THREE.Vector2(r, z));
  const geom = new THREE.LatheGeometry(vecs, segments);
  geom.rotateX(Math.PI / 2); // Align Lathe Y axis -> Z optical axis
  return geom;
}

export function buildCameraAssembly3D(): Camera3DHandles {
  const colors = readThemeColors();

  const occluderMat = new THREE.MeshBasicMaterial({
    color: colors.bg,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 1.5,
  });

  const primaryLineMat = new THREE.LineBasicMaterial({
    color: colors.linePrimary,
    transparent: true,
    opacity: 0.9,
  });

  const secondaryLineMat = new THREE.LineBasicMaterial({
    color: colors.lineSecondary,
    transparent: true,
    opacity: 0.65,
  });

  const accentLineMat = new THREE.LineBasicMaterial({
    color: colors.accentBright,
    transparent: true,
    opacity: 0.96,
  });

  const glassLineMat = new THREE.LineBasicMaterial({
    color: colors.linePrimary,
    transparent: true,
    opacity: 0.42,
  });

  const highlightMat = new THREE.LineBasicMaterial({
    color: colors.accentBright,
    transparent: true,
    opacity: 1,
  });

  const root = new THREE.Group();

  // Map each interactive discipline group to its Three.js sub-groups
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

  // =========================================================================
  // 1. REAR FILM BACKPLATE (#cam-backplate)
  // =========================================================================
  const backplate = tagGroup('cam-backplate', new THREE.Group());
  {
    const door = createCadMesh(new THREE.BoxGeometry(3.35, 1.88, 0.14), primaryLineMat, occluderMat, 18);
    door.position.set(0, 0, -0.78);
    backplate.add(door);

    // Pressure plate recess
    const plate = createCadMesh(new THREE.BoxGeometry(2.15, 1.38, 0.06), secondaryLineMat, occluderMat, 18);
    plate.position.set(0.05, 0, -0.69);
    backplate.add(plate);

    // 36x24mm Full-Frame Film Gate (Burgundy highlight)
    const gate = createCadMesh(new THREE.BoxGeometry(1.55, 1.04, 0.03), accentLineMat, occluderMat, 15, false);
    gate.position.set(0, 0, -0.65);
    backplate.add(gate);

    // Hinged left spine barrel
    const hinge = createCadMesh(new THREE.CylinderGeometry(0.065, 0.065, 1.88, 12), primaryLineMat, occluderMat, 24);
    hinge.position.set(-1.68, 0, -0.78);
    backplate.add(hinge);

    // Rear eyepiece bezel cutout
    const finderBezel = createCadMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 20), primaryLineMat, occluderMat, 22);
    finderBezel.rotation.x = Math.PI / 2;
    finderBezel.position.set(0, 0.78, -0.79);
    backplate.add(finderBezel);
  }
  root.add(backplate);

  // =========================================================================
  // 2. FILM TAKE-UP SPOOL & SPROCKET SHAFT (Nikon F reference)
  // =========================================================================
  const filmSpool = tagGroup('cam-backplate', new THREE.Group());
  {
    const core = createCadMesh(new THREE.CylinderGeometry(0.22, 0.22, 1.38, 18), primaryLineMat, occluderMat, 24);
    core.position.set(-1.26, -0.02, -0.34);
    filmSpool.add(core);

    // Top & bottom spool flanges
    [-0.64, 0.64].forEach((yOff) => {
      const flange = createCadMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 22), accentLineMat, occluderMat, 20);
      flange.position.set(-1.26, yOff, -0.34);
      filmSpool.add(flange);
    });

    // Sprocket roller next to spool
    const roller = createCadMesh(new THREE.CylinderGeometry(0.11, 0.11, 1.35, 14), secondaryLineMat, occluderMat, 24);
    roller.position.set(-0.88, -0.02, -0.45);
    filmSpool.add(roller);
  }
  root.add(filmSpool);

  // =========================================================================
  // 3. MAIN DIE-CAST SLR CHASSIS (#cam-body)
  // =========================================================================
  const chassis = tagGroup('cam-body', new THREE.Group());
  {
    // Main machined body block
    const mainBlock = createCadMesh(new THREE.BoxGeometry(3.38, 1.92, 1.05), primaryLineMat, occluderMat, 18);
    mainBlock.position.set(0, 0, -0.14);
    chassis.add(mainBlock);

    // Leatherette front panels (left & right of lens mount)
    const leftGrip = createCadMesh(new THREE.BoxGeometry(0.74, 1.46, 0.08), secondaryLineMat, occluderMat, 18);
    leftGrip.position.set(-1.26, -0.04, 0.41);
    chassis.add(leftGrip);

    // Sculpted ergonomic right-hand grip
    const rightGrip = createCadMesh(new THREE.CylinderGeometry(0.26, 0.26, 1.56, 16), primaryLineMat, occluderMat, 20);
    rightGrip.position.set(1.38, -0.04, 0.44);
    chassis.add(rightGrip);

    // Front Burgundy Studio Dot Badge
    const redDot = createCadMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 20), accentLineMat, occluderMat, 20, false);
    redDot.rotation.x = Math.PI / 2;
    redDot.position.set(1.06, 0.56, 0.41);
    chassis.add(redDot);

    // Self-timer lever & button on front plate
    const timerArm = createCadMesh(new THREE.BoxGeometry(0.08, 0.44, 0.06), primaryLineMat, occluderMat, 18);
    timerArm.position.set(1.04, -0.14, 0.43);
    timerArm.rotation.z = -0.16;
    chassis.add(timerArm);

    // Left & Right strap lugs
    [-1.74, 1.74].forEach((xPos) => {
      const lug = createCadMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 12), primaryLineMat, occluderMat, 22);
      lug.rotation.z = Math.PI / 2;
      lug.position.set(xPos, 0.56, 0.05);
      chassis.add(lug);
    });

    // Bottom baseplate rim
    const basePlate = createCadMesh(new THREE.BoxGeometry(3.4, 0.12, 1.08), secondaryLineMat, occluderMat, 18);
    basePlate.position.set(0, -1.0, -0.14);
    chassis.add(basePlate);
  }
  root.add(chassis);

  // =========================================================================
  // 4. MIRROR BOX & FOCAL-PLANE SHUTTER (#cam-shutter)
  // =========================================================================
  const mirrorShutter = tagGroup('cam-shutter', new THREE.Group());
  {
    // Mirror chamber housing
    const box = createCadMesh(new THREE.BoxGeometry(1.42, 1.18, 0.68), secondaryLineMat, occluderMat, 18, false);
    box.position.set(0, 0, 0.14);
    mirrorShutter.add(box);

    // 45-degree reflex mirror plate
    const mirror = createCadMesh(new THREE.BoxGeometry(1.18, 0.96, 0.03), accentLineMat, occluderMat, 15);
    mirror.rotation.x = -Math.PI / 4;
    mirror.position.set(0, -0.04, 0.22);
    mirrorShutter.add(mirror);

    // Vertical titanium shutter curtain rollers (left & right)
    [-0.78, 0.78].forEach((xOff) => {
      const roller = createCadMesh(new THREE.CylinderGeometry(0.065, 0.065, 1.08, 12), primaryLineMat, occluderMat, 24);
      roller.position.set(xOff, 0, -0.26);
      mirrorShutter.add(roller);
    });

    // Shutter curtain slats
    for (let i = -2; i <= 2; i++) {
      const slat = createCadMesh(new THREE.BoxGeometry(1.36, 0.16, 0.015), secondaryLineMat, occluderMat, 18, false);
      slat.position.set(0, i * 0.2, -0.26);
      mirrorShutter.add(slat);
    }
  }
  root.add(mirrorShutter);

  // =========================================================================
  // 5. MECHANICAL TOP DECK & KNURLED DIALS (#cam-topdeck)
  // =========================================================================
  const topDeck = tagGroup('cam-topdeck', new THREE.Group());
  {
    const deckPlate = createCadMesh(new THREE.BoxGeometry(3.38, 0.22, 1.04), primaryLineMat, occluderMat, 18);
    deckPlate.position.set(0, 1.07, -0.14);
    topDeck.add(deckPlate);

    // Left: Rewind Knob + Crank
    const rewindKnob = createCadMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 24), primaryLineMat, occluderMat, 22);
    rewindKnob.position.set(-1.18, 1.29, -0.14);
    topDeck.add(rewindKnob);

    const crank = createCadMesh(new THREE.BoxGeometry(0.32, 0.05, 0.07), accentLineMat, occluderMat, 18);
    crank.position.set(-1.08, 1.42, -0.14);
    topDeck.add(crank);

    // Right: Knurled Shutter Speed / ASA Dial (32 radial teeth)
    const speedDial = createCadMesh(new THREE.CylinderGeometry(0.31, 0.31, 0.24, 32), primaryLineMat, occluderMat, 16);
    speedDial.position.set(0.84, 1.3, -0.08);
    topDeck.add(speedDial);

    // Film Advance Lever
    const advanceBase = createCadMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 20), primaryLineMat, occluderMat, 22);
    advanceBase.position.set(1.34, 1.26, -0.2);
    topDeck.add(advanceBase);

    const advanceArm = createCadMesh(new THREE.BoxGeometry(0.56, 0.06, 0.12), primaryLineMat, occluderMat, 18);
    advanceArm.position.set(1.48, 1.32, -0.42);
    advanceArm.rotation.y = 0.55;
    topDeck.add(advanceArm);

    // Glowing Burgundy Shutter Release Button & Collar
    const shutterCollar = createCadMesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 20), primaryLineMat, occluderMat, 20);
    shutterCollar.position.set(1.34, 1.28, 0.16);
    topDeck.add(shutterCollar);

    const shutterBtn = createCadMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 20), accentLineMat, occluderMat, 18);
    shutterBtn.position.set(1.34, 1.37, 0.16);
    topDeck.add(shutterBtn);
  }
  root.add(topDeck);

  // =========================================================================
  // 6. PENTAPRISM VIEWFINDER HOUSING (#cam-topdeck)
  // =========================================================================
  const pentaprism = tagGroup('cam-topdeck', new THREE.Group());
  {
    const prismShape = new THREE.Shape();
    prismShape.moveTo(-0.58, 0);
    prismShape.lineTo(0.58, 0);
    prismShape.lineTo(0.42, 0.52);
    prismShape.lineTo(0.0, 0.72);
    prismShape.lineTo(-0.42, 0.52);
    prismShape.closePath();

    const prismGeom = new THREE.ExtrudeGeometry(prismShape, {
      depth: 0.96,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    prismGeom.translate(0, 0, -0.48);

    const prismMesh = createCadMesh(prismGeom, primaryLineMat, occluderMat, 16);
    prismMesh.position.set(0, 1.18, -0.14);
    pentaprism.add(prismMesh);

    // Hot-shoe rail bracket on prism crown
    const hotShoe = createCadMesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), accentLineMat, occluderMat, 18);
    hotShoe.position.set(0, 1.94, -0.14);
    pentaprism.add(hotShoe);

    // Front prism nameplate bevel
    const badgePlate = createCadMesh(new THREE.BoxGeometry(0.64, 0.2, 0.04), secondaryLineMat, occluderMat, 18);
    badgePlate.position.set(0, 1.46, 0.38);
    pentaprism.add(badgePlate);
  }
  root.add(pentaprism);

  // =========================================================================
  // 7. BAYONET LENS MOUNT FLANGE (#cam-mount)
  // =========================================================================
  const mountRing = tagGroup('cam-mount', new THREE.Group());
  {
    const flangeGeom = createZLatheGeometry(
      [
        [0.68, -0.06],
        [0.98, -0.06],
        [0.98, 0.08],
        [0.86, 0.08],
        [0.86, 0.14],
        [0.68, 0.14],
        [0.68, -0.06],
      ],
      48
    );
    const flange = createCadMesh(flangeGeom, primaryLineMat, occluderMat, 22);
    flange.position.set(0, -0.02, 0.48);
    mountRing.add(flange);

    // 6 perimeter mounting screws
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + 0.3;
      const screw = createCadMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 10), secondaryLineMat, occluderMat, 20);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9 - 0.02, 0.56);
      mountRing.add(screw);
    }

    // Burgundy bayonet index dot
    const indexDot = createCadMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 14), accentLineMat, occluderMat, 18, false);
    indexDot.rotation.x = Math.PI / 2;
    indexDot.position.set(0, 0.9, 0.57);
    mountRing.add(indexDot);
  }
  root.add(mountRing);

  // =========================================================================
  // 8. ELECTRONIC CONTACTS RING (Image 1 reference)
  // =========================================================================
  const contactsRing = tagGroup('cam-mount', new THREE.Group());
  {
    const ringGeom = createZLatheGeometry(
      [
        [0.64, -0.04],
        [0.82, -0.04],
        [0.82, 0.06],
        [0.64, 0.06],
        [0.64, -0.04],
      ],
      40
    );
    const ring = createCadMesh(ringGeom, secondaryLineMat, occluderMat, 22);
    ring.position.set(0, -0.02, 0.66);
    contactsRing.add(ring);

    // 8 radial gold/burgundy electronic contact pins
    for (let i = -3.5; i <= 3.5; i++) {
      const angle = (i * 11 * Math.PI) / 180 - Math.PI / 2;
      const pin = createCadMesh(new THREE.BoxGeometry(0.045, 0.045, 0.08), accentLineMat, occluderMat, 18);
      pin.position.set(Math.cos(angle) * 0.72, Math.sin(angle) * 0.72 - 0.02, 0.71);
      contactsRing.add(pin);
    }
  }
  root.add(contactsRing);

  // =========================================================================
  // 9. KNURLED FOCUS & APERTURE BARREL (Image 1 reference)
  // =========================================================================
  const focusBarrel = tagGroup('cam-aperture', new THREE.Group());
  {
    const barrelGeom = createZLatheGeometry(
      [
        [0.74, -0.26],
        [0.98, -0.26],
        [1.04, -0.18],
        [1.04, 0.24],
        [0.96, 0.28],
        [0.74, 0.28],
        [0.74, -0.26],
      ],
      56
    );
    const barrel = createCadMesh(barrelGeom, primaryLineMat, occluderMat, 18);
    barrel.position.set(0, -0.02, 1.02);
    focusBarrel.add(barrel);

    // 48 machined longitudinal knurling grip ribs around barrel
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI * 2) / 48;
      const rib = createCadMesh(new THREE.BoxGeometry(0.02, 0.02, 0.34), secondaryLineMat, occluderMat, 25, false);
      rib.position.set(Math.cos(a) * 1.045, Math.sin(a) * 1.045 - 0.02, 1.04);
      rib.rotation.z = a;
      focusBarrel.add(rib);
    }

    // Burgundy f-stop engraved ring
    const fRing = createCadMesh(new THREE.TorusGeometry(0.99, 0.014, 8, 56), accentLineMat, occluderMat, 25, false);
    fRing.position.set(0, -0.02, 0.82);
    focusBarrel.add(fRing);
  }
  root.add(focusBarrel);

  // =========================================================================
  // 10. FLARED CONICAL SPACER RING (Image 1 reference)
  // =========================================================================
  const spacerRing = tagGroup('cam-aperture', new THREE.Group());
  {
    const spacerGeom = createZLatheGeometry(
      [
        [0.58, -0.16],
        [0.72, -0.16],
        [0.94, 0.12],
        [0.94, 0.18],
        [0.86, 0.18],
        [0.64, -0.08],
        [0.58, -0.16],
      ],
      48
    );
    const spacer = createCadMesh(spacerGeom, primaryLineMat, occluderMat, 20);
    spacer.position.set(0, -0.02, 1.36);
    spacerRing.add(spacer);
  }
  root.add(spacerRing);

  // =========================================================================
  // 11. 8-BLADE GEARED APERTURE DIAPHRAGM (#cam-aperture)
  // =========================================================================
  const apertureUnit = tagGroup('cam-aperture', new THREE.Group());
  const irisBlades: THREE.Group[] = [];
  {
    const housingGeom = createZLatheGeometry(
      [
        [0.68, -0.05],
        [0.92, -0.05],
        [0.92, 0.07],
        [0.68, 0.07],
        [0.68, -0.05],
      ],
      48
    );
    const housing = createCadMesh(housingGeom, primaryLineMat, occluderMat, 20);
    housing.position.set(0, -0.02, 1.62);
    apertureUnit.add(housing);

    // 8 radial actuator lugs on the perimeter (matching Image 1)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const lug = createCadMesh(new THREE.BoxGeometry(0.11, 0.11, 0.14), accentLineMat, occluderMat, 18);
      lug.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92 - 0.02, 1.62);
      lug.rotation.z = a;
      apertureUnit.add(lug);
    }

    // 8 Individually Pivoted Mechanical Iris Blades
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(0.32, 0.14, 0.56, -0.18);
    bladeShape.lineTo(0.24, -0.34);
    bladeShape.quadraticCurveTo(0.06, -0.18, 0, 0);

    const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.015,
      bevelEnabled: false,
    });

    const irisCenter = new THREE.Group();
    irisCenter.position.set(0, -0.02, 1.63);
    for (let i = 0; i < 8; i++) {
      const holder = new THREE.Group();
      holder.rotation.z = (i * Math.PI * 2) / 8;

      const pivot = new THREE.Group();
      pivot.position.set(0, 0.64, i * 0.002);

      const blade = createCadMesh(bladeGeom, i % 2 === 0 ? primaryLineMat : accentLineMat, occluderMat, 18);
      pivot.add(blade);

      holder.add(pivot);
      irisCenter.add(holder);
      irisBlades.push(pivot);
    }
    apertureUnit.add(irisCenter);
  }
  root.add(apertureUnit);

  // =========================================================================
  // 12. FOCUS GROUP NO. 03
  // =========================================================================
  const focusGroup = tagGroup('cam-front-lens', new THREE.Group());
  {
    const cellGeom = createZLatheGeometry(
      [
        [0.64, -0.06],
        [0.86, -0.06],
        [0.86, 0.08],
        [0.64, 0.08],
        [0.64, -0.06],
      ],
      44
    );
    const cell = createCadMesh(cellGeom, primaryLineMat, occluderMat, 20);
    cell.position.set(0, -0.02, 1.84);
    focusGroup.add(cell);

    const glassGeom = createZLatheGeometry(
      [
        [0.0, 0.07],
        [0.35, 0.05],
        [0.62, 0.0],
        [0.35, -0.05],
        [0.0, -0.07],
      ],
      36
    );
    const glass = createCadMesh(glassGeom, glassLineMat, occluderMat, 24, false);
    glass.position.set(0, -0.02, 1.85);
    focusGroup.add(glass);
  }
  root.add(focusGroup);

  // =========================================================================
  // 13. LENS ELEMENT NO. 02 & SPANNER RETAINING RING
  // =========================================================================
  const element02 = tagGroup('cam-front-lens', new THREE.Group());
  {
    const ringGeom = createZLatheGeometry(
      [
        [0.72, -0.04],
        [0.92, -0.04],
        [0.92, 0.05],
        [0.72, 0.05],
        [0.72, -0.04],
      ],
      48
    );
    const ring = createCadMesh(ringGeom, secondaryLineMat, occluderMat, 20);
    ring.position.set(0, -0.02, 2.04);
    element02.add(ring);

    // 4 spanner wrench notches
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const notch = createCadMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), accentLineMat, occluderMat, 20);
      notch.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.82 - 0.02, 2.05);
      element02.add(notch);
    }
  }
  root.add(element02);

  // =========================================================================
  // 14. FRONT ASPHERICAL ELEMENT & FILTER BEZEL (Ø 77mm, #cam-front-lens)
  // =========================================================================
  const frontElement = tagGroup('cam-front-lens', new THREE.Group());
  {
    const bezelGeom = createZLatheGeometry(
      [
        [0.86, -0.09],
        [1.04, -0.09],
        [1.04, 0.11],
        [0.92, 0.11],
        [0.86, 0.04],
        [0.86, -0.09],
      ],
      56
    );
    const bezel = createCadMesh(bezelGeom, primaryLineMat, occluderMat, 18);
    bezel.position.set(0, -0.02, 2.26);
    frontElement.add(bezel);

    // Burgundy signature front pinstripe
    const redRing = createCadMesh(new THREE.TorusGeometry(1.045, 0.015, 8, 56), accentLineMat, occluderMat, 25, false);
    redRing.position.set(0, -0.02, 2.28);
    frontElement.add(redRing);

    // Convex front glass dome
    const frontDomeGeom = createZLatheGeometry(
      [
        [0.0, 0.14],
        [0.45, 0.1],
        [0.84, 0.0],
        [0.45, -0.04],
        [0.0, -0.05],
      ],
      40
    );
    const frontDome = createCadMesh(frontDomeGeom, glassLineMat, occluderMat, 24, false);
    frontDome.position.set(0, -0.02, 2.28);
    frontElement.add(frontDome);
  }
  root.add(frontElement);

  const setHighlight = (layerId: CameraLayerId | null) => {
    (Object.keys(groupMap) as CameraLayerId[]).forEach((key) => {
      const isHighlighted = layerId === key;
      groupMap[key].forEach((grp) => {
        grp.traverse((obj) => {
          if (obj instanceof THREE.LineSegments && obj.userData.baseMaterial) {
            obj.material = isHighlighted ? highlightMat : obj.userData.baseMaterial;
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
    occluderMat.dispose();
    primaryLineMat.dispose();
    secondaryLineMat.dispose();
    accentLineMat.dispose();
    glassLineMat.dispose();
    highlightMat.dispose();
  };

  return {
    root,
    layers: {
      backplate,
      filmSpool,
      chassis,
      mirrorShutter,
      topDeck,
      pentaprism,
      mountRing,
      contactsRing,
      focusBarrel,
      spacerRing,
      apertureUnit,
      focusGroup,
      element02,
      frontElement,
    },
    irisBlades,
    setHighlight,
    dispose,
  };
}
