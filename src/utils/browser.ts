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
}
