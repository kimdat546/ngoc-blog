/**
 * Bottom edge of the hero: the gouache running dry on cream paper (after ardia.dev).
 * One DOM overlay used by both the WebGL and the DOM hero, so the paper under the
 * edge is the exact same `.paper` background as the sections below.
 *
 *   depthPx(x): long, low, irregular waves (±~10 px) + 2–3 px roughness, in css px.
 *   The overlay is masked by an SVG: solid paper below the edge, and a ~14 px
 *   dry-brush zone above it where noise lets the paper show through the paint.
 */
export const PAPER = '#ECE8DE';
/** Height of the overlay (css px). */
export const EDGE_BAND = 64;
/** Mask width (css px); repeats beyond that. */
export const EDGE_SPAN = 3000;
/** [amplitude px, wavelength px, phase] — long waves, then small roughness. */
const TERMS: [number, number, number][] = [
  [6, 520, 0.7],
  [3.5, 310, 2.1],
  [3.5, 830, 0.3],
  [0.8, 47, 1.1],
  [0.5, 23, 2.6],
];
const BASE = 26;

export function depthPx(x: number) {
  let d = BASE;
  for (const [a, l, p] of TERMS) d += a * Math.sin((2 * Math.PI * x) / l + p);
  return d;
}

const H = EDGE_BAND;
function edgeLine(lift: number) {
  const pts: string[] = [];
  for (let x = 0; x <= EDGE_SPAN; x += 4) pts.push(`${x},${(H - depthPx(x) - lift).toFixed(1)}`);
  return pts.join(' L');
}
// runs a little past the bottom, so the rough filter never nibbles the lower rim
const fill = (lift: number) => `M0,${H + 8} L${edgeLine(lift)} L${EDGE_SPAN},${H + 8} Z`;

/** Mask image (white = paper). */
export function edgeMaskSvg() {
  const feather = [1.5, 3, 4.5, 6, 8]
    .map((l, i) => `<path d='${fill(l)}' fill='white' fill-opacity='${(0.3 - i * 0.05).toFixed(2)}'/>`)
    .join('');
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${EDGE_SPAN}' height='${H}'>` +
    `<filter id='r' x='0' y='-20%' width='100%' height='140%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.06 0.03' numOctaves='2' seed='3'/>` +
    `<feDisplacementMap in='SourceGraphic' scale='2.5' yChannelSelector='G'/></filter>` +
    // dry brush: soft ramp above the edge, cut by streaky noise into flecks of paper
    `<filter id='d' x='0' y='0' width='100%' height='100%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='0.07 0.55' numOctaves='2' seed='8' result='n'/>` +
    `<feColorMatrix in='n' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.6 0 0 0 -0.55' result='na'/>` +
    `<feComposite in='SourceGraphic' in2='na' operator='arithmetic' k1='2.6' k2='0.35' k3='0' k4='0' result='m'/>` +
    `<feComponentTransfer in='m'><feFuncA type='linear' slope='3' intercept='-1'/></feComponentTransfer></filter>` +
    `<g filter='url(#d)'>${feather}</g>` +
    `<path d='${fill(0)}' fill='white' filter='url(#r)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Very thin pale horizontal brush lines floating along the edge, broken. */
export function floatLines() {
  let s = 0x9e3779b9;
  const rnd = () => { // mulberry32
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: { x1: number; x2: number; y: number; o: number; c: string }[] = [];
  for (let x = 20; x < EDGE_SPAN; ) {
    const len = 40 + rnd() * 180;
    if (rnd() < 0.75) {
      const mid = x + len / 2;
      out.push({
        x1: x, x2: x + len,
        y: +(H - Math.max(depthPx(x), depthPx(mid), depthPx(x + len)) - 2 - rnd() * 10).toFixed(1),
        o: +(0.7 + rnd() * 0.3).toFixed(2),
        c: rnd() < 0.7 ? '#fbfaf4' : '#d9d6cc',
      });
    }
    x += len + 20 + rnd() * 160;
  }
  return out;
}
