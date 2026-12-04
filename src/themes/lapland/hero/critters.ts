import { uploadTexture, type Tex } from '@/components/hero/gl/core';
import { LAYOUT, Mode, Key, rectOf, iglooGround } from './layout';

/**
 * Hero extras on the snow (kept out of engine.ts so the compositor stays small):
 *  - glass igloo at the far forest edge: day painting graded like the scene, the lit night painting
 *    cross-faded over it on the same outline (lightly graded so the glow stays warm), plus its fairy
 *    lights in three groups twinkling softly;
 *  - reindeer pair: the adult switches stand ↔ graze (frames swap in place, never blended) with a tiny
 *    breathing sway and an occasional twitch; the calf trots a few steps now and then, flipped when it
 *    walks right (the art faces left). Both graded like the scene (depth of their layer).
 * Static DOM stage (LaplandScene) shows the same layers: igloo day/night and the standing adult + calf.
 */

type Rect = readonly [number, number, number, number];
export interface CritterHost {
  gl: WebGL2RenderingContext;
  mode: () => Mode;
  tex: Record<string, Tex>;
  /** CSS px rect of a frame-px box, with the parallax of layer `id` */
  rect: (id: 'igloo' | 'reindeer' | 'calf', x: number, y: number, w: number, h: number) => Rect;
  draw: (o: { tex: Tex; rect: Rect; alpha?: number; depth?: number; angle?: number; pivot?: [number, number]; flip?: boolean; night?: number; warm?: number }) => void;
  night: () => number;
  lights: () => number;
}

const LIGHTS = ['igloo-lights-0', 'igloo-lights-1', 'igloo-lights-2'] as const;

/** Extra textures (key, frame-px width) the engine should load for a frame. */
export function critterFiles(mode: Mode): [Key, number][] {
  const l = LAYOUT[mode].layers;
  return [['igloo-night', l.igloo.w], ...LIGHTS.map((k) => [k as Key, l.igloo.w] as [Key, number]), ['reindeer-graze', l.reindeer.w]];
}

/** Soft radial blob (white core → transparent), tinted per use: contact shadow, snow drift, glow spill. */
function blob(gl: WebGL2RenderingContext, rgb: string, core: number) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 64;
  const c = cv.getContext('2d')!;
  c.setTransform(1, 0, 0, 0.5, 0, 0); // ellipse = circle squashed
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(core, `rgba(${rgb},0.75)`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return uploadTexture(gl, cv as unknown as HTMLImageElement);
}

export function createCritters(h: CritterHost) {
  const fx = { shadow: blob(h.gl, '60,72,104', 0.35), drift: blob(h.gl, '246,248,252', 0.55), glow: blob(h.gl, '255,196,112', 0.2) };
  let time = 0;
  // adult
  let graze = false, nextPose = 4 + Math.random() * 5, twitch = -1, nextTwitch = 3 + Math.random() * 4;
  // calf: offset from its placement (frame px), target, facing
  let cx = 0, target = 0, flip = false, gait = 0, nextTrot = 3 + Math.random() * 5;

  const step = (dt: number) => {
    time += dt;
    nextPose -= dt;
    if (nextPose <= 0) { graze = !graze; nextPose = graze ? 6 + Math.random() * 7 : 4 + Math.random() * 6; }
    nextTwitch -= dt;
    if (twitch >= 0) { twitch += dt; if (twitch > 0.22) twitch = -1; }
    if (nextTwitch <= 0) { twitch = 0; nextTwitch = 3.5 + Math.random() * 5; }

    const lay = LAYOUT[h.mode()];
    const [lo, hi] = lay.calf;
    const base = lay.layers.calf.x;
    if (Math.abs(target - cx) > 0.5) {
      const dir = Math.sign(target - cx);
      flip = dir > 0;
      cx += dir * Math.min(Math.abs(target - cx), 60 * dt);
      gait += dt * 9;
    } else {
      gait = 0;
      nextTrot -= dt;
      if (nextTrot <= 0) {
        // a few steps, at least 35 px, inside the range
        let t = lo - base + Math.random() * (hi - lo);
        if (Math.abs(t - cx) < 35) t = cx + (t > cx ? 35 : -35);
        target = Math.max(lo - base, Math.min(hi - base, t));
        nextTrot = 6 + Math.random() * 8;
      }
    }
  };

  const drawIgloo = () => {
    const p = LAYOUT[h.mode()].layers.igloo;
    const [x, y, w, ht] = rectOf(p);
    const r = h.rect('igloo', x, y, w, ht);
    const n = h.night();
    const gr = iglooGround(p);
    const at = (b: readonly [number, number, number, number]) => h.rect('igloo', b[0], b[1], b[2], b[3]);
    // ground: contact shadow (fainter at night), warm glow spill on the snow at night
    h.draw({ tex: fx.shadow, rect: at(gr.shadow), alpha: 0.32 * (1 - n * 0.4), depth: 0.28 });
    if (n > 0.01) h.draw({ tex: fx.glow, rect: at(gr.glow), alpha: 0.55 * n, depth: 0, night: 0 });
    h.draw({ tex: h.tex[p.key], rect: r, depth: 0.28 });
    if (n > 0.01) h.draw({ tex: h.tex['igloo-night'], rect: r, alpha: n, depth: 0.28, night: n * 0.35 });
    // snow drift over the base edge, so the dome sits in the snow (no hard cut-out line)
    h.draw({ tex: fx.drift, rect: at(gr.drift), alpha: 0.9, depth: 0.28 });
    const l = Math.max(n, h.lights());
    if (l > 0.05) {
      LIGHTS.forEach((k, i) => {
        const tw = 0.6 + 0.4 * Math.sin(time * (1.3 + i * 0.37) + i * 2.1);
        h.draw({ tex: h.tex[k], rect: r, alpha: l * tw, depth: 0, night: 0 });
      });
    }
  };

  const drawReindeer = () => {
    const lay = LAYOUT[h.mode()].layers;
    // adult: graze/stand share the crop box (aligned on rump + hooves), so they swap in place
    {
      const p = lay.reindeer;
      const [x, y, w, ht] = rectOf(p);
      const br = Math.sin(time * (graze ? 2.2 : 1.3)) * (graze ? 0.006 : 0.004);
      const tw = twitch >= 0 ? Math.sin((twitch / 0.22) * Math.PI * 2) * 0.012 : 0;
      const r = h.rect('reindeer', x, y - ht * br, w, ht * (1 + br));
      h.draw({ tex: h.tex[graze ? 'reindeer-graze' : p.key], rect: r, depth: 0.38, pivot: [0.55, 1], angle: Math.sin(time * 0.7) * 0.004 + tw });
    }
    // calf: trot bob while moving
    {
      const p = lay.calf;
      const [x, y, w, ht] = rectOf(p);
      const bob = gait > 0 ? Math.abs(Math.sin(gait)) * ht * 0.05 : 0;
      const br = Math.sin(time * 1.9 + 1) * 0.005;
      const r = h.rect('calf', x + cx, y - bob - ht * br, w, ht * (1 + br));
      h.draw({ tex: h.tex[p.key], rect: r, depth: 0.38, flip, pivot: [0.5, 1], angle: gait > 0 ? Math.sin(gait) * 0.04 : 0 });
    }
  };

  return { step, drawIgloo, drawReindeer, stats: () => ({ graze, calfX: Math.round(cx), calfFlip: flip }) };
}
