/// <reference lib="webworker" />
import encode from '@jsquash/avif/encode';

interface AvifEncodeRequest {
  id: number;
  width: number;
  height: number;
  buffer: ArrayBuffer;
  quality: number;
}

/**
 * Off-main-thread AVIF encoder (libaom via WASM).
 * Keeps the admin UI responsive while large photos are compressed.
 */
self.onmessage = async (event: MessageEvent<AvifEncodeRequest>) => {
  const { id, width, height, buffer, quality } = event.data;
  try {
    const imageData = new ImageData(new Uint8ClampedArray(buffer), width, height);
    const output = await encode(imageData, {
      quality,
      speed: 6,
      subsample: 1,
      enableSharpYUV: true,
    });
    (self as unknown as Worker).postMessage({ id, ok: true, buffer: output }, [output]);
  } catch (error) {
    (self as unknown as Worker).postMessage({
      id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
