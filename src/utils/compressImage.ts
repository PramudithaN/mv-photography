import exifr from 'exifr';
import type { ExifMetadata } from '../types/portfolio';

/**
 * Balanced Photography Preset for Supabase Free Tier (1 GB storage / 5 GB egress).
 * Each variant is encoded as BOTH AVIF and WebP and the smaller file is kept.
 * AVIF is typically 20-50% smaller than WebP at the same visual quality (better
 * gradients/skies, less banding); WebP is kept as a fallback if AVIF encoding fails
 * or happens to be larger. Both formats preserve alpha transparency for logos.
 * `quality` = WebP canvas quality (0-1), `avifQuality` = libaom quality (0-100).
 */
export const IMAGE_PRESETS = {
  thumb: { maxDimension: 800, quality: 0.78, avifQuality: 56 },
  display: { maxDimension: 2000, quality: 0.82, avifQuality: 64 },
} as const;

const DEFAULT_AVIF_QUALITY = 62;
const AVIF_TIMEOUT_MS = 90_000;

/** File extension for a stored image mime type. */
export function extensionForMime(mimeType: string | undefined): string {
  if (mimeType === 'image/avif') return 'avif';
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/png') return 'png';
  return 'webp';
}

/* ---------------- AVIF worker bridge ---------------- */

type AvifResponse = { id: number; ok: true; buffer: ArrayBuffer } | { id: number; ok: false; error: string };

let avifWorker: Worker | null = null;
let avifDisabled = false;
let avifRequestId = 0;
const avifPending = new Map<number, (blob: Blob | null) => void>();

function getAvifWorker(): Worker | null {
  if (avifDisabled || typeof Worker === 'undefined') return null;
  if (avifWorker) return avifWorker;
  try {
    avifWorker = new Worker(new URL('./avifEncoder.worker.ts', import.meta.url), { type: 'module' });
    avifWorker.onmessage = (event: MessageEvent<AvifResponse>) => {
      const data = event.data;
      const resolve = avifPending.get(data.id);
      if (!resolve) return;
      avifPending.delete(data.id);
      resolve(data.ok ? new Blob([data.buffer], { type: 'image/avif' }) : null);
    };
    avifWorker.onerror = () => {
      // Worker/WASM failed to load: fall back to WebP for the rest of the session.
      avifDisabled = true;
      avifPending.forEach((resolve) => resolve(null));
      avifPending.clear();
      avifWorker?.terminate();
      avifWorker = null;
    };
    return avifWorker;
  } catch {
    avifDisabled = true;
    return null;
  }
}

function encodeAvif(imageData: ImageData, quality: number): Promise<Blob | null> {
  const worker = getAvifWorker();
  if (!worker) return Promise.resolve(null);
  const id = ++avifRequestId;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (avifPending.delete(id)) resolve(null);
    }, AVIF_TIMEOUT_MS);
    avifPending.set(id, (blob) => {
      clearTimeout(timer);
      resolve(blob);
    });
    const buffer = imageData.data.buffer as ArrayBuffer;
    worker.postMessage(
      { id, width: imageData.width, height: imageData.height, buffer, quality },
      [buffer]
    );
  });
}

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
  quality: number,
  avifQuality: number = DEFAULT_AVIF_QUALITY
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

  const webpPromise = encodeCanvas(canvas, width, height, quality);
  let avifPromise: Promise<Blob | null> = Promise.resolve(null);
  try {
    avifPromise = encodeAvif(ctx.getImageData(0, 0, width, height), avifQuality);
  } catch {
    /* getImageData can fail on tainted canvases; keep WebP */
  }

  return Promise.all([webpPromise, avifPromise]).then(([webp, avif]) => {
    if (avif && avif.size > 0 && avif.size < webp.bytes) {
      return { blob: avif, width, height, bytes: avif.size, mimeType: 'image/avif' };
    }
    return webp;
  });
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  quality: number
): Promise<OptimizedImageVariant> {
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
        IMAGE_PRESETS.thumb.quality,
        IMAGE_PRESETS.thumb.avifQuality
      ),
      renderVariant(
        loaded.source,
        loaded.width,
        loaded.height,
        IMAGE_PRESETS.display.maxDimension,
        IMAGE_PRESETS.display.quality,
        IMAGE_PRESETS.display.avifQuality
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
  ext = 'webp',
  displayExt: string = ext
): { thumbPath: string; displayPath: string } {
  const safeAlbum = (albumId || 'unassigned').replace(/[^a-zA-Z0-9_-]/g, '');
  const base = `${division}/${safeAlbum}/${photoId}`;
  return {
    thumbPath: `${base}-thumb.${ext}`,
    displayPath: `${base}-display.${displayExt}`,
  };
}

export function isConvertibleImageUrl(url: string | undefined): url is string {
  if (!url) return false;
  // Skip static /images/* bundle assets and images already stored as AVIF
  if (url.startsWith('/') && !url.startsWith('//')) return false;
  if (url.startsWith('data:image/avif')) return false;
  if (/\.avif(\?|$)/i.test(url)) return false;
  return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:image/');
}

/**
 * Fetches an already-uploaded image and re-encodes it with AVIF vs WebP.
 * Returns null if the existing file is already smaller or AVIF is not smaller.
 */
export async function tryConvertExistingToSmallerAvif(
  displayUrl: string,
  thumbUrl?: string
): Promise<{
  display?: OptimizedImageVariant;
  thumb?: OptimizedImageVariant;
  savedBytes: number;
} | null> {
  const res = await fetch(displayUrl, { mode: 'cors' });
  if (!res.ok) throw new Error(`Failed to fetch image (${res.status})`);
  const origDisplayBlob = await res.blob();
  const file = new File([origDisplayBlob], 'existing', { type: origDisplayBlob.type || 'image/webp' });
  const pair = await optimizeImagePair(file);

  let origThumbBytes = origDisplayBlob.size;
  if (thumbUrl && thumbUrl !== displayUrl) {
    try {
      const thumbRes = await fetch(thumbUrl, { mode: 'cors' });
      if (thumbRes.ok) {
        origThumbBytes = (await thumbRes.blob()).size;
      }
    } catch {
      /* fall back to display size comparison */
    }
  }

  const keepDisplay =
    pair.display.mimeType === 'image/avif' && pair.display.bytes < origDisplayBlob.size;
  const keepThumb =
    Boolean(thumbUrl) &&
    pair.thumb.mimeType === 'image/avif' &&
    pair.thumb.bytes < origThumbBytes;

  if (!keepDisplay && !keepThumb) return null;

  const savedBytes =
    (keepDisplay ? origDisplayBlob.size - pair.display.bytes : 0) +
    (keepThumb ? origThumbBytes - pair.thumb.bytes : 0);

  return {
    ...(keepDisplay ? { display: pair.display } : {}),
    ...(keepThumb ? { thumb: pair.thumb } : {}),
    savedBytes,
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
