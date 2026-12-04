import type { CSSProperties, ReactNode } from "react";
import { stripMaskStyle } from "./edges";

/*
 * Full-width painted bands between the artbook pages. Built only from the hero's
 * own painted layers (sky, sky-night, hills, grass, characters) + CSS/SVG.
 * The top and bottom are gouache running dry on the paper (mask from edges.ts).
 *
 *  - [data-motion]: MotionGate sets [data-play] while on screen, so loops
 *    (flags, fireflies, clouds) only run when visible.
 *  - [data-near]: set ~1 screen ahead, background images only load then.
 *  - [data-parallax]: --p (−1…1) from scroll position, layers shift by --d px.
 */
function Strip({
  seed,
  label,
  className = "",
  children,
  content,
  bottomEdge = true,
}: {
  seed: number;
  label: string;
  className?: string;
  children: ReactNode;
  /** real content painted on the scene (e.g. footer text) */
  content?: ReactNode;
  /** false = no painted bottom edge (the footer ends the page on the painting) */
  bottomEdge?: boolean;
}) {
  return (
    <div className={`strip ${className}`} style={stripMaskStyle(seed, bottomEdge)} data-motion data-parallax data-lazy>
      <div role="img" aria-label={label} className="absolute inset-0">
        {children}
      </div>
      {content}
    </div>
  );
}

const d = (px: number) => ({ ["--d" as string]: px }) as CSSProperties;

/* ---------- Lungta string ---------- */
const LUNGTA = ["#3f6fb0", "#f1ece0", "#c0463a", "#4e8a4a", "#e3b94a"];

function rnd(i: number, k: number) {
  const x = Math.sin(i * 91.7 + k * 13.3) * 9137.1;
  return x - Math.floor(x);
}

/** Flags hung on a sagging rope from (x0,y0) to (x1,y1) in % of the band. */
function flagsOn(x0: number, y0: number, x1: number, y1: number, sag: number, n: number, seed: number) {
  const out: { x: number; y: number; a: number; c: string; clip: string; delay: number; s: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t);
    // slope of the rope → small tilt
    const dy = (y1 - y0) + sag * 4 * (1 - 2 * t);
    const a = Math.atan2(dy * 0.35, x1 - x0) * (180 / Math.PI);
    const j = (k: number) => (rnd(i + seed, k) * 7).toFixed(1);
    const clip = `polygon(${j(1)}% 0, ${100 - +j(2)}% ${j(3)}%, ${100 - +j(4)}% ${55 + +j(5)}%, 96% ${96 - +j(6)}%, ${50 + +j(7)}% 100%, ${j(8)}% ${97 - +j(9)}%, 0 ${50 + +j(10)}%)`;
    out.push({ x, y, a, c: LUNGTA[(i + seed) % 5], clip, delay: -rnd(i, 4) * 6, s: 0.85 + rnd(i, 9) * 0.3 });
  }
  return out;
}

function Lungta({ ropes }: { ropes: [number, number, number, number, number, number][] }) {
  return (
    <div className="strip-layer lungta" style={d(14)}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {ropes.map(([x0, y0, x1, y1, sag], i) => (
          <path key={i} d={`M${x0} ${y0} Q ${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`} fill="none" stroke="#4a3a2a" strokeOpacity="0.55" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 1 }} />
        ))}
      </svg>
      {ropes.flatMap(([x0, y0, x1, y1, sag, n], r) =>
        flagsOn(x0, y0, x1, y1, sag, n, r * 3).map((f, i) => (
          <span
            key={`${r}-${i}`}
            className="lt-flag"
            style={{
              left: `${f.x}%`,
              top: `${f.y}%`,
              rotate: `${f.a.toFixed(1)}deg`,
              ["--c" as string]: f.c,
              ["--s" as string]: f.s.toFixed(2),
              clipPath: f.clip,
              animationDelay: `${f.delay.toFixed(2)}s`,
            }}
          />
        ))
      )}
    </div>
  );
}

