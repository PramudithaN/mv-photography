export type GearCameraPartId =
  | 'cam-front-lens'
  | 'cam-aperture'
  | 'cam-topdeck'
  | 'cam-backplate';

export interface GearItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  items: string[];
  linkLabel: string;
  linkTo: string;
  cameraPart: GearCameraPartId;
}

export const GEAR_LINK_OPTIONS: Array<{ label: string; to: string }> = [
  { label: 'Explore Southframe', to: '/photography/southframe' },
  { label: 'Explore Minindu Photography', to: '/photography/minindu' },
  { label: 'View Design Works', to: '/design' },
  { label: 'Get in Touch', to: '/#contact' },
];

export const GEAR_PART_OPTIONS: Array<{ id: GearCameraPartId; label: string }> = [
  { id: 'cam-front-lens', label: 'Front Lens' },
  { id: 'cam-aperture', label: 'Aperture Ring' },
  { id: 'cam-topdeck', label: 'Top Deck / Controls' },
  { id: 'cam-backplate', label: 'Body / Sensor Plane' },
];

/**
 * Default mock kit shown until customized from the Admin Panel (stored in Supabase site_settings.gear).
 */
export const DEFAULT_GEAR: GearItem[] = [
  {
    id: 'gear-camera-optics',
    code: '01 · OPTICS',
    title: 'Camera Body & Lenses',
    subtitle: 'Full-frame hybrid kit for campaigns & events',
    items: ['Sony A7 IV (33MP)', 'FE 50mm f/1.4 GM', 'FE 24-70mm f/2.8 GM II'],
    linkLabel: 'Explore Southframes',
    linkTo: '/photography/southframe',
    cameraPart: 'cam-front-lens',
  },
  {
    id: 'gear-lighting',
    code: '02 · LIGHTING',
    title: 'Lighting & Support',
    subtitle: 'Controlled studio strobes & run-and-gun rigs',
    items: ['Godox AD400Pro Strobe', 'Godox V1 Speedlight', 'Carbon Tripod & Gimbal'],
    linkLabel: 'Explore Southframes',
    linkTo: '/photography/southframe',
    cameraPart: 'cam-aperture',
  },
  {
    id: 'gear-post',
    code: '03 · GRADING',
    title: 'Color & Post-Production',
    subtitle: 'Consistent tone, retouching & monochrome finish',
    items: ['Adobe Lightroom Classic', 'Adobe Camera Raw', 'Custom Film Profiles'],
    linkLabel: 'Explore Minindu Photography',
    linkTo: '/photography/minindu',
    cameraPart: 'cam-backplate',
  },
  {
    id: 'gear-design',
    code: '04 · DESIGN',
    title: 'Design Suite',
    subtitle: 'Identity systems, composites & print layouts',
    items: ['Adobe Photoshop', 'Adobe Illustrator', 'Figma'],
    linkLabel: 'View Design Works',
    linkTo: '/design',
    cameraPart: 'cam-topdeck',
  },
];
