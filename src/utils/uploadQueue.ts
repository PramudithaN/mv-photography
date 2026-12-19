/**
 * Controlled-concurrency runner for dynamic batch image uploads.
 * Keeps browser memory flat on large DSLR shoots (e.g., 50-150+ files)
 * while staying fast for small sets.
 */
export async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  signal: AbortSignal,
  worker: (item: T, index: number) => Promise<void>
): Promise<void> {
  let cursor = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);

  const runners = Array.from({ length: workerCount }, async () => {
    while (cursor < items.length) {
      if (signal.aborted) return;
      const currentIndex = cursor++;
      await worker(items[currentIndex], currentIndex);
    }
  });

  await Promise.all(runners);
}
