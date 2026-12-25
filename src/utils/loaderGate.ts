/**
 * Lightweight handshake between ApertureLoader and UnifiedCameraHome so the
 * 3D camera wireframe-first intro begins only when the loader actually reveals
 * the page (instead of finishing unseen behind the opaque loading screen).
 */
let revealed = false;
const listeners = new Set<() => void>();

export function isLoaderRevealed(): boolean {
  return revealed;
}

export function markLoaderRevealed(): void {
  if (revealed) return;
  revealed = true;
  listeners.forEach((cb) => cb());
  listeners.clear();
}

export function onLoaderRevealed(cb: () => void): () => void {
  if (revealed) {
    cb();
    return () => undefined;
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
