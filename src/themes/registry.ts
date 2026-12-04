import { isChristmas } from "@/lib/seasonalTheme";

/**
 * Site themes. Each lives in src/themes/<dir>/ and is rendered under the hidden
 * route segment src/app/[theme]/ (middleware rewrites /x → /<theme>/x).
 *
 * Resolution (src/middleware.ts): ?theme= (preview, not saved) > reader choice
 * (cookie `theme`, mirrored in localStorage) > in-season default (Christmas,
 * 1 Dec–6 Jan Vietnam time, src/lib/seasonalTheme.ts) > SITE_DEFAULT_THEME.
 */
export const THEMES = ["forest", "ladakh", "christmas"] as const;
export type ThemeId = (typeof THEMES)[number];

/** Out of season. The forest artbook continues the hero that main is heading to (feat/hero-webgl). */
export const SITE_DEFAULT_THEME: ThemeId = "forest";

export const THEME_COOKIE = "theme";
export const THEME_STORAGE_KEY = "theme";

export const THEME_INFO: Record<ThemeId, { icon: string; label: string; note: string }> = {
  forest: { icon: "🌲", label: "Khu rừng", note: "tranh vẽ khu rừng nhỏ" },
  ladakh: { icon: "⛰️", label: "Sổ tay Ladakh", note: "nhật ký trên đường" },
  christmas: { icon: "❄️", label: "Giáng sinh", note: "mùa đông tuyết rơi" },
};

export const isTheme = (v: unknown): v is ThemeId => typeof v === "string" && (THEMES as readonly string[]).includes(v);

/** Theme when the reader hasn't picked one. */
export function defaultTheme(now = new Date()): ThemeId {
  return isChristmas(now) ? "christmas" : SITE_DEFAULT_THEME;
}

export function resolveTheme(choice: string | undefined, now = new Date()): ThemeId {
  return isTheme(choice) ? choice : defaultTheme(now);
}
