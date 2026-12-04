'use client';

import { useEffect } from 'react';
import { currentSky } from '../hero/daycycle';

/** Clears the retired quiet-mode flag and sets html[data-lp-sky="day|night"] (Vietnam time, honours ?t=) so the sections below the hero follow the hero's hour. */
export default function SkyPhase() {
  useEffect(() => {
    // the old "Tắt tuyết" quiet mode is gone: drop stale flags so nobody stays stuck with snow off
    // (this runs before the hero's effects, which still read lp-quiet)
    try { localStorage.removeItem('lp-quiet'); } catch {}
    delete document.documentElement.dataset.quiet;
    const upd = () => {
      const s = currentSky();
      document.documentElement.dataset.lpSky = s.night > 0.5 ? 'night' : 'day';
    };
    upd();
    const id = window.setInterval(upd, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return null;
}
