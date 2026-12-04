import assets from './assets.json';
import layout from './layout.json';

/**
 * Lapland hero layout, in frame px. Two frames: `land` (2752×1536, desktop /
 * landscape) and `port` (1300×2310, phones) with the same sprites placed
 * differently. A placement's (x, y, w) is the sprite's crop box in the frame;
 * height follows the crop aspect. The stage covers the hero, bottom-anchored.
 */
export type Mode = 'land' | 'port';
export type Key = keyof typeof assets.layers;
export interface Placement { key: Key; x: number; y: number; w: number }
export type LayerId = keyof typeof layout.land.layers;

interface FrameLayout {
  frame: [number, number];
  layers: Record<LayerId, Placement>;
  /** spirit sled run: sprite height, top of the slope A and its foot B (frame px, snow contact) */
  spirit: { h: number; a: [number, number]; b: [number, number] };
  /** plain sky behind the headline (snow is thinned there) */
  text: [number, number, number, number];
  /** calf trot range: left edge of its placement (frame px) */
  calf: [number, number];
}

export const LAYOUT = layout as unknown as Record<Mode, FrameLayout>;

type Info = { box: number[]; widths: number[]; anchor?: number[]; windows?: number[][] };
export const info = (k: Key) => assets.layers[k] as Info;
export const aspect = (k: Key) => info(k).box[3] / info(k).box[2];
export const widths = (k: Key) => info(k).widths;

/** Content hash per sprite (sprites are regenerated in place → bust caches). */
export const ver = (k: Key) => {
  let h = 2166136261;
  for (const c of JSON.stringify(assets.layers[k])) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
};
export const BASE = '/images/lapland';
export const spriteUrl = (k: Key, w: number) => `${BASE}/${k}-${w}.webp?v=${ver(k)}`;
/** Smallest exported width ≥ want (or the largest). */
export const pickWidth = (k: Key, want: number) => widths(k).find((w) => w >= want) ?? widths(k)[widths(k).length - 1];
export const rectOf = (p: Placement): [number, number, number, number] => [p.x, p.y, p.w, p.w * aspect(p.key)];

/** Static paint order (back → front). The GL engine draws the same order plus its effects. */
export const ORDER: LayerId[] = ['sky', 'fells', 'forest', 'lake', 'igloo', 'reindeer', 'calf', 'cabin', 'cat', 'girl', 'poodle', 'spruceL', 'spruceR', 'snowbank'];

/** Mouse parallax strength per layer (frame px at full deflection). */
export const DEPTH: Record<LayerId, number> = {
  sky: 4, fells: 8, forest: 13, igloo: 14, lake: 18, reindeer: 18, calf: 18, cabin: 22, cat: 22, girl: 28, poodle: 28, spruceL: 48, spruceR: 48, snowbank: 40,
};

/**
 * Ground under the glass igloo (frame px boxes, from its placement): a soft cool contact shadow, a
 * snow drift over the base edge, and the warm glow spill on the snow at night. Shared by the GL
 * engine (critters.ts) and the static DOM stage, so both match.
 */
export function iglooGround(p: Placement) {
  const [x, y, w, h] = rectOf(p);
  const cx = x + w * 0.5, by = y + h * 0.93;
  const box = (rx: number, ry: number, dy = 0) => [cx - rx, by + dy - ry, rx * 2, ry * 2] as [number, number, number, number];
  return { shadow: box(w * 0.66, h * 0.11, h * 0.02), drift: box(w * 0.6, h * 0.075, h * 0.03), glow: box(w * 1.5, h * 0.32, h * 0.02) };
}

/** Placement box as % of the frame (DOM stage). */
export function boxStyle(mode: Mode, p: Placement): React.CSSProperties {
  const [fw, fh] = LAYOUT[mode].frame;
  const [x, y, w, h] = rectOf(p);
  return { position: 'absolute', left: `${(x / fw) * 100}%`, top: `${(y / fh) * 100}%`, width: `${(w / fw) * 100}%`, height: `${(h / fh) * 100}%` };
}

/** Portrait frame below this hero aspect (w/h). */
export const PORTRAIT_BELOW = 0.85;