/** Đồi lộng gió: hills, meadow and strings of Lungta flags in the wind. */
export function WindyHillScene({ children }: { children?: ReactNode }) {
  return (
    <Strip seed={5} label="Tranh: đồi cỏ lộng gió với những dây cờ Lungta bay phấp phới" className="strip-hill" content={children}>
      <div className="strip-layer strip-sky" style={d(-18)} />
      <div className="strip-layer" style={d(-12)}>
        <span className="strip-dragon" />
      </div>
      <div className="strip-layer strip-hills" style={d(-4)} />
      <Lungta
        ropes={[
          [-4, 40, 58, 56, 7, 15],
          [44, 50, 104, 34, 6, 13],
        ]}
      />
      <div className="strip-layer strip-grass" style={d(10)} />
    </Strip>
  );
}

/** Dưới gốc tử đằng: the wisteria tree on a meadow, Ngọc and the pup in its shade. */
export function WisteriaScene() {
  return (
    <Strip seed={17} label="Tranh: cây tử đằng nở tím trên đồng cỏ, Ngọc và bé cún ngồi dưới gốc" className="strip-grove">
      <div className="strip-layer strip-sky" style={d(-16)} />
      <div className="strip-layer strip-hills strip-hills-far" style={d(-6)} />
      <div className="strip-layer strip-grass" style={d(6)} />
      <div className="strip-layer" style={d(4)}>
        <span className="strip-tree" />
      </div>
      <picture className="strip-char" style={{ left: "72%", bottom: "12%", width: "clamp(64px, 8vw, 120px)", ...d(8) }}>
        <source type="image/avif" srcSet="/images/hero/girl-180.avif 180w, /images/hero/girl-300.avif 300w" sizes="130px" />
        <img src="/images/hero/girl-180.webp" srcSet="/images/hero/girl-180.webp 180w, /images/hero/girl-300.webp 300w" sizes="130px" alt="" width={130} height={152} loading="lazy" decoding="async" />
      </picture>
      <picture className="strip-char" style={{ left: "calc(72% - clamp(40px, 5vw, 72px))", bottom: "11%", width: "clamp(36px, 4.5vw, 66px)", ...d(8) }}>
        <source type="image/avif" srcSet="/images/hero/pup-120.avif 120w" sizes="72px" />
        <img src="/images/hero/pup-120.webp" alt="" width={72} height={62} loading="lazy" decoding="async" style={{ transform: "scaleX(-1)" }} />
      </picture>
    </Strip>
  );
}

const FIREFLIES = Array.from({ length: 14 }, (_, i) => ({
  left: 6 + rnd(i, 1) * 88,
  top: 38 + rnd(i, 2) * 46,
  delay: -rnd(i, 3) * 9,
  dur: 7 + rnd(i, 5) * 6,
}));

/**
 * Đồng cỏ cuối trang: follows the page's real time of day (html[data-tod] /
 * [data-sky], same source and ?t= as the hero): sunlit meadow under the day sky
 * with clouds, golden light near sunset, moon + fireflies at night.
 */
export function NightMeadowScene({ children }: { children?: ReactNode }) {
  return (
    <Strip seed={13} label="Tranh: đồng cỏ cuối khu rừng, có linh hồn nhỏ của khu rừng; ban đêm có trăng và đom đóm" className="strip-night strip-meadow" content={children} bottomEdge={false}>
      <div className="strip-layer strip-sky" style={d(-16)} />
      <div className="strip-layer strip-cloud meadow-day" style={d(-12)} />
      <div className="strip-layer meadow-night" style={d(-10)}>
        <span className="strip-moon" />
      </div>
      <div className="strip-layer strip-hills" style={d(-3)} />
      <div className="strip-layer strip-grass" style={d(8)} />
      <picture className="strip-char strip-spirit" style={{ left: "14%", bottom: "16%", width: "clamp(22px, 2.6vw, 38px)", ...d(8) }}>
        <source type="image/avif" srcSet="/images/hero/spirit-60.avif 60w, /images/hero/spirit-100.avif 100w" sizes="38px" />
        <img src="/images/hero/spirit-60.webp" alt="" width={38} height={69} loading="lazy" decoding="async" />
      </picture>
      <div className="strip-layer meadow-night" style={d(12)}>
        {FIREFLIES.map((f, i) => (
          <span key={i} className="firefly" style={{ left: `${f.left}%`, top: `${f.top}%`, animationDelay: `${f.delay.toFixed(1)}s`, animationDuration: `${f.dur.toFixed(1)}s` }} />
        ))}
      </div>
    </Strip>
  );
}
