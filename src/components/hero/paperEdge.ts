/**
 * Bottom edge of the hero: gouache stopping on cream paper. One shared shape
 * so the WebGL pass and the DOM/SVG fallback draw the same line.
 *
 * Big soft waves in CSS px (wavelengths ~265–640 px, ±~18 px, never regular):
 *   depth(x) = depthPx(x) px measured up from the hero bottom.
 */
export const PAPER = '#ECE8DE';
export const PAPER_RGB: [number, number, number] = [0xec / 255, 0xe8 / 255, 0xde / 255];
/** Height of the band that holds the edge (css px). */
export const EDGE_BAND = 56;
/** SVG viewBox width (css px); wider screens just scale up. */
export const EDGE_SPAN = 3000;
/** [amplitude px, wavelength px, phase] */
export const EDGE_TERMS: [number, number, number][] = [
  [8, 390, 0.7],
  [5, 265, 2.1],
  [5, 640, 0.3],
];
export const EDGE_BASE = 26;

export function depthPx(x: number) {
  let d = EDGE_BASE;
  for (const [a, l, p] of EDGE_TERMS) d += a * Math.sin((2 * Math.PI * x) / l + p);
  return d;
}

/** SVG path (viewBox 0 0 EDGE_SPAN EDGE_BAND) for the paper below the edge. */
export function paperPath() {
  const pts: string[] = [];
  for (let x = 0; x <= EDGE_SPAN; x += 10) pts.push(`${x},${(EDGE_BAND - depthPx(x)).toFixed(2)}`);
  return `M0,${EDGE_BAND} L${pts.join(' L')} L${EDGE_SPAN},${EDGE_BAND} Z`;
}

/** Thin broken dry-brush strokes in grass colour, lying on the paper just under the edge. */
export const STREAKS = [
  { drop: 4, w: 1.6, dash: '70 140 30 220', off: 0 },
  { drop: 7.5, w: 1.1, dash: '40 260 90 180', off: 120 },
  { drop: 10, w: 0.8, dash: '25 330 55 240', off: 260 },
];
export function streakPaths() {
  return STREAKS.map((s, k) => {
    const pts: string[] = [];
    for (let x = 0; x <= EDGE_SPAN; x += 10) {
      const y = EDGE_BAND - depthPx(x) + s.drop + 0.8 * Math.sin(x / 37 + k * 3);
      pts.push(`${x},${y.toFixed(2)}`);
    }
    return { d: `M${pts.join(' L')}`, dash: s.dash, w: s.w, off: s.off };
  });
}

/** GLSL for the same depthPx(x). */
export const EDGE_GLSL = `
float depthPx(float x){
  float d = ${EDGE_BASE.toFixed(4)};
${EDGE_TERMS.map(([a, l, p]) => `  d += ${a.toFixed(4)} * sin(6.28318 * x / ${l.toFixed(4)} + ${p.toFixed(4)});`).join('\n')}
  return d;
}`;
