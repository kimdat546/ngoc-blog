/** Tiny CPU noise helpers for irregular (non ping-pong) rhythms. */
function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
/** 1D value noise in [-1, 1], smooth. */
export function noise1(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1;
}
/** Sum of two octaves at non-multiple frequencies. */
export function wobble(t: number, seed: number) {
  return noise1(t + seed * 17.3) * 0.7 + noise1(t * 2.37 + seed * 5.1) * 0.3;
}
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
