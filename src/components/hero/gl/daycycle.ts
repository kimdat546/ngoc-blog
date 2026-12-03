/**
 * Time of day → hand-picked grading keyframes (no LUT). Far layers (sky,
 * hills) shift strongly, near layers (characters, grass) only a little.
 * Full 24 h loop: day keys 05:30–18:36, then night (blue-violet, far layers
 * darker) until the next dawn. Hours before DAWN are treated as h + 24.
 */
type V3 = [number, number, number];
interface Key {
  h: number;
  farMul: V3; farAdd: V3; nearMul: V3; nearAdd: V3;
  farSat: number; nearSat: number;
  skyTop: V3; skyHor: V3; skyMix: number;
  glow: V3; glowStr: number;
  shadow: number; // cloud shadow strength on hills/grass
  rim: number; // back-light on blades
  night: number; // 0 day … 1 full night (stars, moon, fireflies, glow)
}

export const DAWN = 5.5;
export const DUSK = 18.6;
/** Sun is up 06:00–18:00; the moon 18:30 → 05:30 (+24). */
export const SUN = [6, 18] as const;
export const MOON = [18.5, 29.5] as const;

const DAY: Key[] = [
  { h: 5.5, farMul: [0.6, 0.6, 0.8], farAdd: [0.07, 0.04, 0.1], nearMul: [0.68, 0.66, 0.8], nearAdd: [0.03, 0.02, 0.05], farSat: 0.7, nearSat: 0.82,
    skyTop: [0.22, 0.27, 0.52], skyHor: [0.98, 0.62, 0.56], skyMix: 0.55, glow: [1, 0.6, 0.48], glowStr: 0.35, shadow: 0.05, rim: 0.3, night: 0.25 },
  { h: 6.6, farMul: [0.93, 0.8, 0.76], farAdd: [0.08, 0.04, 0.02], nearMul: [0.94, 0.85, 0.8], nearAdd: [0.03, 0.015, 0], farSat: 0.85, nearSat: 0.92,
    skyTop: [0.42, 0.58, 0.86], skyHor: [1, 0.76, 0.55], skyMix: 0.34, glow: [1, 0.72, 0.46], glowStr: 0.6, shadow: 0.12, rim: 0.6, night: 0 },
  { h: 8.2, farMul: [0.98, 0.98, 1.0], farAdd: [0.02, 0.02, 0.03], nearMul: [1, 0.98, 0.95], nearAdd: [0.01, 0.01, 0], farSat: 0.95, nearSat: 1,
    skyTop: [0.5, 0.7, 0.95], skyHor: [1, 0.92, 0.82], skyMix: 0.08, glow: [1, 0.88, 0.68], glowStr: 0.22, shadow: 0.28, rim: 0.35, night: 0 },
  { h: 12, farMul: [1, 1, 1], farAdd: [0, 0, 0], nearMul: [1.03, 1.03, 1.02], nearAdd: [0, 0, 0], farSat: 1, nearSat: 1.03,
    skyTop: [0.5, 0.7, 0.95], skyHor: [1, 1, 1], skyMix: 0, glow: [1, 0.95, 0.86], glowStr: 0.1, shadow: 0.36, rim: 0.2, night: 0 },
  { h: 15, farMul: [1, 0.97, 0.9], farAdd: [0.01, 0.005, 0], nearMul: [1.04, 1.0, 0.93], nearAdd: [0.01, 0.005, 0], farSat: 1.02, nearSat: 1.04,
    skyTop: [0.5, 0.68, 0.92], skyHor: [1, 0.93, 0.8], skyMix: 0.08, glow: [1, 0.86, 0.6], glowStr: 0.32, shadow: 0.3, rim: 0.4, night: 0 },
  { h: 16.75, farMul: [1.04, 0.87, 0.7], farAdd: [0.05, 0.02, 0], nearMul: [1.07, 0.93, 0.77], nearAdd: [0.02, 0.01, 0], farSat: 1.05, nearSat: 1.06,
    skyTop: [0.44, 0.55, 0.8], skyHor: [1, 0.72, 0.42], skyMix: 0.3, glow: [1, 0.7, 0.36], glowStr: 0.62, shadow: 0.2, rim: 0.85, night: 0 },
  { h: 17.75, farMul: [0.93, 0.66, 0.6], farAdd: [0.08, 0.02, 0.05], nearMul: [0.98, 0.77, 0.66], nearAdd: [0.03, 0.005, 0.01], farSat: 0.95, nearSat: 1,
    skyTop: [0.33, 0.3, 0.55], skyHor: [1, 0.5, 0.3], skyMix: 0.5, glow: [1, 0.5, 0.26], glowStr: 0.72, shadow: 0.05, rim: 1, night: 0 },
  { h: 18.6, farMul: [0.42, 0.45, 0.68], farAdd: [0.03, 0.02, 0.08], nearMul: [0.55, 0.55, 0.72], nearAdd: [0.01, 0.01, 0.03], farSat: 0.7, nearSat: 0.8,
    skyTop: [0.12, 0.15, 0.36], skyHor: [0.85, 0.45, 0.45], skyMix: 0.6, glow: [0.9, 0.45, 0.42], glowStr: 0.25, shadow: 0, rim: 0.15, night: 0.4 },
  { h: 19.6, farMul: [0.2, 0.23, 0.42], farAdd: [0.01, 0.015, 0.05], nearMul: [0.33, 0.35, 0.54], nearAdd: [0.01, 0.01, 0.03], farSat: 0.6, nearSat: 0.72,
    skyTop: [0.03, 0.05, 0.15], skyHor: [0.13, 0.17, 0.34], skyMix: 0.78, glow: [0.55, 0.66, 0.95], glowStr: 0.16, shadow: 0, rim: 0.2, night: 1 },
  { h: 28.8, farMul: [0.2, 0.23, 0.42], farAdd: [0.01, 0.015, 0.05], nearMul: [0.33, 0.35, 0.54], nearAdd: [0.01, 0.01, 0.03], farSat: 0.6, nearSat: 0.72,
    skyTop: [0.03, 0.05, 0.15], skyHor: [0.13, 0.17, 0.34], skyMix: 0.78, glow: [0.55, 0.66, 0.95], glowStr: 0.16, shadow: 0, rim: 0.2, night: 1 },
];

