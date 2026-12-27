// Keep the unexpanded Delivery API response so the build and Next's data cache
// can share it without serialising circular links between Contentful entries.
export async function fetchPublished(kind) {
  const space = process.env.NEXT_PUBLIC_CONTENTFUL_SPACE_ID;
  const access = process.env.NEXT_PUBLIC_CONTENTFUL_ACCESS_TOKEN;
  if (!space || !access) throw new Error("Missing Contentful configuration");

  const url = new URL(`https://cdn.contentful.com/spaces/${space}/environments/master/entries`);
  url.searchParams.set("content_type", kind);
  url.searchParams.set("limit", "1000");
  if (kind === "blogPost") {
    url.searchParams.set("order", "-fields.publishDate");
    url.searchParams.set("include", "3");
  }

  // Cache only a successful, validated result. Never log an SDK request or its headers.
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${access}` },
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Contentful ${kind} HTTP ${response.status}`);
  const data = await response.json();
  const { items, total } = data;
  // A legacy category may refer to an unpublished parent. Posts must still
  // include all their linked entries and assets.
  if ((kind === "blogPost" && data.errors?.length) ||
      !total || items?.length !== total || data.skip !== 0 ||
      new Set(items.map(entry => entry.fields.slug)).size !== total ||
      items.some(({ fields, sys }) => !sys.id || !fields.slug ||
        (kind === "blogPost" ? !fields.title || !fields.content?.content : !fields.name))) {
    throw new Error(`Incomplete Contentful collection: ${kind}`);
  }
  return data;
}
