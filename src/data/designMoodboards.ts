import { assetUrl } from '../utils/assetPath';

export type DesignMoodboardCategory = string;

export interface MoodboardItem {
  id: string;
  title: string;
  category: DesignMoodboardCategory;
  categoryLabel: string;
  subCategory?: string;
  tools: string;
  year: string;
  /** High-resolution display image URL (2000px WebP for uploaded works). */
  src: string;
  /** Lightweight thumbnail URL (800px WebP for uploaded works) for grid views. */
  thumbSrc?: string;
  alt: string;
  aspect: 'portrait' | 'landscape' | 'square';
  notes: string;
  swatches: string[];
  caseStudySlug?: string;
}

export interface MoodboardGroup {
  id: DesignMoodboardCategory;
  index: string;
  title: string;
  subtitle: string;
  palette: string[];
  aspect?: 'portrait' | 'landscape' | 'square';
  isCustom?: boolean;
}

export const MOODBOARD_GROUPS: MoodboardGroup[] = [
  {
    id: 'manipulations',
    index: 'BOARD 01',
    title: 'Photo Manipulations',
    subtitle: 'Atmospheric composites, surreal lighting, and multi-layer retouching.',
    palette: ['#141417', '#8b1e2d', '#4c4a46', '#e4e4e2'],
  },
  {
    id: 'flyers',
    index: 'BOARD 02',
    title: 'Flyers & Posters',
    subtitle: 'High-impact event flyers, exhibition posters, and campaign print layouts.',
    palette: ['#1b1b1e', '#b82438', '#d6cfc4', '#ffffff'],
  },
  {
    id: 'logos',
    index: 'BOARD 03',
    title: 'Logos & Identities',
    subtitle: 'Monograms, geometric brand marks, and tactile packaging systems.',
    palette: ['#141417', '#5e111d', '#9a8f82', '#f2f2f0'],
  },
];

export const DESIGN_MOODBOARD_ITEMS: MoodboardItem[] = [
  // BOARD 01: Photo Manipulations
  {
    id: 'manip-obsidian-chronograph',
    title: 'Obsidian Chronograph Composite',
    category: 'manipulations',
    categoryLabel: 'Photo Manipulation',
    tools: 'Photoshop · Camera Raw',
    year: '2026',
    src: assetUrl('images/southframe/sf-watch.avif'),
    alt: 'Dramatic dark-stone luxury watch composite manipulation',
    aspect: 'landscape',
    notes: 'Multi-plate studio composite blending volcanic rock textures, specular metal relighting, and atmospheric haze.',
    swatches: ['#141417', '#3f3d39', '#8b1e2d'],
  },
  {
    id: 'manip-monochrome-noir',
    title: 'Silver-Gelatin Noir Study',
    category: 'manipulations',
    categoryLabel: 'Photo Manipulation',
    tools: 'Photoshop · Matte Painting',
    year: '2025',
    src: assetUrl('images/minindu/mv-monochrome.avif'),
    alt: 'High-contrast monochrome street composite',
    aspect: 'portrait',
    notes: 'Tonal separation, directional fog layering, and custom analog grain synthesis.',
    swatches: ['#141417', '#5c5852', '#e4e4e2'],
  },
  {
    id: 'manip-nocturne-drive',
    title: 'Nocturne Motion Key Art',
    category: 'manipulations',
    categoryLabel: 'Photo Manipulation',
    tools: 'Photoshop · Color Grading',
    year: '2026',
    src: assetUrl('images/southframe/sf-automotive.avif'),
    alt: 'Automotive night lighting manipulation',
    aspect: 'square',
    notes: 'Rim-light reconstruction, motion-blur compositing, and deep oxblood shadow grading.',
    swatches: ['#0e0e11', '#8b1e2d', '#c7bfb3'],
  },

  // BOARD 02: Flyers & Posters
  {
    id: 'flyer-monolith-biennial',
    title: 'Colombo Biennial Poster Series',
    category: 'flyers',
    categoryLabel: 'Flyer & Poster',
    tools: 'Illustrator · InDesign',
    year: '2025',
    src: assetUrl('images/design/design-monolith.avif'),
    alt: 'Colombo Architecture Biennial exhibition poster and monograph',
    aspect: 'portrait',
    notes: 'Asymmetric Swiss grid poster system with spot-burgundy ink on uncoated charcoal stock.',
    swatches: ['#141417', '#b82438', '#e4e4e2'],
    caseStudySlug: 'monolith-press',
  },
  {
    id: 'flyer-velour-exhibition',
    title: 'Velour Exhibition Key Visual',
    category: 'flyers',
    categoryLabel: 'Flyer & Poster',
    tools: 'Photoshop · Illustrator',
    year: '2026',
    src: assetUrl('images/design/design-velour.avif'),
    alt: 'Velour Cultural Archive promotional flyer and digital key visual',
    aspect: 'landscape',
    notes: 'Modular typographic flyer adapted across print handbills, social carousels, and gallery screens.',
    swatches: ['#18181b', '#8b1e2d', '#f5f3ef'],
    caseStudySlug: 'velour-digital-system',
  },
  {
    id: 'flyer-gala-keynote',
    title: 'Flagship Gala Event Flyer',
    category: 'flyers',
    categoryLabel: 'Flyer & Poster',
    tools: 'Photoshop · Typography',
    year: '2026',
    src: assetUrl('images/southframe/sf-gala.avif'),
    alt: 'Editorial event flyer and stage visual direction',
    aspect: 'square',
    notes: 'Editorial event invite and stage backdrop pairing dramatic stage lighting with clean monospace billing.',
    swatches: ['#141417', '#a62a3d', '#d8d5ce'],
  },

  // BOARD 03: Logos & Identities
  {
    id: 'logo-kora-atelier',
    title: 'KORA Botanicals Wordmark & Seal',
    category: 'logos',
    categoryLabel: 'Logo & Identity',
    tools: 'Illustrator · Packaging',
    year: '2026',
    src: assetUrl('images/design/design-kora.avif'),
    alt: 'KORA Atelier logo, debossed carton, and wax seal system',
    aspect: 'landscape',
    notes: 'Hairline serif wordmark, blind-debossed monogram, and oxblood wax-seal stamp.',
    swatches: ['#141417', '#5e111d', '#d6cfc4'],
    caseStudySlug: 'kora-botanicals',
  },
  {
    id: 'logo-nocturne-gallery',
    title: 'Nocturne Spatial Monogram',
    category: 'logos',
    categoryLabel: 'Logo & Identity',
    tools: 'Illustrator · Grid System',
    year: '2025',
    src: assetUrl('images/design/design-atelier.avif'),
    alt: 'Nocturne Gallery geometric identity and architectural signage',
    aspect: 'portrait',
    notes: 'Architectural monogram engineered for brushed steel signage, gallery catalogues, and wayfinding.',
    swatches: ['#1b1b1e', '#8b1e2d', '#e4e4e2'],
    caseStudySlug: 'atelier-nocturne',
  },
  {
    id: 'logo-minindu-wordmark',
    title: 'Minindu Vithanage Editorial Mark',
    category: 'logos',
    categoryLabel: 'Logo & Identity',
    tools: 'Illustrator · Typography',
    year: '2026',
    src: assetUrl('images/minindu/mv-stilllife.avif'),
    alt: 'Minimalist studio brand direction and editorial mark study',
    aspect: 'square',
    notes: 'Restrained serif lockup and monogram stamp designed for fine-art prints and archival folios.',
    swatches: ['#141417', '#4c4a46', '#efefed'],
  },
];