const K: Key[] = [...DAY, { ...DAY[0], h: DAWN + 24 }];

/** Wrap any hour into the [DAWN, DAWN + 24) loop. */
export function loopHour(h: number) {
  const x = (((h - DAWN) % 24) + 24) % 24;
  return x + DAWN;
}

export interface Grade {
  farMul: V3; farAdd: V3; nearMul: V3; nearAdd: V3; farSat: number; nearSat: number;
  skyTop: V3; skyHor: V3; skyMix: number; glow: V3; glowStr: number; shadow: number; rim: number; night: number;
  /** 0 at sunrise … 1 at sunset (outside → below horizon). */
  arc: number;
  /** 0 at moonrise … 1 at moonset. */
  moonArc: number;
}

const ss = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export function grade(hIn: number): Grade {
  const h = loopHour(hIn);
  let i = 0;
  while (i < K.length - 2 && h > K[i + 1].h) i++;
  const a = K[i], b = K[i + 1];
  const t = ss(Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))));
  const g = {} as Grade;
  for (const k of Object.keys(a) as (keyof Key)[]) {
    if (k === 'h') continue;
    const va = a[k], vb = b[k];
    (g as unknown as Record<string, unknown>)[k] = Array.isArray(va) ? lerp3(va as V3, vb as V3, t) : lerp(va as number, vb as number, t);
  }
  g.arc = (h - SUN[0]) / (SUN[1] - SUN[0]);
  g.moonArc = (h - MOON[0]) / (MOON[1] - MOON[0]);
  return g;
}

/** Current hour (fractional) in Asia/Ho_Chi_Minh. */
export function vnHour(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d);
  const n = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return n('hour') + n('minute') / 60 + n('second') / 3600;
}
