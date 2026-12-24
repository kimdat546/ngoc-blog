import type { CSSProperties, ReactNode } from "react";

/* ---------- hero characters ---------- */
const CHARS = {
  cat: { file: "cat-closed", w: 1183, h: 1037, widths: [120, 200, 300] },
  catAwake: { file: "cat-open", w: 1183, h: 1037, widths: [120, 200, 300] },
  pup: { file: "pup", w: 1258, h: 1076, widths: [120, 200, 300] },
  spirit: { file: "spirit", w: 600, h: 1091, widths: [60, 100, 150] },
  dragon: { file: "dragon", w: 2590, h: 674, widths: [320, 480, 720] },
  girl: { file: "girl", w: 1105, h: 1295, widths: [180, 300, 440] },
} as const;
export type CharName = keyof typeof CHARS;

/** One of the hero's characters as a small decorative picture (lazy, alt="" unless given). */
export function Char({
  name,
  width,
  className = "",
  style,
  alt = "",
  flip = false,
  eager = false,
}: {
  name: CharName;
  width: number;
  className?: string;
  style?: CSSProperties;
  alt?: string;
  flip?: boolean;
  eager?: boolean;
}) {
  const c = CHARS[name];
  const set = (ext: string) => c.widths.map((w) => `/images/hero/${c.file}-${w}.${ext} ${w}w`).join(", ");
  const sizes = `${width}px`;
  return (
    <picture className={`fr-char ${className}`} style={{ width, ...style }} aria-hidden={alt ? undefined : true}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        src={`/images/hero/${c.file}-${c.widths[0]}.webp`}
        srcSet={set("webp")}
        sizes={sizes}
        width={width}
        height={Math.round((width * c.h) / c.w)}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        fetchPriority="low"
        decoding="async"
        style={flip ? { transform: "scaleX(-1)" } : undefined}
      />
    </picture>
  );
}

/* ---------- text pieces ---------- */
export function SectionTitle({
  kicker,
  children,
  as: Tag = "h2",
  id,
  className = "",
  onPanel = false,
}: {
  kicker?: ReactNode;
  children: ReactNode;
  as?: "h1" | "h2";
  id?: string;
  className?: string;
  /** true when the title sits on a cream panel (fixed dark ink) instead of the page */
  onPanel?: boolean;
}) {
  return (
    <div className={className}>
      {kicker && <p className={"text-page-muted text-lg"}>{kicker}</p>}
      <Tag id={id} className={`${onPanel ? "text-ink" : "text-page"} ${Tag === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl"} font-semibold tracking-tight`}>
        <span className="scribble-underline">{children}</span>
      </Tag>
    </div>
  );
}
