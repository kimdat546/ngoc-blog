import type { ReactNode } from "react";
import { washMask, washRim } from "./edges";

/**
 * A picture laid on the paper as a watercolour wash: irregular bleeding edge
 * (SVG mask), darker pooled rim, paper tooth showing through, warmed slightly so
 * photos sit in the painting's palette. No frame.
 */
export default function Wash({
  shape = "wide",
  seed = 1,
  className = "",
  children,
}: {
  shape?: "wide" | "tall" | "square";
  seed?: number;
  className?: string;
  children: ReactNode;
}) {
  const mask = washMask(shape, seed);
  return (
    <div className={`wash wash-${shape} ${className}`} style={{ maskImage: mask, WebkitMaskImage: mask }}>
      {children}
      <span className="wash-rim" style={{ backgroundImage: washRim(shape, seed) }} aria-hidden="true" />
    </div>
  );
}
