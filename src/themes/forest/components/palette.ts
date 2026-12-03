// Artbook palette: every category is a colour swatch taken from the hero painting,
// assigned by meaning (not by hash) so the colours say something.
//   paint: the swatch colour (decorative, can be light)
//   ink:   a darker shade of the same hue for text on the paper (WCAG AA on day
//          paper #ece8de and on the warm night paper #d9ccb0)

export interface Swatch {
  paint: string;
  ink: string;
  /** short painter's note for the swatch, Vietnamese */
  note: string;
}

const BY_SLUG: Record<string, Swatch> = {
  reiki: { paint: "#8d7cc4", ink: "#4f3d84", note: "tím trăng" },
  hooponopono: { paint: "#b5a3d8", ink: "#563f86", note: "oải hương" },
  "doc-cham-cham": { paint: "#93ae5c", ink: "#3e5a1f", note: "xanh matcha" },
  "duoi-ngon-co-lungta": { paint: "#4f82b8", ink: "#2b5182", note: "xanh cờ gió" },
  "chung-mot-bau-troi": { paint: "#8dbbdc", ink: "#2f5a7c", note: "xanh trời" },
  endearment: { paint: "#eab19b", ink: "#8a4128", note: "hồng đào" },
  "hit-tho": { paint: "#e6c15a", ink: "#6e520c", note: "vàng nắng" },
  "healing-memoir": { paint: "#e2a6b2", ink: "#8b3a4c", note: "hồng thạch anh" },
  "toi-dang-la": { paint: "#9bb19a", ink: "#3d5940", note: "xanh rêu sương" },
  "tu-trai-long": { paint: "#c99772", ink: "#7a4826", note: "nâu đất ấm" },
  "chiem-nghiem": { paint: "#6d7bae", ink: "#3a4677", note: "chàm đêm" },
  child: { paint: "#a98ad8", ink: "#59408a", note: "tím phượng" },
};

const FALLBACK: Swatch[] = [
  { paint: "#93ae5c", ink: "#3e5a1f", note: "xanh cỏ" },
  { paint: "#8dbbdc", ink: "#2f5a7c", note: "xanh trời" },
  { paint: "#a98ad8", ink: "#59408a", note: "tử đằng" },
  { paint: "#eab19b", ink: "#8a4128", note: "hồng đào" },
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function swatchFor(slug: string | undefined | null): Swatch {
  if (!slug) return BY_SLUG.child;
  return BY_SLUG[slug] ?? FALLBACK[hash(slug) % FALLBACK.length];
}

/** Ngọc's colours, picked off the hero painting, for the character sheet. */
export const SCENE_COLOURS = [
  { paint: "#6e3a37", name: "tóc nâu đỏ" },
  { paint: "#e9a58e", name: "váy hoa đào" },
  { paint: "#f2b6a8", name: "má hồng" },
  { paint: "#a98ad8", name: "tử đằng" },
  { paint: "#93ae5c", name: "matcha" },
  { paint: "#f1e3b8", name: "ánh trăng" },
];
