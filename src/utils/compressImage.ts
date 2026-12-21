import exifr from 'exifr';
import type { ExifMetadata } from '../types/portfolio';

/**
 * Balanced Photography Preset for Supabase Free Tier (1 GB storage / 5 GB egress).
 * Produces a sharp 2000px display WebP (~200-350 KB) and an instant 800px thumb WebP (~40-80 KB).
 * WebP also preserves alpha transparency for logos and design assets.
 */
export const IMAGE_PRESETS = {
  thumb: { maxDimension: 800, quality: 0.78 },
  display: { maxDimension: 2000, quality: 0.82 },
} as const;

export const STORAGE_CACHE_CONTROL = '31536000';

export interface OptimizedImageVariant {
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
  mimeType: string;
}

export interface OptimizedImageResult {
  thumb: OptimizedImageVariant;
  display: OptimizedImageVariant;
  originalBytes: number;
  naturalWidth: number;
  naturalHeight: number;
  aspect: 'landscape' | 'portrait' | 'wide';
  exif: Partial<ExifMetadata>;
}

/**
 * Reads camera EXIF tags BEFORE Canvas re-encoding strips them.
 */
export async function extractExifMetadata(file: File): Promise<Partial<ExifMetadata>> {
  try {
    const raw = (await exifr.parse(file, {
      gps: true,
      iptc: true,
      pick: [
        'Make',
        'Model',
        'LensModel',
        'FocalLength',
        'FNumber',
        'ExposureTime',
        'ISO',
        'DateTimeOriginal',
        'GPSLatitude',
        'GPSLatitudeRef',
        'GPSLongitude',
        'GPSLongitudeRef',
        'City',
        'Country',
      ],
    })) as Record<string, unknown> | undefined;

    if (!raw) return {};

    const make = typeof raw.Make === 'string' ? raw.Make.trim() : '';
    const model = typeof raw.Model === 'string' ? raw.Model.trim() : '';
    let camera: string | undefined;
    if (model) {
      camera =
        make && !model.toLowerCase().startsWith(make.toLowerCase())
          ? `${make} ${model}`
          : model;
    } else if (make) {
      camera = make;
    }

    const lens = typeof raw.LensModel === 'string' ? raw.LensModel.trim() : undefined;

    const focalRaw = typeof raw.FocalLength === 'number' ? raw.FocalLength : undefined;
    const focalLength = focalRaw ? `${Math.round(focalRaw)}mm` : undefined;

    const fNum = typeof raw.FNumber === 'number' ? raw.FNumber : undefined;
    const aperture = fNum
      ? `f/${Number.isInteger(fNum) ? fNum : fNum.toFixed(1).replace(/\.0$/, '')}`
      : undefined;

    const exp = typeof raw.ExposureTime === 'number' ? raw.ExposureTime : undefined;
    let shutter: string | undefined;
    if (exp && exp > 0) {
      shutter = exp >= 1 ? `${exp.toFixed(1).replace(/\.0$/, '')}s` : `1/${Math.round(1 / exp)}s`;
    }

    const isoRaw = typeof raw.ISO === 'number' ? raw.ISO : undefined;
    const iso = isoRaw ? `ISO ${Math.round(isoRaw)}` : undefined;

    const dateRaw = raw.DateTimeOriginal;
    let year: string | undefined;
    if (dateRaw instanceof Date && !Number.isNaN(dateRaw.getTime())) {
      year = String(dateRaw.getFullYear());
    }

    const city = typeof raw.City === 'string' ? raw.City.trim() : '';
    const country = typeof raw.Country === 'string' ? raw.Country.trim() : '';
    let location: string | undefined;
    if (city || country) {
      location = [city, country].filter(Boolean).join(', ');
    } else if (
      typeof raw.latitude === 'number' &&
      typeof raw.longitude === 'number' &&
      Number.isFinite(raw.latitude) &&
      Number.isFinite(raw.longitude)
    ) {
      const latDir = raw.latitude >= 0 ? 'N' : 'S';
      const lonDir = raw.longitude >= 0 ? 'E' : 'W';
      location = `${Math.abs(raw.latitude).toFixed(4)}° ${latDir}, ${Math.abs(raw.longitude).toFixed(4)}° ${lonDir}`;
    }

    return {
      ...(camera ? { camera } : {}),
      ...(lens ? { lens } : {}),
      ...(focalLength ? { focalLength } : {}),
      ...(aperture ? { aperture } : {}),
      ...(shutter ? { shutter } : {}),
      ...(iso ? { iso } : {}),
      ...(location ? { location } : {}),
      ...(year ? { year } : {}),
    };
  } catch {
    return {};
  }
}

