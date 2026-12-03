/**
 * Bottom edge of the hero: gouache stopping on cream paper. One shared shape
 * so the WebGL pass and the DOM/SVG fallback draw the same wavy line.
 *
 *   depth(u) = D · depthN(u)   (u = x / width, depth measured up from the hero bottom)
 *   D = clamp(22px, 3vw, 40px), the SVG box is EDGE_BOX × D tall.
 */
export const PAPER = '#ECE8DE';
export const PAPER_RGB: [number, number, number] = [0xec / 255, 0xe8 / 255, 0xde / 255];
export const EDGE_BOX = 1.35;
/** [amplitude, cycles across the width, phase] — not multiples, so it never looks regular. */
export const EDGE_TERMS: [number, number, number][] = [
  [0.22, 1.3, 0.7],
  [0.12, 3.7, 2.1],
  [0.05, 11.3, 0.3],
  [0.025, 37.1, 1.9],
];
export const EDGE_BASE = 0.62;

export function depthN(u: number) {
  let d = EDGE_BASE;
  for (const [a, f, p] of EDGE_TERMS) d += a * Math.sin(2 * Math.PI * f * u + p);
  return d;
}
export const edgeD = (width: number) => Math.min(40, Math.max(22, width * 0.03));

/** SVG path (viewBox 0 0 1000 100, preserveAspectRatio none) for the paper below the edge. */
export function paperPath(samples = 240) {
  const pts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    pts.push(`${(u * 1000).toFixed(1)},${((1 - depthN(u) / EDGE_BOX) * 100).toFixed(2)}`);
  }
  return `M0,100 L${pts.join(' L')} L1000,100 Z`;
}

/** Thin broken dry-brush streaks just above the edge (paper showing through). */
export function streakPaths() {
  const out: { d: string; dash: string; w: number }[] = [];
  [0.09, 0.16, 0.24].forEach((lift, k) => {
    const pts: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const y = (1 - (depthN(u) + lift + 0.02 * Math.sin(u * 47 + k * 3)) / EDGE_BOX) * 100;
      pts.push(`${(u * 1000).toFixed(1)},${y.toFixed(2)}`);
    }
    out.push({ d: `M${pts.join(' L')}`, dash: ['60 35 20 50', '30 70 45 25', '18 60 30 90'][k], w: [1.4, 1, 0.8][k] });
  });
  return out;
}

/** GLSL for the same depthN(u). */
export const EDGE_GLSL = `
float depthN(float u){
  float d = ${EDGE_BASE.toFixed(4)};
${EDGE_TERMS.map(([a, f, p]) => `  d += ${a.toFixed(4)} * sin(6.28318 * ${f.toFixed(4)} * u + ${p.toFixed(4)});`).join('\n')}
  return d;
}`;
