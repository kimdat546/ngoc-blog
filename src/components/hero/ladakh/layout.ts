import assets from './assets.json';
import forest from '../heroAssets.json';
import layout from './layout.json';

/**
 * Ladakh scene layout in frame px of a 2752×1600 painting (sky + peaks, bare
 * hills, Pangong lake, rocky shore with a mani wall and chorten). The cat and
 * the spirit reuse the forest hero art (public/images/hero/).
 */
export const FRAME = { w: layout.frame[0], h: layout.frame[1] };

type LkKey = keyof typeof assets.layers;
type ForestKey = keyof typeof forest.layers;
export type Key = LkKey | ForestKey;

export interface Placement { key: Key; x: number; y: number; w: number }

const info = (k: Key) =>
  (k in assets.layers ? assets.layers[k as LkKey] : forest.layers[k as ForestKey]) as { box: number[]; widths: number[] };

export const baseOf = (k: Key) => (k in assets.layers ? '/images/hero-ladakh' : '/images/hero');
export const aspect = (k: Key) => info(k).box[3] / info(k).box[2];
export const widths = (k: Key) => info(k).widths;
export const rectOf = (p: Placement): [number, number, number, number] => [p.x, p.y, p.w, p.w * aspect(p.key)];

export const L = {
  sky: layout.sky as Placement,
  hills: layout.hills as Placement,
  lake: layout.lake as Placement,
  foreground: layout.foreground as Placement,
  bike: layout.bike as Placement,
  girl: layout.girl as Placement,
  pup: layout.pup as Placement,
  cat: layout.cat as Placement,
  spirit: layout.spirit as Placement,
  dragon: layout.dragon as Placement,
};
export const CHORTEN_TIP = layout.chortenTip as [number, number];
/** Short Lungta string: chorten tip → apricot tree (no longer across the scene). */
export const ROPE_END = layout.ropeEnd as [number, number];
export const LAKE_SHORES = layout.lakeShores as [number, number];

/** Static (DOM) paint order; the WebGL compositor draws the same order. */
export const ORDER: (keyof typeof L)[] = ['sky', 'hills', 'lake', 'spirit', 'foreground', 'cat', 'bike', 'girl', 'pup'];

/** Absolute position inside the stage, in % of the frame. */
export function boxStyle(p: Placement): React.CSSProperties {
  const [x, y, w, h] = rectOf(p);
  return { position: 'absolute', left: `${(x / FRAME.w) * 100}%`, top: `${(y / FRAME.h) * 100}%`, width: `${(w / FRAME.w) * 100}%`, height: `${(h / FRAME.h) * 100}%` };
}

export const SOUVENIRS = ['leaf', 'stamp', 'pol-stupa', 'pol-tea', 'pol-gompa', 'pol-stars'] as const;
export type Souvenir = (typeof SOUVENIRS)[number];
export const souvenirAspect = (k: Souvenir) => aspect(k);
