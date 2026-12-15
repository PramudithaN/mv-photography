export type DesignCategory = 'Brand Identity' | 'UI/UX' | 'Visual Direction';

export interface DesignPlate {
  src: string;
  caption: string;
  aspect: 'wide' | 'square' | 'portrait';
}

export interface DesignProject {
  slug: string;
  index: string;
  title: string;
  subtitle: string;
  category: DesignCategory;
  year: string;
  client: string;
  role: string;
  deliverables: string[];
  coverImage: string;
  summary: string;
  challenge: string;
  approach: string;
  outcome: string;
  metrics: { label: string; value: string }[];
  plates: DesignPlate[];
}

export interface ExifMetadata {
  camera: string;
  lens: string;
  focalLength: string;
  aperture: string;
  shutter: string;
  iso: string;
  location: string;
  year: string;
  filmOrProfile?: string;
}

export interface PhotoItem {
  id: string;
  frameNumber: string;
  title: string;
  category: string;
  clientOrSeries: string;
  src: string;
  alt: string;
  aspect: 'landscape' | 'portrait' | 'wide';
  description: string;
  exif: ExifMetadata;
}

export type PhotographyDivision = 'southframe' | 'minindu';

export interface CameraPartSpec {
  id:
    | 'cam-front-lens'
    | 'cam-aperture'
    | 'cam-mount'
    | 'cam-shutter'
    | 'cam-topdeck'
    | 'cam-body'
    | 'cam-backplate';
  code: string;
  name: string;
  subtitle: string;
  craftLink: {
    label: string;
    discipline: string;
    to: string;
  };
  description: string;
  calloutAnchor: { x: number; y: number };
  calloutBox: { x: number; y: number; align: 'left' | 'right' };
}
