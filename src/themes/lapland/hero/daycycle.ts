import { vnParts } from '@/lib/seasonalTheme';

/**
 * Lapland light by Vietnam time (Lapland in December is polar night, but the
 * sky follows the reader's clock):
 *   07:00–15:30 polar day · 15:30–18:00 blue hour · 18:00–05:30 aurora night ·
 *   05:30–07:00 blue dawn.
 * 24/12 18:00 → 25/12 05:30: special aurora (stronger, taller, violet-pink
 * crests, shooting stars).
 */
export interface Sky {
  hour: number;
  /** 0 day … 1 full night (sky texture, grading) */
  night: number;
  /** blue-hour tint strength (cobalt grade, rose horizon) */
  blue: number;
  /** cabin windows + fairy lights */
  lights: number;
  aurora: number;
  stars: number;
  xmas: boolean;
  phase: 'day' | 'blue' | 'night' | 'dawn';
}

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function skyAt(hour: number, xmas = false): Sky {
  const h = ((hour % 24) + 24) % 24;
  let night = 0, blue = 0, lights = 0.12, aurora = 0, stars = 0;
  let phase: Sky['phase'] = 'day';
  if (h >= 14.75 && h < 15.5) {
    // the polar day fades into the blue hour
    blue = ss(14.75, 15.5, h);
    lights = 0.12 + 0.5 * ss(15.0, 15.5, h);
  } else if (h >= 15.5 && h < 18) {
    phase = 'blue';
    blue = 1;
    night = ss(16.6, 18, h) * 0.85;
    lights = 0.62 + 0.38 * ss(15.5, 16.5, h);
    aurora = ss(17.2, 18, h) * 0.45;
    stars = ss(16.8, 18, h) * 0.7;
  } else if (h >= 18 || h < 5.5) {
    phase = 'night';
    night = 1; lights = 1; aurora = 1; stars = 1;
    blue = h >= 18 ? 1 - ss(18, 19, h) : 0;
  } else if (h >= 5.5 && h < 7) {
    phase = 'dawn';
    night = 1 - ss(5.5, 7, h);
    blue = 1 - ss(6.2, 7, h);
    lights = 1 - 0.88 * ss(6, 7, h);
    aurora = 1 - ss(5.5, 6.2, h);
    stars = 1 - ss(5.5, 6.6, h);
  }
  return { hour: h, night, blue, lights, aurora, stars, xmas: xmas && aurora > 0, phase };
}

/** True from 24/12 18:00 to 25/12 05:30 (Vietnam time). */
export function isXmasNight(m: number, d: number, h: number) {
  return m === 12 && ((d === 24 && h >= 18) || (d === 25 && h < 5.5));
}

/**
 * Current sky, honouring the dev params:
 *   ?t=HH:MM, ?t=24-12T21:00 (day-month + time), ?aurora=xmas|max
 */
export function currentSky(search = typeof window !== 'undefined' ? window.location.search : '', now = new Date()): Sky & { auroraBoost: number } {
  const q = new URLSearchParams(search);
  let { m, d, h } = vnParts(now);
  const t = q.get('t');
  const full = t?.match(/^(\d{1,2})-(\d{1,2})T(\d{1,2}):(\d{2})$/);
  const hm = t?.match(/^(\d{1,2}):(\d{2})$/);
  if (full) { d = +full[1]; m = +full[2]; h = +full[3] + +full[4] / 60; }
  else if (hm) h = +hm[1] + +hm[2] / 60;
  const a = q.get('aurora');
  const xmas = a === 'xmas' || isXmasNight(m, d, h);
  const sky = skyAt(h, xmas);
  if (a === 'xmas' && sky.aurora === 0) {
    // forcing the Christmas aurora in daytime makes no sense: jump to 21:00
    return { ...skyAt(21, true), auroraBoost: 1 };
  }
  return { ...sky, auroraBoost: a === 'max' ? 1 : 0 };
}

/** Sky status line (window-sill strip). */
export function skyLabel(s: Sky) {
  if (s.xmas) return 'Đêm Giáng sinh, trời đẹp lạ';
  if (s.phase === 'night') return 'Cực quang đang nhảy múa';
  if (s.phase === 'blue') return 'Trời xanh như mực';
  if (s.phase === 'dawn') return 'Trời đang hửng xanh';
  return 'Mặt trời chỉ ló một chút';
}

/**
 * Night / blue-hour grade of a painted layer: rgb' = rgb·mul + add·alpha. The single source for the
 * GL sprite shader (engine.ts) and the static DOM stage (SVG feColorMatrix in LaplandScene), so the
 * canvas fade-in over the static stage shows no colour jump. `warm` adds the cabin's warm light on
 * the characters (× lights × night), as in SPRITE_FS. Self-contained: LaplandScene inlines it
 * (toString) into the pre-paint script.
 */
export function gradeAt(night: number, blue: number, depth: number, warm = 0, lights = 0) {
  const bm = [0.64, 0.72, 1.0], ba = [0.0, 0.02, 0.07];
  const nm = [0.30, 0.37, 0.58], na = [0.012, 0.025, 0.065];
  const wm = [0.30, 0.17, 0.04];
  const mx = (a: number, b: number, t: number) => a + (b - a) * t;
  // far layers sit in more haze at night
  const nn = Math.min(1, night * (1 + 0.1 * (1 - depth)));
  const mul = [0, 1, 2].map((i) => mx(mx(1, bm[i], blue), nm[i], nn) + wm[i] * warm * lights * night) as [number, number, number];
  const add = [0, 1, 2].map((i) => mx(mx(0, ba[i], blue), na[i], nn)) as [number, number, number];
  return { mul, add };
}
