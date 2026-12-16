import type { PhotoItem } from '../types/portfolio';
import { assetUrl } from '../utils/assetPath';

export const MININDU_PHOTO_META = {
  name: 'Minindu Vithanage Photography',
  tagline: 'Personal, Editorial, Portrait & Fine-Art Studies',
  subtitle: 'Quiet observations in shadow, silver-gelatin monochrome, and medium-format light — unhurried frames made for walls and monographs.',
  categories: ['All', 'Portraits', 'Monochrome', 'Fine Art', 'Editorial'],
};

export const MININDU_PHOTOS: PhotoItem[] = [
  {
    id: 'mv-01',
    frameNumber: 'EXP 01A',
    title: 'Study in Oxblood & Wool',
    category: 'Portraits',
    clientOrSeries: 'Quiet Presence — Series IV',
    src: assetUrl('images/minindu/mv-portrait.avif'),
    alt: 'Low-key fine-art editorial portrait in dark wool overcoat against deep burgundy shadow backdrop',
    aspect: 'portrait',
    description:
      'Single north-facing window key light feathered across the cheekbone, allowing the wool silhouette to dissolve into deep oxblood shadow.',
    exif: {
      camera: 'Leica SL2-S',
      lens: 'Summilux-SL 50mm f/1.4 ASPH',
      focalLength: '50mm',
      aperture: 'f/1.8',
      shutter: '1/200s',
      iso: 'ISO 400',
      location: 'Colombo Studio',
      year: '2026',
      filmOrProfile: 'Kodak Portra 400 — Darkroom Emulation',
    },
  },
  {
    id: 'mv-02',
    frameNumber: 'EXP 02A',
    title: 'Colonnade Geometry',
    category: 'Monochrome',
    clientOrSeries: 'Morning Silence Archive',
    src: assetUrl('images/minindu/mv-monochrome.avif'),
    alt: 'High-contrast monochrome architectural street photograph with lone figure beneath brutalist arches',
    aspect: 'landscape',
    description:
      'Waited forty minutes at 6:30 AM until the diagonal morning light aligned with the colonnade rhythm and a lone passerby entered the gap.',
    exif: {
      camera: 'Leica M11 Monochrom',
      lens: 'Summicron-M 35mm f/2 ASPH',
      focalLength: '35mm',
      aperture: 'f/5.6',
      shutter: '1/1000s',
      iso: 'ISO 250',
      location: 'Fort District, Colombo',
      year: '2025',
      filmOrProfile: 'Silver Gelatin — Tri-X Tone Curve',
    },
  },
  {
    id: 'mv-03',
    frameNumber: 'EXP 03A',
    title: 'Nocturne Stillness',
    category: 'Fine Art',
    clientOrSeries: 'Chiaroscuro Botanicals',
    src: assetUrl('images/minindu/mv-stilllife.avif'),
    alt: 'Minimalist fine-art still life of deep burgundy florals and smoked glass carafe on weathered dark stone',
    aspect: 'portrait',
    description:
      'Caravaggio-inspired directional window falloff on smoked glass and dark burgundy botanicals, photographed for limited archival pigment prints.',
    exif: {
      camera: 'Hasselblad X2D 100C',
      lens: 'XCD 90V f/2.5',
      focalLength: '90mm',
      aperture: 'f/4.0',
      shutter: '1/30s',
      iso: 'ISO 64',
      location: 'Private Atelier',
      year: '2026',
      filmOrProfile: 'HNCS — Deep Shadow Print Profile',
    },
  },
  {
    id: 'mv-04',
    frameNumber: 'EXP 04A',
    title: 'Southern Tide, Blue Hour',
    category: 'Editorial',
    clientOrSeries: 'Monsoon Coastlines',
    src: assetUrl('images/minindu/mv-coastal.avif'),
    alt: 'Moody long-exposure twilight coastal landscape over dark volcanic rocks with crimson horizon glow',
    aspect: 'wide',
    description:
      'Four-second exposure along the southern volcanic headland as storm clouds broke for ninety seconds of crimson twilight.',
    exif: {
      camera: 'Hasselblad X2D 100C',
      lens: 'XCD 38V f/2.5',
      focalLength: '38mm',
      aperture: 'f/8.0',
      shutter: '4.0s',
      iso: 'ISO 64',
      location: 'Weligama Headland, Sri Lanka',
      year: '2025',
      filmOrProfile: 'Medium Format Neutral',
    },
  },
];
