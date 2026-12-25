'use client';

import { useEffect } from 'react';

/** Loads the 3D world after the text is on screen. */
export function Start() {
  useEffect(() => {
    let stop: (() => void) | undefined, gone = false;
    import('@/world/start').then((m) => { if (!gone) stop = m.startWorld(); });
    return () => { gone = true; stop?.(); };
  }, []);
  return null;
}
