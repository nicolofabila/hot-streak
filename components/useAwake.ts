import { useEffect } from 'react';

/** Keeps the screen on while `on`. Phones drop the lock whenever the page is hidden, so it is asked for again. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null, asking = false, live = true;
    const ask = async () => {
      if (asking || document.hidden || (lock && !lock.released)) return;
      asking = true;
      try {
        const got = await navigator.wakeLock.request('screen');
        if (live) lock = got; else void got.release();
      } catch { /* low power mode, or the browser wants a tap first: the next tap tries again */ }
      asking = false;
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    addEventListener('pointerdown', ask);
    return () => { live = false; document.removeEventListener('visibilitychange', ask); removeEventListener('pointerdown', ask); void lock?.release(); };
  }, [on]);
}
