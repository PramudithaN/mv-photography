import type { PhotoItem } from '../types/portfolio';
import { assetUrl } from '../utils/assetPath';

export const SOUTHFRAME_META = {
  name: 'Southframes',
  tagline: 'Commercial, Brand & Event Photography Studio',
  subtitle: 'High-precision visual production engineered for brands, architecture, automotive campaigns, and flagship live events.',
  categories: ['All', 'Commercial', 'Events', 'Architecture', 'Campaigns'],
};

export const SOUTHFRAME_PHOTOS: PhotoItem[] = [
  {
    id: 'sf-01',
    frameNumber: 'SF-01',
    title: 'Chronograph No. 04',
    category: 'Commercial',
    clientOrSeries: 'Vespera Horology Campaign',
    src: assetUrl('images/southframe/sf-watch.avif'),
    alt: 'Luxury mechanical chronograph watch resting on dark volcanic stone with dramatic studio lighting',
    aspect: 'landscape',
    description:
      'Low-key studio macro study built to accentuate brushed titanium bevels and deep oxblood leather stitching against raw basalt.',
    exif: {
      camera: 'Sony A7R V',
      lens: 'FE 90mm f/2.8 Macro G OSS',
      focalLength: '90mm',
      aperture: 'f/8.0',
      shutter: '1/160s',
      iso: 'ISO 100',
      location: 'Southframes Studio, Colombo',
      year: '2026',
      filmOrProfile: 'Capture One · Low-Key Neutral',
    },
  },
  {
    id: 'sf-02',
    frameNumber: 'SF-02',
    title: 'Mainstage Light Field',
    category: 'Events',
    clientOrSeries: 'Design Summit Gala',
    src: assetUrl('images/southframe/sf-gala.avif'),
    alt: 'Architectural gala event hall illuminated by dramatic crimson and warm volumetric light beams',
    aspect: 'wide',
    description:
      'Captured from the upper balcony during the opening keynote; volumetric crimson beams carve depth through the brutalist auditorium.',
    exif: {
      camera: 'Sony A1',
      lens: 'FE 24-70mm f/2.8 GM II',
      focalLength: '28mm',
      aperture: 'f/2.8',
      shutter: '1/250s',
      iso: 'ISO 1600',
      location: 'Lotus Hall, Colombo',
      year: '2026',
      filmOrProfile: 'Southframes Live Grade',
    },
  },
  {
    id: 'sf-03',
    frameNumber: 'SF-03',
    title: 'Monolith Lounge · Dusk',
    category: 'Architecture',
    clientOrSeries: 'The Obsidian House Hotel',
    src: assetUrl('images/southframe/sf-architecture.avif'),
    alt: 'Modern luxury dark concrete hotel lounge at twilight with recessed lighting and burgundy velvet chair',
    aspect: 'landscape',
    description:
      'Symmetrical architectural composition balancing twilight concrete shadow with warm recessed light and a sculpted burgundy focal piece.',
    exif: {
      camera: 'Fujifilm GFX 100 II',
      lens: 'GF 30mm f/5.6 T/S',
      focalLength: '30mm',
      aperture: 'f/11',
      shutter: '1.3s',
      iso: 'ISO 80',
      location: 'Galle Fort, Sri Lanka',
      year: '2025',
      filmOrProfile: '16-bit Archival Linear',
    },
  },
  {
    id: 'sf-04',
    frameNumber: 'SF-04',
    title: 'Grand Tourer · Line Study',
    category: 'Campaigns',
    clientOrSeries: 'Apex Motorworks Lookbook',
    src: assetUrl('images/southframe/sf-automotive.avif'),
    alt: 'Dark charcoal sports coupe in studio with razor-sharp overhead light strip reflection and crimson taillight glow',
    aspect: 'wide',
    description:
      'Single overhead scrim light-painting study tracing the aerodynamic shoulder line while letting the crimson taillight bleed onto wet slate.',
    exif: {
      camera: 'Fujifilm GFX 100 II',
      lens: 'GF 55mm f/1.7 R WR',
      focalLength: '55mm',
      aperture: 'f/5.6',
      shutter: '1/125s',
      iso: 'ISO 100',
      location: 'Stage B, Colombo',
      year: '2026',
      filmOrProfile: 'Southframes Commercial Dark',
    },
  },
];
