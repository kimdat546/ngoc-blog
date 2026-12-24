// One painted detail of the forest per category (ferns, wisteria, stars, the spirit…),
// cut from the hero paintings by scripts/forest-category-art.py.
const CATEGORY_ART = [
  "doc-cham-cham",
  "chung-mot-bau-troi",
  "duoi-ngon-co-lungta",
  "hooponopono",
  "child",
  "reiki",
  "endearment",
  "hit-tho",
  "healing-memoir",
  "toi-dang-la",
  "tu-trai-long",
  "chiem-nghiem",
];

/** Picture for a category; a new category without its own gets a stable one by hash. */
export function categoryArt(slug: string): string {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  const key = CATEGORY_ART.includes(slug) ? slug : CATEGORY_ART[h % CATEGORY_ART.length];
  return `/images/forest/cat/${key}.webp`;
}
