/**
 * Lightweight handshake between ApertureLoader and UnifiedCameraHome so:
 * 1. On the homepage, the loader waits briefly for the 3D camera GLB to be ready
 *    (up to a short safety cap) so there is zero empty gap after reveal.
 * 2. The 3D camera wireframe-first intro begins the exact moment the loader
 *    fades out — never behind the opaque loading screen.
 */
let revealed = false;
let modelReady = false;
const revealListeners = new Set<() => void>();
const modelListeners = new Set<() => void>();

export function isLoaderRevealed(): boolean {
  return revealed;
}

export function markLoaderRevealed(): void {
  if (revealed) return;
  revealed = true;
  revealListeners.forEach((cb) => cb());
  revealListeners.clear();
}

export function onLoaderRevealed(cb: () => void): () => void {
  if (revealed) {
    cb();
    return () => undefined;
  }
  revealListeners.add(cb);
  return () => {
    revealListeners.delete(cb);
  };
}

export function markModelReady(): void {
  if (modelReady) return;
  modelReady = true;
  modelListeners.forEach((cb) => cb());
  modelListeners.clear();
}

export function waitForModelReady(timeoutMs = 2600): Promise<void> {
  if (modelReady) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      modelListeners.delete(finish);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    modelListeners.add(finish);
  });
}
