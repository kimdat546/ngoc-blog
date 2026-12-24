import assets from './heroAssets.json';

/**
 * Scene layout in "frame px" of the 2752×1536 source frame. Every layer is
 * positioned as % of one shared stage (same aspect), so layers always line up.
 * x/y = top-left, w = rendered width (height follows the asset's crop aspect).
 *
 * Scale rules (girl sitting = reference, 340 frame px tall):
 *   cat body ≈ 50 %, cloud pup ≈ 38 %, spirit ≈ 30 %, girl ≈ ¼ of the tree.
 */
export const FRAME = { w: assets.frame[0], h: assets.frame[1] };

export type Key = keyof typeof assets.layers;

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

// Tree crop is 2312×1442 → scale 0.8. Its top edge sits above the stage
// (stage is ≥4 % taller than the hero, bottom-anchored), so the cut never shows.
// Crop landmarks: trunk centre x≈1918 at the base (row ≈1420); flat branch
// top at crop (≈775, 910); the branch tip (crop x 0) must stay right of the
// headline block, hence the tree hugs the right edge.
const TS = 0.8;
const TREE: Placement = { key: 'tree', x: 2690 - 1918 * TS, y: -30, w: 2312 * TS };
const branch = { x: TREE.x + 775 * TS, y: TREE.y + 910 * TS }; // ≈ (1686, 698)
const BASE_Y = TREE.y + 1420 * TS; // ≈ 1106

// Girl sitting = 1/4 of the tree height.
const GIRL_H = 290;
const GIRL_W = (GIRL_H * 1105) / 1295;
// Cat crop 1183×1037: belly line at crop row ≈375, body centre x≈640,
// body length ≈1100 crop px → 50 % of GIRL_H.
const CS = (GIRL_H * 0.5) / 1100;
const PUP_W = (GIRL_H * 0.38 * 1258) / 1076;
const SPIRIT_W = (GIRL_H * 0.3 * 600) / 1091;

export const L = {
  sky: { key: 'sky', x: 0, y: 0, w: 2752 } as Placement,
  // Straight dragon, head on the RIGHT (crop 2590×674); ~same body size as before.
  dragon: { key: 'dragon', x: 0, y: 360, w: 540 } as Placement,
  cloudA: { key: 'cloud-a', x: 380, y: 500, w: 900 } as Placement,
  hills: { key: 'hills', x: 0, y: 860, w: 2752 } as Placement,
  tree: TREE,
  cat: { key: 'cat-open', x: branch.x - 640 * CS, y: branch.y + 4 - 375 * CS, w: 1183 * CS, rotate: -2 } as Placement,
  // Sits just left of the trunk, skirt sinking into the foreground grass.
  girl: { key: 'girl', x: 2275, y: BASE_Y + 55 - GIRL_H, w: GIRL_W } as Placement,
  pup: { key: 'pup', x: 2075, y: BASE_Y - 140, w: PUP_W } as Placement,
  // Grass crop top edge runs from row ≈250 (left) to ≈50–90 (right).
  grass: { key: 'grass', x: -70, y: 1095 - (630 - assets.layers.grass.box[1]) * (2892 / 2752), w: 2892 } as Placement,
  // sits in the grass between the pup and Ngọc
  spirit: { key: 'spirit', x: 2222, y: 1168 - SPIRIT_W * aspect('spirit'), w: SPIRIT_W } as Placement,
  // Portrait framing shows only x≈1150–1835 (sky on top, branch + cat coming
  // in from the right), so the ground characters regroup under the branch.
  girlPortrait: { key: 'girl', x: 1500, y: 1115 + 110 + 40 - GIRL_H, w: GIRL_W } as Placement,
  pupPortrait: { key: 'pup', x: 1345, y: 1115 + 110 - 100, w: PUP_W } as Placement,
  spiritPortrait: { key: 'spirit', x: 1460, y: 1252 - SPIRIT_W * aspect('spirit'), w: SPIRIT_W } as Placement,
};

/** Clip a copy of the grass to a small window in front of p (a tuft hiding its lower body). */
export function tuftStyle(p: Placement, lift = 34): React.CSSProperties {
  const g = L.grass;
  const top = g.y - lift;
  const gh = g.w * aspect(g.key);
  const h = p.w * aspect(p.key);
  // window around the lower ~40 % of p, relative to the grass element
  const cx = p.x + p.w / 2 - g.x;
  const cy = p.y + h * 0.95 - top;
  const rx = p.w * 1.1;
  const ry = h * 0.42;
  const mask = `radial-gradient(${(rx / g.w) * 100}% ${(ry / gh) * 100}% at ${(cx / g.w) * 100}% ${(cy / gh) * 100}%, #000 45%, transparent 100%)`;
  return {
    ...boxStyle({ ...g, y: top }),
    clipPath: `inset(${((cy - ry) / gh) * 100}% ${((g.w - cx - rx) / g.w) * 100}% 0 ${((cx - rx) / g.w) * 100}%)`,
    WebkitMaskImage: mask,
    maskImage: mask,
  };
}
