import type { DoodleName } from "./Doodles";

// Each category gets its own page header: tape colour, accent ink and a doodle.
// Picked by a stable hash of the slug, so new categories in Contentful just work.
export interface CategoryTheme {
  ink: string; // accent text colour, AA on the cream sheet
  wash: string; // soft watercolour wash behind the header
  tape: string;
  doodle: DoodleName;
  flag: { bg: string; fg: string }; // Lungta flag colours (AA)
}

const THEMES: CategoryTheme[] = [
  { ink: "#3b5f9a", wash: "#cfdcf0", tape: "rgba(150,180,225,0.75)", doodle: "moon", flag: { bg: "#3b6ea8", fg: "#ffffff" } },
  { ink: "#5c5548", wash: "#efe8d6", tape: "rgba(235,225,200,0.85)", doodle: "feather", flag: { bg: "#f6f1e3", fg: "#2b2b36" } },
  { ink: "#9a3b31", wash: "#f4d3c8", tape: "rgba(238,179,156,0.8)", doodle: "heart", flag: { bg: "#b4443a", fg: "#ffffff" } },
  { ink: "#3d6a35", wash: "#d6e6cc", tape: "rgba(170,205,150,0.75)", doodle: "clover", flag: { bg: "#3f7a45", fg: "#ffffff" } },
  { ink: "#7a5a12", wash: "#f3e4b5", tape: "rgba(240,210,120,0.75)", doodle: "star", flag: { bg: "#e8c25a", fg: "#2b2b36" } },
  { ink: "#6a4e98", wash: "#e2d8f2", tape: "rgba(201,184,230,0.8)", doodle: "wisteria", flag: { bg: "#6a4e98", fg: "#ffffff" } },
  { ink: "#3d6a35", wash: "#dfe9d3", tape: "rgba(190,215,160,0.75)", doodle: "cup", flag: { bg: "#3f7a45", fg: "#ffffff" } },
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function categoryTheme(slug: string | undefined): CategoryTheme {
  if (!slug) return THEMES[5];
  return THEMES[hash(slug) % THEMES.length];
}

/** Lungta order (blue, white, red, green, yellow) for a row of flags. */
export const LUNGTA = [THEMES[0], THEMES[1], THEMES[2], THEMES[3], THEMES[4]];

/** Small deterministic tilt (deg) so cards don't all sit square. */
export function tiltFor(i: number) {
  return [-1.2, 0.8, -0.4, 1.1, -0.9, 0.5][i % 6];
}
