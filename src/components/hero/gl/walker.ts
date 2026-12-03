/**
 * The little wooden-mask spirit's stroll (self-contained; the engine only reads
 * the returned pose). It walks slowly from the foot of the hill (its home spot)
 * up the grassy slope toward the tree, pauses to look around, then walks back.
 * Everything is a pure function of the clock, so it needs no state and stays
 * smooth when frames are skipped (30 fps cap) or the loop pauses off-screen.
 *
 * Offsets are in frame px (the 2752×1536 painting), relative to the spirit's
 * placement in layout.ts. The ground rises to the right (grass top edge goes
 * from row ≈250 on the left to ≈70 on the right), so y follows that slope.
 */

export interface SpiritPose {
  dx: number; // frame px
  dy: number;
  scale: number; // a touch smaller further up the slope
  rot: number; // degrees
  flip: boolean; // face left
  moving: boolean;
  dir: number; // −1 / 0 / 1
  /** foot position offset for the grass brush (frame px, relative to the rect's bottom centre) */
  stepLift: number;
}

type Seg = { kind: 'walk'; from: number; to: number; dur: number } | { kind: 'pause'; at: number; dur: number; look: number };

// 0 = home at the foot of the hill, 1 = up the slope toward the tree.
const ROUTE: Seg[] = [
  { kind: 'pause', at: 0, dur: 7, look: 1 },
  { kind: 'walk', from: 0, to: 0.45, dur: 26 },
  { kind: 'pause', at: 0.45, dur: 4.5, look: 2 },
  { kind: 'walk', from: 0.45, to: 1, dur: 30 },
  { kind: 'pause', at: 1, dur: 6, look: 3 },
  { kind: 'walk', from: 1, to: 0.25, dur: 40 },
  { kind: 'pause', at: 0.25, dur: 3.5, look: 1 },
  { kind: 'walk', from: 0.25, to: 0, dur: 14 },
];
const CYCLE = ROUTE.reduce((s, r) => s + r.dur, 0);

const smooth = (t: number) => t * t * (3 - 2 * t);
// eased walk: gentle start/stop but mostly constant pace
const ease = (t: number) => {
  const e = 0.18;
  if (t < e) return (t * t) / (2 * e * (1 - e));
  if (t > 1 - e) return 1 - ((1 - t) * (1 - t)) / (2 * e * (1 - e));
  return (t - e / 2) / (1 - e);
};

/**
 * @param clock  seconds since start
 * @param span   [run, rise] frame px from home to the top of the route (rise < 0 = up)
 */
export function spiritPose(clock: number, span: [number, number]): SpiritPose {
  let t = ((clock + 2) % CYCLE + CYCLE) % CYCLE;
  let seg = ROUTE[0];
  for (const s of ROUTE) {
    if (t < s.dur) { seg = s; break; }
    t -= s.dur;
  }
  const [run, rise] = span;
  const stepLen = 26; // frame px per step
  if (seg.kind === 'walk') {
    const u = ease(t / seg.dur);
    const k = seg.from + (seg.to - seg.from) * u;
    const dir = Math.sign(seg.to - seg.from) * Math.sign(run || 1); // screen direction
    const dist = Math.abs(seg.to - seg.from) * Math.hypot(run, rise) * u;
    const ph = (dist / stepLen) * Math.PI;
    // a gentle hop on every step, body leaning into the walk and rocking side to side
    const bob = Math.abs(Math.sin(ph));
    // speed fades in/out with the ease, so the bob does too
    const pace = Math.min(1, Math.min(t, seg.dur - t) / 1.2);
    return {
      dx: run * k,
      dy: rise * k - bob * 7 * pace,
      scale: 1 - 0.08 * k,
      rot: (dir * 3 + Math.sin(ph) * 4) * pace,
      flip: dir < 0,
      moving: true,
      dir,
      stepLift: bob * pace,
    };
  }
  // pause: stand, then look around (turn the other way for a moment, small tilts)
  const k = seg.at;
  const lastDir = (k >= 1 ? 1 : k <= 0 ? -1 : 1) * Math.sign(run || 1);
  const p = t / seg.dur;
  let flip = lastDir < 0;
  let rot = Math.sin(t * 1.7) * 2.5 * smooth(Math.min(1, p * 4));
  if (seg.look >= 2 && p > 0.35 && p < 0.7) flip = !flip; // glance back
  if (seg.look >= 3) rot += Math.sin(t * 0.9) * 4;
  return { dx: run * k, dy: rise * k, scale: 1 - 0.08 * k, rot, flip, moving: false, dir: 0, stepLift: 0 };
}

/** Route span per framing: landscape walks up the long slope; portrait only shows a narrow strip. */
export const SPIRIT_SPAN_LANDSCAPE: [number, number] = [900, -110];
export const SPIRIT_SPAN_PORTRAIT: [number, number] = [-95, -6];
