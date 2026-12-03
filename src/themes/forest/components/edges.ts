import type { CSSProperties } from "react";

/**
 * Painted edges for the artbook (all static data-URI SVGs, computed once per module).
 *
 *  - stripEdgeMasks(): CSS mask layers for a full-width painted band whose top and
 *    bottom are gouache running dry on the paper (same idea as hero/paperEdge.ts).
 */

// The SVGs are served as static files from /art/<name>.svg (src/app/art/[file]/route.ts,
// prerendered at build) so they're cached once instead of inlined into every page.
const art = (name: string) => `url("/art/${name}.svg")`;
export const EDGE_SEEDS = [5, 9, 13, 17];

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


/* ---------- v3 plates: watercolour edges (soft bleed, never torn) ---------- */
export const PLATE_SEEDS = [1, 2, 3, 4];
export const DAB_SEEDS = [1, 2, 3, 4, 5, 6];

/** Mask for a picture laid on the paper as a wash: gently wobbling edge + a feathered fringe. */
export function plateMaskSvg(seed: number) {
  return (
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300' preserveAspectRatio='none'>` +
    `<filter id='w' x='-10%' y='-10%' width='120%' height='120%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.014' numOctaves='2' seed='${seed}'/>` +
    `<feDisplacementMap in='SourceGraphic' scale='12' xChannelSelector='R' yChannelSelector='G'/>` +
    `<feGaussianBlur stdDeviation='1.6'/></filter>` +
    `<filter id='f' x='-10%' y='-10%' width='120%' height='120%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.025' numOctaves='2' seed='${seed + 7}'/>` +
    `<feDisplacementMap in='SourceGraphic' scale='14' xChannelSelector='G' yChannelSelector='R'/>` +
    `<feGaussianBlur stdDeviation='4'/></filter>` +
    `<rect x='7' y='6' width='386' height='288' rx='8' fill='white' fill-opacity='0.45' filter='url(#f)'/>` +
    `<rect x='12' y='11' width='376' height='278' rx='7' fill='white' filter='url(#w)'/></svg>`
  );
}

/** A loose round puddle of paint (category dabs, colour blooms behind plates). */
export function dabSvg(seed: number) {
  return (
    `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200' preserveAspectRatio='none'>` +
    `<filter id='d' x='-20%' y='-20%' width='140%' height='140%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.018' numOctaves='2' seed='${seed * 3}'/>` +
    `<feDisplacementMap in='SourceGraphic' scale='30' xChannelSelector='R' yChannelSelector='G'/>` +
    `<feGaussianBlur stdDeviation='2'/></filter>` +
    `<ellipse cx='100' cy='100' rx='${78 + (seed % 3) * 4}' ry='${70 + (seed % 2) * 6}' fill='white' filter='url(#d)'/></svg>`
  );
}

export const plateMask = (seed: number) => art(`plate-${PLATE_SEEDS[seed % PLATE_SEEDS.length]}`);
export const dabMask = (seed: number) => art(`dab-${DAB_SEEDS[seed % DAB_SEEDS.length]}`);
