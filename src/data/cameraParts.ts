import type { CameraPartSpec } from '../types/portfolio';

export const CAMERA_PARTS: CameraPartSpec[] = [
  {
    id: 'cam-front-lens',
    code: '01 · OPTICS',
    name: 'Front Aspherical Glass & Hood',
    subtitle: '50mm f/1.4 · Commercial Precision',
    craftLink: {
      label: 'Explore Southframes',
      discipline: 'Southframes Studio',
      to: '/photography/southframes',
    },
    description:
      'Engineered optical clarity and directional light control: the foundation of Southframes commercial, architectural, and event campaigns.',
    calloutAnchor: { x: 235, y: 610 },
    calloutBox: { x: 4, y: 540, align: 'left' },
  },
  {
    id: 'cam-aperture',
    code: '02 · IRIS',
    name: '8-Blade Mechanical Aperture',
    subtitle: 'Depth, Shadow & Atmospheric Falloff',
    craftLink: {
      label: 'Explore Minindu Photography',
      discipline: 'Personal & Fine-Art',
      to: '/photography/minindu',
    },
    description:
      'Measuring light and shadow with unhurried restraint, shaping intimate portraits, monochrome street frames, and fine-art studies.',
    calloutAnchor: { x: 355, y: 548 },
    calloutBox: { x: 4, y: 280, align: 'left' },
  },
  {
    id: 'cam-topdeck',
    code: '03 · FORM',
    name: 'Pentaprism & Tactile Controls',
    subtitle: 'Ergonomics, Typography & Systems',
    craftLink: {
      label: 'View Design Showcase',
      discipline: 'Design Direction',
      to: '/#design',
    },
    description:
      'Every dial, bevel, and grid proportion mirrors how Minindu builds digital interfaces, packaging systems, and architectural identities.',
    calloutAnchor: { x: 670, y: 148 },
    calloutBox: { x: 920, y: 38, align: 'right' },
  },
  {
    id: 'cam-backplate',
    code: '04 · ARCHIVE',
    name: 'Full-Frame Sensor & Film Plane',
    subtitle: '36×24mm · Dual-Craft Synthesis',
    craftLink: {
      label: 'About Minindu',
      discipline: 'Multidisciplinary Practice',
      to: '/#contact',
    },
    description:
      'Where visual design discipline and photographic intuition converge into lasting artifacts, built for screens, campaigns, and walls.',
    calloutAnchor: { x: 875, y: 268 },
    calloutBox: { x: 920, y: 472, align: 'right' },
  },
];

export const LAYER_EXPLOSION_VECTORS = {
  'cam-backplate': { x: 165, y: -95, depth: -3 },
  'cam-body': { x: 52, y: -30, depth: -1.2 },
  'cam-topdeck': { x: 52, y: -152, depth: -0.6 },
  'cam-shutter': { x: -24, y: 14, depth: 0.4 },
  'cam-mount': { x: -95, y: 55, depth: 1.2 },
  'cam-aperture': { x: -175, y: 101, depth: 2.2 },
  'cam-front-lens': { x: -255, y: 147, depth: 3.2 },
} as const;

export type CameraLayerId = keyof typeof LAYER_EXPLOSION_VECTORS;
