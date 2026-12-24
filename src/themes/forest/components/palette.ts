const CATEGORY_ART = new Map([
  ["doc-cham-cham", "leaf"],
  ["chung-mot-bau-troi", "feather"],
  ["duoi-ngon-co-lungta", "pinecone"],
  ["hooponopono", "pebbles"],
  ["child", "mushroom"],
  ["reiki", "firefly-jar"],
  ["endearment", "wisteria"],
  ["hit-tho", "fiddlehead"],
  ["healing-memoir", "nest"],
  ["toi-dang-la", "acorn"],
  ["tu-trai-long", "wild-strawberry"],
  ["chiem-nghiem", "golden-moth"],
]);
const objects = [...CATEGORY_ART.values()];

/** Picture for a category; a new category without its own gets a stable one by hash. */
export function categoryArt(slug: string): string {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  const key = CATEGORY_ART.get(slug) ?? objects[h % objects.length];
  return `/images/forest/cat/${key}.webp`;
}
