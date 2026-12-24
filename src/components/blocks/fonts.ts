import { Be_Vietnam_Pro, Dancing_Script, Playfair_Display } from "next/font/google";

// Fonts authors can pick for a "Styled Text" block. All support Vietnamese.
const dancingScript = Dancing_Script({ subsets: ["vietnamese"], display: "swap" });
const playfair = Playfair_Display({ subsets: ["vietnamese"], style: ["normal", "italic"], display: "swap" });
const beVietnam = Be_Vietnam_Pro({ subsets: ["vietnamese"], weight: ["400", "600"], display: "swap" });

export const BLOCK_FONTS = {
  serif: "", // site default (Source Serif 4)
  handwriting: dancingScript.className,
  notebook: "", // was Patrick Hand; dropped with ticket 26 (12/2026), old entries fall back to the site serif
  elegant: playfair.className,
  sans: beVietnam.className,
} as const;

export type BlockFont = keyof typeof BLOCK_FONTS;
