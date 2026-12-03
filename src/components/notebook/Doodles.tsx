// Hand-drawn doodles (pencil / ink strokes) used across the sketchbook pages.
// All are decorative: aria-hidden, stroke = currentColor.
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function Leaf(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M6 26c2-10 8-17 20-20-1 11-7 18-18 19" />
      <path d="M6 26c5-6 9-10 15-14" />
    </svg>
  );
}

export function Moon(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M21 4.5a11.5 11.5 0 1 0 6.6 17.3A9.5 9.5 0 0 1 21 4.5z" />
    </svg>
  );
}

export function Star(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M16 4l2.6 8.2 8.4.2-6.8 5 2.5 8.3L16 20.8l-6.7 4.9 2.5-8.3-6.8-5 8.4-.2z" />
    </svg>
  );
}

export function Clover(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M16 15c-4-1-7-4-5-7s5-1 5 2c0-3 3-5 5-2s-1 6-5 7z" />
      <path d="M16 16c-1 4-4 7-7 5s-1-5 2-5c-3 0-5-3-2-5s6 1 7 5z" />
      <path d="M16 16c1 4 4 7 7 5s1-5-2-5c3 0 5-3 2-5s-6 1-7 5z" />
      <path d="M16 17c0 4 1 8 3 11" />
    </svg>
  );
}

export function Wisteria(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M6 4c6 1 14 1 20 0" />
      <path d="M12 4v3M20 4v3" />
      <circle cx="11" cy="9.5" r="2" />
      <circle cx="14" cy="13" r="2" />
      <circle cx="11.5" cy="17" r="1.8" />
      <circle cx="13.5" cy="21" r="1.5" />
      <circle cx="12.5" cy="24.5" r="1.1" />
      <circle cx="21" cy="9.5" r="2" />
      <circle cx="19" cy="13.5" r="1.8" />
      <circle cx="21" cy="17.5" r="1.4" />
    </svg>
  );
}

export function Cup(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M6 13h17v4a8 8 0 0 1-8 8h-1a8 8 0 0 1-8-8z" />
      <path d="M23 15h2a3 3 0 0 1 0 6h-2.5" />
      <path d="M12 9c-1-2 1-3 0-5M17 9c-1-2 1-3 0-5" />
      <path d="M5 28h20" />
    </svg>
  );
}

export function Flag(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M7 28V4" />
      <path d="M7 5c5-2 9 2 14 0s4-1 4-1v11s-1 1-4 1-9-2-14 0" />
    </svg>
  );
}

export function Feather(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M6 27L22 9" />
      <path d="M10 22c-2-8 4-16 16-18 0 11-6 18-14 18" />
    </svg>
  );
}

export function Heart(p: P) {
  return (
    <svg viewBox="0 0 32 32" {...base} {...p}>
      <path d="M16 26C8 20 4 16 5 11c1-4 6-6 9-2l2 2 2-2c3-4 8-2 9 2 1 5-3 9-11 15z" />
    </svg>
  );
}

export function PaperClip(p: P) {
  return (
    <svg viewBox="0 0 24 56" {...base} strokeWidth={2} {...p}>
      <path d="M17 18v24a5 5 0 0 1-10 0V10a4 4 0 0 1 8 0v30a2 2 0 0 1-4 0V18" />
    </svg>
  );
}

// A wavy hand-drawn rule between sections
export function InkRule({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 16" preserveAspectRatio="none" className={className} {...base}>
      <path d="M2 9c30-6 55 5 90 1s60-7 95-2 55 6 92 0 70-5 119 2" />
      <path d="M190 4l6 5-6 5M210 4l-6 5 6 5" strokeWidth={1.2} />
    </svg>
  );
}

// Loose arrow like a pencil note pointing somewhere
export function ScribbleArrow(p: P) {
  return (
    <svg viewBox="0 0 64 32" {...base} {...p}>
      <path d="M3 24c12-14 30-18 52-10" />
      <path d="M47 8l9 6-10 5" />
    </svg>
  );
}

export const DOODLES = { leaf: Leaf, moon: Moon, star: Star, clover: Clover, wisteria: Wisteria, cup: Cup, flag: Flag, feather: Feather, heart: Heart } as const;
export type DoodleName = keyof typeof DOODLES;
