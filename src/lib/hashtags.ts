// Hashtags of a blog post (optional Contentful field `hashtags`: Short text, list).
// Vietnamese letters keep their diacritics ("gió" and "giỏ" are different tags); text is
// always NFC so tags match no matter which keyboard typed them.

export interface Hashtag {
  /** What readers see, without "#": "cờLungta" */
  label: string;
  /** Matching key + URL segment: "cờlungta" */
  key: string;
}

/** Lowercase, letters/digits only: "#Gió thổi" and "gióthổi" are the same tag. */
export function hashtagKey(text: string): string {
  return text.normalize("NFC").toLocaleLowerCase("vi").replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
}

/** Accepts the raw CMS value (missing field, list, or several tags typed into one item). */
export function parseHashtags(value: unknown): Hashtag[] {
  const items = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  const seen = new Map<string, Hashtag>();
  for (const item of items) {
    if (typeof item !== "string") continue;
    for (const part of item.normalize("NFC").split(/[#,;\n]/)) {
      const label = part.replace(/\s+/g, "");
      const key = hashtagKey(label);
      if (key && !seen.has(key)) seen.set(key, { label, key });
    }
  }
  return [...seen.values()];
}

export const hashtagHref = (tag: Hashtag) => `/hashtag/${encodeURIComponent(tag.key)}`;

/** Same folding for the search text and the typed query. */
export const foldSearch = (text: string) => text.normalize("NFC").toLowerCase();
