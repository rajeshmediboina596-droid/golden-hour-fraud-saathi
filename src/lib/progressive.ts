import { useEffect, useState } from 'react';

type IdleHandle = number;
const idle = (cb: () => void, timeout: number): IdleHandle =>
  typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(cb, { timeout }) : window.setTimeout(cb, 60);
const cancelIdle = (h: IdleHandle) => (typeof window.cancelIdleCallback === 'function' ? window.cancelIdleCallback(h) : window.clearTimeout(h));

const WAKE = ['scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown'] as const;

/**
 * How many of `total` below-the-fold blocks to render. The first screen paints alone; the rest are
 * added one per idle moment (small tasks instead of one long one on slow phones), or all at once as
 * soon as the person scrolls, taps or presses a key.
 */
export function useProgressive(total: number, enabled: boolean): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!enabled || shown >= total) return;
    const all = () => setShown(total);
    const id = idle(() => setShown((n) => Math.min(total, n + 1)), 1500);
    for (const e of WAKE) window.addEventListener(e, all, { passive: true, once: true });
    return () => {
      cancelIdle(id);
      for (const e of WAKE) window.removeEventListener(e, all);
    };
  }, [shown, total, enabled]);
  return enabled ? shown : total;
}
