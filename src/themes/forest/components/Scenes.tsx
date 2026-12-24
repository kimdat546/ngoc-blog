import type { CSSProperties, ReactNode } from "react";
import { stripMaskStyle } from "./edges";

/*
 * Full-width painted bands between the artbook pages. Built only from the hero's
 * own painted layers (sky, sky-night, hills, grass, characters) + CSS/SVG.
 * The top and bottom are gouache running dry on the paper (mask from edges.ts).
 *
 *  - [data-motion]: MotionGate sets [data-play] while on screen, so loops
 *    (fireflies, clouds) only run when visible.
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

function rnd(i: number, k: number) {
  const x = Math.sin(i * 91.7 + k * 13.3) * 9137.1;
  return x - Math.floor(x);
}

/** Đồng hoa: a big day sky over low hills and a close meadow of ferns and wildflowers. */
export function MeadowScene() {
  return (
    <Strip seed={5} label="Tranh: đồng cỏ đầy hoa dại dưới bầu trời nhiều mây" className="strip-hill">
      <div className="strip-layer strip-sky" style={d(-18)} />
      <div className="strip-layer strip-hills" style={d(-6)} />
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
      <picture className="strip-char strip-spirit" style={{ left: "14%", bottom: "19%", width: "clamp(22px, 2.6vw, 38px)", ...d(8) }}>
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
