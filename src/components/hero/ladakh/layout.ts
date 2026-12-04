import assets from './assets.json';
import layout from './layout.json';

/**
 * Ladakh scene layout in frame px of a 2752×1600 painting: Pangong seen from a
 * high gravel ledge (bg-day / bg-night = cloudless sky, bare ochre mountains,
 * sapphire lake; the gravel `ledge` covers the bottom with two small cairns
 * toward the sides). Centred group: the silver Himalayan (black cat on the
 * seat) left of centre, the helmet, Ngọc at the edge and the pup right of it.
 */
export const FRAME = { w: layout.frame[0], h: layout.frame[1] };

export type Key = keyof typeof assets.layers;

export interface Placement { key: Key; x: number; y: number; w: number }

const info = (k: Key) => assets.layers[k] as { box: number[]; widths: number[] };

export const baseOf = (_k: Key) => '/images/hero-ladakh';
/** Short content version per layer (from its crop box + file sizes in assets.json): sprites are regenerated
 *  in place under the same file names, so the URL carries this to make browsers refetch changed art. */
export const ver = (k: Key) => {
  let h = 2166136261;
  for (const c of JSON.stringify(assets.layers[k])) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
};
export const spriteUrl = (k: Key, w: number, ext: string) => `${baseOf(k)}/${k}-${w}.${ext}?v=${ver(k)}`;
export const aspect = (k: Key) => info(k).box[3] / info(k).box[2];
export const widths = (k: Key) => info(k).widths;
export const rectOf = (p: Placement): [number, number, number, number] => [p.x, p.y, p.w, p.w * aspect(p.key)];

export const L = {
  bg: layout.bg as Placement,
  ledge: layout.ledge as Placement,
  cairnL: layout.cairnL as Placement,
  cairnR: layout.cairnR as Placement,
  bike: layout.bike as Placement,
  /** black loaf cat on the seat; cat-closed (same crop) is the blink frame */
  cat: layout.cat as Placement,
  helmet: layout.helmet as Placement,
  girl: layout.girl as Placement,
  pup: layout.pup as Placement,
  /** distant dragon fly-bys in the sky above the snow range (GL only, w = size) */
  dragon: layout.dragon as Placement,
  /** little skiing spirit on the far snow range (GL only, x/y unused: w = sprite width; runs follow SKI_CENTRE in the engine) */
  spirit: layout.spirit as Placement,
};
/** Frame y of the far and near lake shore (the lake mask lives in bg-mask.png: R lake, G sky). */
export const LAKE_SHORES = layout.lakeShores as [number, number];
export const MASK_SRC = '/images/hero-ladakh/bg-mask.png';

/** Static (DOM) paint order; the WebGL compositor draws the same order. */
export const ORDER: (keyof typeof L)[] = ['bg', 'ledge', 'cairnL', 'cairnR', 'bike', 'cat', 'girl', 'helmet', 'pup'];

/** Absolute position inside the stage, in % of the frame. */
export function boxStyle(p: Placement): React.CSSProperties {
  const [x, y, w, h] = rectOf(p);
  return { position: 'absolute', left: `${(x / FRAME.w) * 100}%`, top: `${(y / FRAME.h) * 100}%`, width: `${(w / FRAME.w) * 100}%`, height: `${(h / FRAME.h) * 100}%` };
}

export const SOUVENIRS = ['leaf', 'stamp', 'pol-stupa', 'pol-tea', 'pol-gompa', 'pol-stars'] as const;
export type Souvenir = (typeof SOUVENIRS)[number];
export const souvenirAspect = (k: Souvenir) => aspect(k);
