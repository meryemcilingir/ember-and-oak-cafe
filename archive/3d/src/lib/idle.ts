/**
 * Resolves once the page has loaded and the main thread is idle (or after `timeout` ms at most).
 * Heavy, optional work — like starting three.js — waits for this so it never competes with the
 * first paint, the largest image or the visitor's first tap. The photo fallback covers the wait.
 */
export async function whenIdle(timeout = 2500): Promise<void> {
  if (document.readyState !== 'complete') {
    await new Promise<void>((r) => addEventListener('load', () => r(), { once: true }));
  }
  await new Promise<void>((r) => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => r(), { timeout });
    else setTimeout(r, 200);
  });
}
