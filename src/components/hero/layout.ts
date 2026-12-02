import assets from './heroAssets.json';

/**
 * Scene layout in "frame px" of the 2752×1536 source frame. Every layer is
 * positioned as % of one shared stage (same aspect), so layers always line up.
 * x/y = top-left, w = rendered width (height follows the asset's crop aspect).
 */
export const FRAME = { w: assets.frame[0], h: assets.frame[1] };

type Key = keyof typeof assets.layers;

export interface Placement {
  key: Key;
  x: number;
  y: number;
  w: number;
  rotate?: number;
}

export function aspect(key: Key) {
  const [, , w, h] = assets.layers[key].box;
  return h / w;
}

export function widths(key: Key): number[] {
  return assets.layers[key].widths;
}

/** Style for absolutely positioning a placement inside the stage (or a parent placement). */
export function boxStyle(p: Placement, parent?: Placement): React.CSSProperties {
  const ox = parent ? parent.x : 0;
  const oy = parent ? parent.y : 0;
  const pw = parent ? parent.w : FRAME.w;
  const ph = parent ? parent.w * aspect(parent.key) : FRAME.h;
  return {
    position: 'absolute',
    left: `${((p.x - ox) / pw) * 100}%`,
    top: `${((p.y - oy) / ph) * 100}%`,
    width: `${(p.w / pw) * 100}%`,
    aspectRatio: `${assets.layers[p.key].box[2]} / ${assets.layers[p.key].box[3]}`,
    rotate: p.rotate ? `${p.rotate}deg` : undefined,
  };
}

// Tree is scaled 0.649 of source; its flat branch top is at tree-crop (≈800, 911).
const TREE: Placement = { key: 'tree', x: 1312, y: 460, w: 1500 };

export const L = {
  sky: { key: 'sky', x: 0, y: 0, w: 2752 } as Placement,
  dragon: { key: 'dragon', x: 0, y: 330, w: 360 } as Placement,
  cloudA: { key: 'cloud-a', x: 420, y: 520, w: 900 } as Placement,
  cloudB: { key: 'cloud-b', x: 1500, y: 360, w: 760 } as Placement,
  hills: { key: 'hills', x: 0, y: 880, w: 2752 } as Placement,
  tree: TREE,
  // Cat crop: log bottom at y≈570, log centre x≈800 (crop px), scale 0.3245.
  cat: { key: 'cat-open', x: 1539, y: 906, w: 562, rotate: -2 } as Placement,
  girl: { key: 'girl', x: 2140, y: 1095, w: 285 } as Placement,
  pup: { key: 'pup', x: 1880, y: 1130, w: 220 } as Placement,
  grass: { key: 'grass', x: 0, y: 1300, w: 2752 } as Placement,
  spirit: { key: 'spirit', x: 430, y: 1395, w: 120 } as Placement,
};
