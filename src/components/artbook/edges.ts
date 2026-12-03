import type { CSSProperties } from "react";

/**
 * Painted edges for the artbook (all static data-URI SVGs, computed once per module).
 *
 *  - stripEdgeMasks(): CSS mask layers for a full-width painted band whose top and
 *    bottom are gouache running dry on the paper (same idea as hero/paperEdge.ts).
 *  - washMask(): a watercolour tile — soft, bleeding, irregular edge, no square frame.
 *  - washRim(): the darker pooled pigment along that edge (overlay, same shape).
 */

// The SVGs are served as static files from /art/<name>.svg (src/app/art/[file]/route.ts,
// prerendered at build) so they're cached once instead of inlined into every page.
const art = (name: string) => `url("/art/${name}.svg")`;
export const WASH_SEEDS = 8;
export const SWATCH_SEEDS = 8;
export const EDGE_SEEDS = [5, 9, 13];

/* ---------- strip edges ---------- */
export const STRIP_SPAN = 2400;
export const STRIP_BAND = 72;

function waves(seed: number) {
  const r = (k: number) => {
    const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  // long low waves + roughness; wavelengths divide STRIP_SPAN so the tile repeats seamlessly
  const terms: [number, number, number][] = [
    [7, STRIP_SPAN / 4, r(1) * 6.28],
    [4, STRIP_SPAN / 7, r(2) * 6.28],
    [3, STRIP_SPAN / 2, r(3) * 6.28],
    [1, STRIP_SPAN / 50, r(4) * 6.28],
    [0.6, STRIP_SPAN / 100, r(5) * 6.28],
  ];
  return (x: number) => terms.reduce((d, [a, l, p]) => d + a * Math.sin((2 * Math.PI * x) / l + p), 30);
}

/** One edge band; white = paint. The paint lies below the ragged line (top edge). */
export function edgeBandSvg(seed: number, flip: boolean) {
  const H = STRIP_BAND;
  const depth = waves(seed);
  const line = (lift: number) => {
    const pts: string[] = [];
    for (let x = 0; x <= STRIP_SPAN; x += 10) pts.push(`${x},${Math.round(H - depth(x) - lift)}`);
    return `M0,${H} L${pts.join(" L")} L${STRIP_SPAN},${H} Z`;
  };
  // dry brush: paint thinning out above the edge, broken by streaky noise
  const feather = [2, 4, 7, 10]
    .map((l, i) => `<path d='${line(l)}' fill='white' fill-opacity='${(0.32 - i * 0.07).toFixed(2)}'/>`)
    .join("");
  const body =
    `<filter id='r' x='0' y='-20%' width='100%' height='140%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.05 0.03' numOctaves='2' seed='${seed}'/>` +
    `<feDisplacementMap in='SourceGraphic' scale='3' yChannelSelector='G'/></filter>` +
    `<filter id='d' x='0' y='0' width='100%' height='100%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.06 0.5' numOctaves='2' seed='${seed + 5}' result='n'/>` +
    `<feColorMatrix in='n' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.6 0 0 0 -0.55' result='na'/>` +
    `<feComposite in='SourceGraphic' in2='na' operator='arithmetic' k1='2.6' k2='0.35' k3='0' k4='0' result='m'/>` +
    `<feComponentTransfer in='m'><feFuncA type='linear' slope='3' intercept='-1'/></feComponentTransfer></filter>` +
    `<g ${flip ? `transform='translate(0 ${H}) scale(1 -1)'` : ""}>` +
    `<g filter='url(#d)'>${feather}</g><path d='${line(0)}' fill='white' filter='url(#r)'/></g>`;
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${STRIP_SPAN}' height='${H}'>${body}</svg>`;
}

const stripCache = new Map<number, CSSProperties>();
/** Inline style with the mask layers for a painted band (seed varies the edge). */
export function stripMaskStyle(seed = 3): CSSProperties {
  const hit = stripCache.get(seed);
  if (hit) return hit;
  const top = art(`edge-${seed}-top`);
  const bottom = art(`edge-${seed}-bottom`);
  const B = STRIP_BAND;
  const image = `${top}, linear-gradient(#000 0 0), ${bottom}`;
  const size = `${STRIP_SPAN}px ${B}px, 100% calc(100% - ${2 * B - 2}px), ${STRIP_SPAN}px ${B}px`;
  const pos = `${(seed * 137) % STRIP_SPAN}px 0, 0 ${B - 1}px, ${(seed * 71) % STRIP_SPAN}px 100%`;
  const rep = "repeat-x, no-repeat, repeat-x";
  // applied by CSS only once the strip is near the viewport ([data-near]), so these
  // masks don't compete with the hero on first load
  const s = {
    ["--strip-mask" as string]: image,
    ["--strip-mask-size" as string]: size,
    ["--strip-mask-pos" as string]: pos,
    ["--strip-mask-rep" as string]: rep,
  } as CSSProperties;
  stripCache.set(seed, s);
  return s;
}

/* ---------- watercolour tiles ---------- */
type Shape = "wide" | "tall" | "square";
const BOX: Record<Shape, [number, number]> = { wide: [400, 300], tall: [300, 380], square: [340, 340] };

function washShape(shape: Shape, seed: number, inner: string, blur: number) {
  const [w, h] = BOX[shape];
  const m = Math.round(Math.min(w, h) * 0.06);
  // low-frequency wobble only (a wet edge, not torn paper), then a soft bleed
  return (
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'>` +
    `<filter id='w' x='-8%' y='-8%' width='116%' height='116%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.012' numOctaves='2' seed='${seed}' result='n'/>` +
    `<feDisplacementMap in='SourceGraphic' in2='n' scale='${Math.round(m * 1.5)}' xChannelSelector='R' yChannelSelector='G' result='a'/>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.06' numOctaves='2' seed='${seed + 2}' result='f'/>` +
    `<feDisplacementMap in='a' in2='f' scale='5' xChannelSelector='R' yChannelSelector='G' result='b'/>` +
    `<feGaussianBlur in='b' stdDeviation='${blur}'/></filter>` +
    `<rect x='${m}' y='${m}' width='${w - 2 * m}' height='${h - 2 * m}' rx='${m * 1.5}' ${inner} filter='url(#w)'/></svg>`
  );
}

export type { Shape };
export const SHAPES: Shape[] = ["wide", "tall", "square"];
const wseed = (seed: number) => (((seed - 1) % WASH_SEEDS) + WASH_SEEDS) % WASH_SEEDS + 1;

export function washMaskSvg(shape: Shape, seed: number) {
  return washShape(shape, seed, "fill='white'", 1.6);
}
export function washRimSvg(shape: Shape, seed: number) {
  return washShape(shape, seed, "fill='none' stroke='#7a5a3a' stroke-opacity='0.16' stroke-width='5'", 2.2);
}
export const washMask = (shape: Shape, seed: number) => art(`wash-${shape}-${wseed(seed)}`);
export const washRim = (shape: Shape, seed: number) => art(`rim-${shape}-${wseed(seed)}`);

/** Shape of a painted colour swatch (white = paint, grainy alpha) for the mask. */
export function swatchSvg(seed: number) {
  return (
    `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='110' viewBox='0 0 160 110'>` +
    `<filter id='s' x='-10%' y='-10%' width='120%' height='120%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.03' numOctaves='3' seed='${seed}' result='n'/>` +
    `<feDisplacementMap in='SourceGraphic' in2='n' scale='22' xChannelSelector='R' yChannelSelector='G' result='d'/>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.7' numOctaves='2' seed='${seed + 9}' result='g'/>` +
    `<feColorMatrix in='g' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -0.45 1.02' result='ga'/>` +
    `<feComposite in='d' in2='ga' operator='in'/></filter>` +
    `<g filter='url(#s)'><path d='M18 30 C 40 14, 110 10, 142 24 C 150 50, 146 78, 132 90 C 96 100, 44 98, 20 86 C 12 66, 12 46, 18 30 Z' fill='white' fill-opacity='0.9'/>` +
    `<path d='M24 82 C 60 92, 110 94, 134 84' fill='none' stroke='white' stroke-width='5' stroke-opacity='0.55'/></g></svg>`
  );
}

/** A small painted colour swatch: the colour, masked by one of the swatch shapes. */
export function swatchBg(color: string, seed = 1): CSSProperties {
  const m = art(`swatch-${(((seed - 1) % SWATCH_SEEDS) + SWATCH_SEEDS) % SWATCH_SEEDS + 1}`);
  return { backgroundColor: color, maskImage: m, WebkitMaskImage: m, maskSize: "100% 100%", WebkitMaskSize: "100% 100%", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" };
}
