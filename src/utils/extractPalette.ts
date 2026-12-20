/**
 * Lightweight, zero-dependency dominant color extractor using HTML5 Canvas.
 * Produces crisp, visually distinct hex swatches for design boards & lightbox metadata.
 */

const DEFAULT_FALLBACK_SWATCHES = ['#0A0A0A', '#D12424', '#EFEEEB'];

function toHex(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return [r, g, b];
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function extractFromImageElement(img: HTMLImageElement | ImageBitmap, count = 4): string[] {
  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  // Quantize RGB channels to buckets of 24 to group near-identical tones
  const buckets = new Map<string, { r: number; g: number; b: number; weight: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 180) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;

    // Slightly boost saturated colors so brand/accent tones surface instead of only dark grays
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const weight = 1 + sat * 1.4;

    const key = `${qr},${qg},${qb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r * weight;
      existing.g += g * weight;
      existing.b += b * weight;
      existing.weight += weight;
    } else {
      buckets.set(key, { r: r * weight, g: g * weight, b: b * weight, weight });
    }
  }

  const sorted = Array.from(buckets.values())
    .sort((x, y) => y.weight - x.weight)
    .map((entry) => [
      entry.r / entry.weight,
      entry.g / entry.weight,
      entry.b / entry.weight,
    ] as [number, number, number]);

  const picked: Array<[number, number, number]> = [];
  for (const candidate of sorted) {
    if (picked.every((existing) => colorDistance(existing, candidate) >= 58)) {
      picked.push(candidate);
    }
    if (picked.length >= count) break;
  }

  // Relax threshold if we got fewer than `count` distinct colors
  if (picked.length < count) {
    for (const candidate of sorted) {
      if (picked.every((existing) => colorDistance(existing, candidate) >= 32)) {
        picked.push(candidate);
      }
      if (picked.length >= count) break;
    }
  }

  return picked.map(([r, g, b]) => rgbToHex(r, g, b));
}

export async function extractPaletteFromBlob(blob: Blob, count = 4): Promise<string[]> {
  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(blob);
      try {
        return extractFromImageElement(bitmap, count);
      } finally {
        bitmap.close();
      }
    }

    const url = URL.createObjectURL(blob);
    try {
      return await extractPaletteFromUrl(url, count);
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return DEFAULT_FALLBACK_SWATCHES;
  }
}

export function extractPaletteFromUrl(url: string, count = 4): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      try {
        resolve(extractFromImageElement(img, count));
      } catch {
        resolve([]);
      }
    };
    img.onerror = () => resolve([]);
    img.src = url;
  });
}

export function isDefaultFallbackSwatches(swatches: string[] | undefined): boolean {
  if (!swatches || swatches.length === 0) return true;
  if (swatches.length !== DEFAULT_FALLBACK_SWATCHES.length) return false;
  return swatches.every((hex, i) => hex.toUpperCase() === DEFAULT_FALLBACK_SWATCHES[i]);
}

export function mergeDistinctSwatches(lists: string[][], count = 4): string[] {
  const picked: Array<[number, number, number]> = [];
  const hexes: string[] = [];

  // Interleave colors round-robin so every artwork contributes its top tone
  const maxLen = lists.reduce((m, l) => Math.max(m, l.length), 0);
  for (let idx = 0; idx < maxLen; idx++) {
    for (const list of lists) {
      const hex = list[idx];
      if (!hex) continue;
      const rgb = parseHex(hex);
      if (!rgb) continue;
      if (picked.every((existing) => colorDistance(existing, rgb) >= 48)) {
        picked.push(rgb);
        hexes.push(hex.toUpperCase());
        if (hexes.length >= count) return hexes;
      }
    }
  }
  return hexes;
}
