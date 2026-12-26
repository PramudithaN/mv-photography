const preloadedUrls = new Set<string>();
const pinnedImages: HTMLImageElement[] = [];
const MAX_PINNED_IMAGES = 96;

function normalizeUrl(url?: string): string {
  return (url || '').trim();
}

function pinImageElement(img: HTMLImageElement): void {
  pinnedImages.push(img);
  if (pinnedImages.length > MAX_PINNED_IMAGES) {
    pinnedImages.shift();
  }
}

export function isImagePreloaded(url?: string): boolean {
  const clean = normalizeUrl(url);
  return clean.length > 0 && preloadedUrls.has(clean);
}

export function markImagePreloaded(url?: string): void {
  const clean = normalizeUrl(url);
  if (clean) {
    preloadedUrls.add(clean);
  }
}

function decodeSafely(img: HTMLImageElement): Promise<void> {
  if (typeof img.decode === 'function') {
    return img.decode().catch(() => undefined);
  }
  return Promise.resolve();
}

/**
 * Preloads and GPU-decodes a batch of image URLs so the browser bitmap cache is
 * warm before revealing a page. Resolves cleanly on individual errors or once
 * the safety timeout expires so a slow or broken asset never blocks the site.
 */
export function preloadImages(
  urls: string[],
  onProgress?: (loaded: number, total: number) => void,
  timeoutMs = 8000
): Promise<void> {
  const uniqueUrls = Array.from(
    new Set(urls.map((u) => normalizeUrl(u)).filter(Boolean))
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

    const markDone = (url?: string, img?: HTMLImageElement) => {
      if (url && img && img.naturalWidth > 0) {
        preloadedUrls.add(url);
        pinImageElement(img);
      }
      if (settled) return;
      doneCount += 1;
      onProgress?.(doneCount, total);
      if (doneCount >= total) {
        finish();
      }
    };

    uniqueUrls.forEach((url) => {
      if (preloadedUrls.has(url)) {
        markDone();
        return;
      }

      const img = new Image();
      img.decoding = 'async';
      let counted = false;

      const completeWithDecode = (succeeded: boolean) => {
        if (counted) return;
        counted = true;
        if (!succeeded) {
          markDone();
          return;
        }
        void decodeSafely(img).finally(() => {
          markDone(url, img);
        });
      };

      img.onload = () => completeWithDecode(true);
      img.onerror = () => completeWithDecode(false);
      img.src = url;

      if (img.complete && img.naturalWidth > 0) {
        completeWithDecode(true);
      }
    });
  });
}

/**
 * Waits for all eager and near-viewport `<img>` elements currently rendered inside
 * `root` (e.g. `<main>`) to finish network loading and bitmap decoding before reveal.
 */
export function waitForVisibleDomImages(
  root: ParentNode | null,
  timeoutMs = 7000
): Promise<void> {
  if (!root || typeof window === 'undefined') {
    return Promise.resolve();
  }

  const allImgs = Array.from(root.querySelectorAll('img'));
  if (allImgs.length === 0) {
    return Promise.resolve();
  }

  const viewportCutoff = Math.max(900, window.innerHeight * 1.45);
  const targetImgs = allImgs.filter((img) => {
    const src = img.getAttribute('src');
    if (!src || !src.trim()) return false;
    // Skip responsive duplicates inside `display: none` containers (e.g. mobile vs desktop grids)
    const boxHost = img.parentElement ?? img;
    if (boxHost.getClientRects().length === 0) return false;
    if (img.loading === 'eager' || img.getAttribute('fetchpriority') === 'high') {
      return true;
    }
    const rect = boxHost.getBoundingClientRect();
    return rect.top < viewportCutoff;
  });

  if (targetImgs.length === 0) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    let remaining = targetImgs.length;

    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };

    const timer = window.setTimeout(finish, timeoutMs);

    const onOneReady = (img: HTMLImageElement) => {
      const resolvedSrc = img.currentSrc || img.getAttribute('src') || '';
      if (img.naturalWidth > 0 && resolvedSrc) {
        markImagePreloaded(resolvedSrc);
      }
      if (settled) return;
      remaining -= 1;
      if (remaining <= 0) {
        finish();
      }
    };

    targetImgs.forEach((img) => {
      if (img.loading === 'lazy') {
        img.loading = 'eager';
      }

      if (img.complete) {
        if (img.naturalWidth > 0) {
          void decodeSafely(img).finally(() => onOneReady(img));
        } else {
          onOneReady(img);
        }
        return;
      }

      let handled = false;
      const handleDone = (ok: boolean) => {
        if (handled) return;
        handled = true;
        img.removeEventListener('load', onLoad);
        img.removeEventListener('error', onError);
        if (ok && img.naturalWidth > 0) {
          void decodeSafely(img).finally(() => onOneReady(img));
        } else {
          onOneReady(img);
        }
      };
      const onLoad = () => handleDone(true);
      const onError = () => handleDone(false);

      img.addEventListener('load', onLoad, { once: true });
      img.addEventListener('error', onError, { once: true });
    });
  });
}
