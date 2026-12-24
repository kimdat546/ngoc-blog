// Small hero characters that keep the reader company in page corners.
// Decorative only (empty alt), lazy, hidden in reading mode (html[data-quiet]).
// Ladakh theme: dragon / pup / spirit are the scarf versions (public/images/hero-ladakh,
// scripts/hero-ladakh-assets.py); the black cat stays the forest one.
const F = "/images/hero";
const L = "/images/hero-ladakh";
const ASSETS = {
  cat: { dir: F, file: "cat-closed", w: 1183, h: 1037, widths: [120, 200, 300] },
  catAwake: { dir: F, file: "cat-open", w: 1183, h: 1037, widths: [120, 200, 300] },
  pup: { dir: L, file: "pup", w: 1047, h: 1130, widths: [160, 240, 360] },
  spirit: { dir: L, file: "spirit-sit", w: 649, h: 1098, widths: [60, 100, 150] },
  spiritWave: { dir: L, file: "spirit-ride-wave", w: 1073, h: 1135, widths: [60, 100, 150] },
  dragon: { dir: L, file: "dragon", w: 2589, h: 676, widths: [320, 480, 720] },
  girl: { dir: F, file: "girl", w: 1105, h: 1295, widths: [180, 300, 440] },
} as const;

export type CompanionName = keyof typeof ASSETS;

export function companionSrc(name: CompanionName, width: number, ext: "webp" | "avif" = "webp") {
  const a = ASSETS[name];
  const w = a.widths.find((x) => x >= width) ?? a.widths[a.widths.length - 1];
  return `${a.dir}/${a.file}-${w}.${ext}`;
}

export default function Companion({
  name,
  width,
  className = "",
  motion = "breathe",
  flip = false,
  alt = "",
}: {
  name: CompanionName;
  /** rendered CSS width in px */
  width: number;
  className?: string;
  motion?: "breathe" | "drift" | "sway" | "none";
  flip?: boolean;
  alt?: string;
}) {
  const a = ASSETS[name];
  const set = (ext: "webp" | "avif") => a.widths.map((w) => `${a.dir}/${a.file}-${w}.${ext} ${w}w`).join(", ");
  return (
    <span className={`companion ${className}`} aria-hidden={alt ? undefined : true}>
      <picture className={`block ${motion === "none" ? "" : motion}`}>
        <source type="image/avif" srcSet={set("avif")} sizes={`${width}px`} />
        <img
          src={companionSrc(name, width)}
          srcSet={set("webp")}
          sizes={`${width}px`}
          width={width}
          height={Math.round((width * a.h) / a.w)}
          alt={alt}
          loading="lazy"
          fetchPriority="low"
          decoding="async"
          className="block h-auto"
          style={{ width, transform: flip ? "scaleX(-1)" : undefined }}
        />
      </picture>
    </span>
  );
}
