'use client';

import { useEffect } from 'react';
import { currentSky } from '../hero/daycycle';

/** Sets html[data-lp-sky="day|night"] (Vietnam time, honours ?t=) so the sections below the hero follow the hero's hour. */
export default function SkyPhase() {
  useEffect(() => {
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
