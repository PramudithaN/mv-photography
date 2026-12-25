/**
 * Lightweight browser / engine detection for targeted WebKit/Safari
 * GPU & compositor optimizations (macOS Safari and all iOS/iPadOS browsers).
 */
export function isWebKitEngine(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIOSWebKit =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|FxiOS/.test(ua);
  return isIOSWebKit || isSafari;
}

export function initBrowserPerfHints(): void {
  if (typeof document === 'undefined') return;
  if (isWebKitEngine()) {
    document.documentElement.classList.add('is-webkit');
  }

  // Generate a tiny static 128x128 film-grain tile once on boot instead of
  // running a full-viewport fixed SVG <feTurbulence> filter every frame.
  try {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    document.documentElement.style.setProperty('--film-grain-tile', `url("${canvas.toDataURL('image/png')}")`);
  } catch {
    // Graceful fallback: no grain overlay if canvas is blocked
  }
}
