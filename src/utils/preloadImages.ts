/**
 * Preloads and decodes a batch of image URLs so the browser cache is warm
 * before revealing the page. Resolves cleanly on individual errors or once
 * the safety timeout expires so a slow/broken asset never blocks the site.
 */
export function preloadImages(
  urls: string[],
  onProgress?: (loaded: number, total: number) => void,
  timeoutMs = 8000
): Promise<void> {
  const uniqueUrls = Array.from(
    new Set(urls.map((u) => (u || '').trim()).filter(Boolean))
  );

  const total = uniqueUrls.length;
  if (total === 0) {
    onProgress?.(1, 1);
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    let doneCount = 0;

    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      onProgress?.(total, total);
      resolve();
    };

    const timer = window.setTimeout(finish, timeoutMs);

    const markDone = () => {
      if (settled) return;
      doneCount += 1;
      onProgress?.(doneCount, total);
      if (doneCount >= total) {
        finish();
      }
    };

    uniqueUrls.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      let counted = false;
      const once = () => {
        if (counted) return;
        counted = true;
        markDone();
      };

      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => undefined).finally(once);
        } else {
          once();
        }
      };
      img.onerror = once;
      img.src = url;

      if (img.complete && img.naturalWidth > 0) {
        once();
      }
    });
  });
}
