import type { CSSProperties, ReactNode } from "react";

// Graphite bits drawn on the artbook page: construction lines, a thin rule,
// a handwritten painter's note with a small arrow, and the signature.

/** Faint construction lines running past a picture's corners (decorative). */
export function Construction({ seed = 0, className = "" }: { seed?: number; className?: string }) {
  const j = (k: number) => ((Math.sin(seed * 7.1 + k * 3.7) + 1) / 2) * 6 - 3;
  // only short construction marks past the corners, like a painter's layout
  return (
    <svg className={`pencil-lines ${className}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M-5 ${5 + j(1) * 0.3} L 14 ${5 + j(2) * 0.3}`} />
      <path d={`M${5 + j(3) * 0.3} -5 L ${5 + j(4) * 0.3} 12`} />
      <path d={`M88 ${95 + j(5) * 0.3} L 106 ${95 + j(6) * 0.3}`} />
      <path d={`M${95 + j(7) * 0.3} 86 L ${95 + j(8) * 0.3} 106`} />
    </svg>
  );
}

/** A thin, slightly wavering pencil rule. */
export function PencilRule({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg className={`pencil-rule ${className}`} style={style} viewBox="0 0 300 6" preserveAspectRatio="none" aria-hidden="true">
      <path d="M1 3.4 C 60 2.2, 120 4.2, 180 3 S 270 2.6, 299 3.6" />
      <path d="M140 3.9 C 180 3.1, 230 4.1, 262 3.2" strokeOpacity="0.5" />
    </svg>
  );
}

/** Handwritten note in graphite, optionally with a little arrow. */
export function Note({
  children,
  arrow,
  className = "",
  as: Tag = "p",
}: {
  children: ReactNode;
  arrow?: "left" | "right" | "down" | "up";
  className?: string;
  as?: "p" | "span" | "figcaption";
}) {
  const rot = { right: 0, down: 90, left: 180, up: 270 }[arrow ?? "right"];
  return (
    <Tag className={`note ${className}`}>
      {arrow === "left" || arrow === "up" ? <Arrow rot={rot} /> : null}
      {children}
      {arrow === "right" || arrow === "down" ? <Arrow rot={rot} /> : null}
    </Tag>
  );
}

function Arrow({ rot }: { rot: number }) {
  return (
    <svg className="note-arrow" viewBox="0 0 40 16" style={{ rotate: `${rot}deg` }} aria-hidden="true">
      <path d="M2 9 C 12 4, 24 12, 36 7 M30 3 L 37 7 L 31 12" />
    </svg>
  );
}

export function Signature({ className = "" }: { className?: string }) {
  return (
    <p className={`signature ${className}`}>
      <span className="block">Từ trái tim tới trái tim,</span>
      <span className="mt-1 block text-[1.5em]">
        Ngọc <span aria-hidden="true">🍀</span>
      </span>
    </p>
  );
}

/** Serif section title with a small handwritten kicker above it. */
export function PageTitle({
  kicker,
  children,
  as: Tag = "h2",
  className = "",
  id,
}: {
  kicker?: ReactNode;
  children: ReactNode;
  as?: "h1" | "h2";
  className?: string;
  id?: string;
}) {
  return (
    <div className={className}>
      {kicker && <Note className="text-lg">{kicker}</Note>}
      <Tag id={id} className={`display ${Tag === "h1" ? "text-[2.6rem] sm:text-6xl" : "text-[2.2rem] sm:text-5xl"}`}>
        {children}
      </Tag>
    </div>
  );
}