export function detectAspect(width: number, height: number): 'landscape' | 'portrait' | 'wide' {
  if (height <= 0) return 'landscape';
  const ratio = width / height;
  if (ratio >= 1.65) return 'wide';
  if (ratio >= 1.0) return 'landscape';
  return 'portrait';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to convert image blob to data URL.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file, { imageOrientation: 'from-image' })
      .then((bitmap) => ({
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      }))
      .catch(() => loadViaHtmlImage(file));
  }
  return loadViaHtmlImage(file);
}

function loadViaHtmlImage(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Invalid or unsupported image file: ${file.name}`));
    };
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.src = objectUrl;
  });
}

function renderVariant(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  maxDimension: number,
  quality: number
): Promise<OptimizedImageVariant> {
  const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return Promise.reject(new Error('Could not initialize 2D canvas context.'));
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.type === 'image/webp') {
          resolve({
            blob: webpBlob,
            width,
            height,
            bytes: webpBlob.size,
            mimeType: 'image/webp',
          });
          return;
        }
        // Fallback only for very old browsers without WebP canvas encoding
        canvas.toBlob(
          (fallbackBlob) => {
            if (!fallbackBlob) {
              reject(new Error('Failed to encode optimized image.'));
              return;
            }
            resolve({
              blob: fallbackBlob,
              width,
              height,
              bytes: fallbackBlob.size,
              mimeType: fallbackBlob.type || 'image/jpeg',
            });
          },
          'image/jpeg',
          quality
        );
      },
      'image/webp',
      quality
    );
  });
}

/**
 * Extracts EXIF metadata and generates both optimized WebP variants (thumb + display)
 * in the browser so the original multi-megabyte JPEG/PNG is never uploaded.
 */
export async function optimizeImagePair(file: File): Promise<OptimizedImageResult> {
  const [exif, loaded] = await Promise.all([
    extractExifMetadata(file),
    loadImageElement(file),
  ]);

  try {
    const [thumb, display] = await Promise.all([
      renderVariant(
        loaded.source,
        loaded.width,
        loaded.height,
        IMAGE_PRESETS.thumb.maxDimension,
        IMAGE_PRESETS.thumb.quality
      ),
      renderVariant(
        loaded.source,
        loaded.width,
        loaded.height,
        IMAGE_PRESETS.display.maxDimension,
        IMAGE_PRESETS.display.quality
      ),
    ]);

    return {
      thumb,
      display,
      originalBytes: file.size,
      naturalWidth: loaded.width,
      naturalHeight: loaded.height,
      aspect: detectAspect(loaded.width, loaded.height),
      exif,
    };
  } finally {
    loaded.cleanup();
  }
}

/**
 * Builds deterministic Supabase Storage paths for a photo pair.
 * Example: southframe/album-123/photo-456-thumb.webp & ...-display.webp
 */
export function buildStoragePaths(
  division: string,
  albumId: string | undefined,
  photoId: string,
  ext = 'webp'
): { thumbPath: string; displayPath: string } {
  const safeAlbum = (albumId || 'unassigned').replace(/[^a-zA-Z0-9_-]/g, '');
  const base = `${division}/${safeAlbum}/${photoId}`;
  return {
    thumbPath: `${base}-thumb.${ext}`,
    displayPath: `${base}-display.${ext}`,
  };
}

/**
 * Single-variant helper kept for case study covers and simple previews.
 * Outputs WebP data URL (preserves alpha transparency for logos).
 */
export async function compressImageFile(
  file: File,
  maxDimension: number = IMAGE_PRESETS.display.maxDimension,
  quality: number = IMAGE_PRESETS.display.quality
): Promise<string> {
  const loaded = await loadImageElement(file);
  try {
    const variant = await renderVariant(loaded.source, loaded.width, loaded.height, maxDimension, quality);
    return await blobToDataUrl(variant.blob);
  } finally {
    loaded.cleanup();
  }
}
