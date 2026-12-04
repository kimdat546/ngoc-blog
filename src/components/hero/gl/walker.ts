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
  /** vertical squash about the feet (1 = none; width grows to keep volume) */
  squash: number;
  flip: boolean; // mirror the sprite (the art faces LEFT natively, so flip = face right)
  moving: boolean;
  dir: number; // −1 / 0 / 1
  /** foot position offset for the grass brush (frame px, relative to the rect's bottom centre) */
  stepLift: number;
  /** what the body is doing (picks the sprite frames) */
  state: 'walk' | 'idle' | 'look';
  /** seconds in the current state */
  stateT: number;
  /** frame px walked in the current walk (drives the walk-cycle frame) */
  dist: number;
}

type Seg = { kind: 'walk'; from: number; to: number; dur: number } | { kind: 'pause'; at: number; dur: number; look: number };

// 0 = home at the foot of the hill, 1 = up the slope toward the tree.
const ROUTE: Seg[] = [
  { kind: 'pause', at: 0, dur: 7, look: 1 },
  { kind: 'walk', from: 0, to: 0.45, dur: 40 },
  { kind: 'pause', at: 0.45, dur: 4.5, look: 2 },
  { kind: 'walk', from: 0.45, to: 1, dur: 46 },
  { kind: 'pause', at: 1, dur: 6, look: 3 },
  { kind: 'walk', from: 1, to: 0.25, dur: 60 },
  { kind: 'pause', at: 0.25, dur: 3.5, look: 1 },
  { kind: 'walk', from: 0.25, to: 0, dur: 22 },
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
export function spiritPose(clock: number, span: [number, number], drawnCycle = false): SpiritPose {
  // with a drawn walk cycle the art carries the step; keep only a hint of the procedural bob/sway
  const art = drawnCycle ? 0.3 : 1;
  let t = ((clock + 2) % CYCLE + CYCLE) % CYCLE;
  let seg = ROUTE[0];
  let prevWalk: Seg | null = null;
  for (const s of ROUTE) {
    if (t < s.dur) { seg = s; break; }
    if (s.kind === 'walk') prevWalk = s;
    t -= s.dur;
  }
  // the pause at the start of the cycle follows the last walk of the route (wrap-around)
  if (!prevWalk) prevWalk = [...ROUTE].reverse().find((s) => s.kind === 'walk') ?? null;
  const [run, rise] = span;
  // A small, short-legged spirit WADDLES: no hop. Each step it rocks over onto the
  // stance leg (rotation about the feet, alternating sides), with a tiny settle at
  // each footfall; short, slow, deliberate steps and a slight forward lean.
  const stepLen = 16; // frame px per step (short stride)
  if (seg.kind === 'walk') {
    const u = ease(t / seg.dur);
    const k = seg.from + (seg.to - seg.from) * u;
    const dir = Math.sign(seg.to - seg.from) * Math.sign(run || 1); // screen direction
    const dist = Math.abs(seg.to - seg.from) * Math.hypot(run, rise) * u;
    const ph = dist / stepLen; // steps taken
    const f = ph - Math.floor(ph); // 0 = footfall
    // rock: sin alternates sign every step; shaped so it lingers on the stance leg
    // and eases through upright between steps
    const sn = Math.sin(ph * Math.PI);
    const rock = Math.sign(sn) * Math.pow(Math.abs(sn), 0.65);
    // footfall settle: 1 at contact, gone by mid-step
    const settle = Math.pow(1 - f, 3) * (Math.floor(ph) > 0 ? 1 : 0);
    // speed fades in/out with the ease, so the waddle does too
    const pace = Math.min(1, Math.min(t, seg.dur - t) / 1.6);
    return {
      dx: run * k,
      dy: rise * k + settle * 1.6 * pace * art, // +y = down: sinks 1–2 px onto the foot
      scale: 1 - 0.08 * k,
      rot: (dir * 2.5 + rock * 5 * art) * pace,
      squash: 1 - settle * 0.03 * pace * art,
      flip: dir > 0, // art faces left → mirror when walking right
      moving: true,
      dir,
      stepLift: settle * pace * 0.25,
      state: 'walk',
      stateT: t,
      dist,
    };
  }
  // pause: stand, then look around (turn the other way for a moment, small tilts)
  const k = seg.at;
  // keep facing the way it was walking (screen direction)
  const lastDir = (prevWalk && prevWalk.kind === 'walk' ? Math.sign(prevWalk.to - prevWalk.from) : 1) * Math.sign(run || 1);
  const p = t / seg.dur;
  let flip = lastDir > 0;
  // a brief still beat after stopping, then a slow idle sway
  let rot = Math.sin((t - 0.9) * 1.2) * 2 * smooth(Math.min(1, Math.max(0, (t - 0.9) / 1.2)));
  const glance = seg.look >= 2 && p > 0.35 && p < 0.7;
  if (glance) flip = !flip; // glance back
  if (seg.look >= 3) rot += Math.sin(t * 0.9) * 4;
  return {
    dx: run * k, dy: rise * k, scale: 1 - 0.08 * k, rot, squash: 1, flip, moving: false, dir: 0, stepLift: 0,
    state: glance || seg.look >= 3 ? 'look' : 'idle', stateT: t, dist: 0,
  };
}

/** Route span per framing: landscape walks up the long slope; portrait only shows a narrow strip. */
export const SPIRIT_SPAN_LANDSCAPE: [number, number] = [900, -110];
export const SPIRIT_SPAN_PORTRAIT: [number, number] = [-95, -6];

/* ---------- walk-cycle sprite (optional) ---------- */
// Frames come from spiritFrames.json (written by scripts/spirit-frames.py). The
// walk cycle covers one stride (two steps) and advances with distance walked, so
// feet never slide; idle/look loop on time. Returns null → use the single sprite.
export const STRIDE = 52; // frame px per walk cycle (= 2 steps of walker's stepLen)

export interface SpiritFrameSet { walk: string[]; idle: string[]; look: string[] }

export function spiritFrame(pose: SpiritPose, f: SpiritFrameSet): string | null {
  if (!f.walk.length) return null;
  if (pose.state === 'walk') {
    const n = f.walk.length;
    return f.walk[Math.floor(((pose.dist % STRIDE) / STRIDE) * n) % n];
  }
  const seq = (pose.state === 'look' && f.look.length ? f.look : f.idle.length ? f.idle : [f.walk[0]]);
  // idle breathes slowly, look-around plays a little faster and holds the last frame
  if (pose.state === 'look' && f.look.length) return seq[Math.min(seq.length - 1, Math.floor(pose.stateT * 5))];
  return seq[Math.floor(pose.stateT * 3) % seq.length];
}
