// A static string of Lungta flags, drawn like the simulated one in the hero: cloth squares sewn
// side by side on a cord, soft folds, slightly worn hems, no script on them. Decorative.
const COLOURS = ["#2f62ad", "#f4f0e4", "#c23a2f", "#2f8350", "#ecb92f"];

/** Deterministic pseudo-random 0…1 (same on server and client). */
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const r1 = (n: number) => Math.round(n * 10) / 10;

export default function FlagString({ count = 30, sag = 26, height = 86, width = 1200, className = "" }: { count?: number; /** drawing width; the string is centred and cropped to its box */ width?: number; sag?: number; height?: number; className?: string }) {
  const y = (x: number) => 3 + Math.sin((Math.PI * x) / width) * sag;
  const w = width / count;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMin slice" className={`pointer-events-none block w-full ${className}`} style={{ height }} aria-hidden="true">
      <defs>
        <linearGradient id="lk-fold" x1="0" x2="1" y1="0" y2="0.15">
          <stop offset="0" stopColor="#1c1408" stopOpacity="0.2" />
          <stop offset="0.22" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.45" stopColor="#1c1408" stopOpacity="0.14" />
          <stop offset="0.68" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="1" stopColor="#1c1408" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      {Array.from({ length: count }, (_, i) => {
        const x0 = i * w + 1, x1 = (i + 1) * w - 1;
        const h = w * (0.98 + rnd(i, 1) * 0.16);
        const lean = (rnd(i, 2) - 0.35) * 7; // the hem drifts a little with the breeze
        const y0 = y(x0), y1 = y(x1);
        const b0 = y0 + h, b1 = y1 + h - rnd(i, 3) * 4;
        const m = (x0 + x1) / 2;
        const d = `M${r1(x0)} ${r1(y0)} Q${r1(m)} ${r1((y0 + y1) / 2 + 2)} ${r1(x1)} ${r1(y1)} Q${r1(x1 + lean * 0.2)} ${r1(y1 + h * 0.5)} ${r1(x1 + lean)} ${r1(b1)} Q${r1(m + w * 0.22 + lean)} ${r1(b1 + 3.5)} ${r1(m + lean)} ${r1((b0 + b1) / 2)} T${r1(x0 + lean)} ${r1(b0)} Q${r1(x0 + lean * 0.2)} ${r1(y0 + h * 0.5)} ${r1(x0)} ${r1(y0)}Z`;
        return (
          <g key={i} opacity={0.96}>
            <path d={d} fill={COLOURS[i % 5]} />
            <path d={d} fill="url(#lk-fold)" />
          </g>
        );
      })}
      <path d={`M0 ${y(0)} Q${width / 2} ${3 + sag * 2} ${width} ${y(width)}`} fill="none" stroke="#6b5f48" strokeWidth="1.6" />
    </svg>
  );
}
