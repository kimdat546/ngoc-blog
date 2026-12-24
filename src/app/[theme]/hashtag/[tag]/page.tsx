import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HashtagView from "@/components/hashtags/HashtagView";
import { getBlogPosts, getPostsByHashtag, toPostSummary } from "@/lib/blogData";
import { hashtagHref, hashtagKey } from "@/lib/hashtags";
import { isTheme } from "@/themes/registry";

// Tags known at deploy are prebuilt and refreshed at most every 10 minutes (and via /api/revalidate).
// Newer tags work at once but are rendered per visit until the next deploy.
export const revalidate = 600;

type Params = { params: Promise<{ theme: string; tag: string }> };

export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return [...new Set(posts.flatMap((p) => p.hashtags.map((t) => t.key)))].map((tag) => ({ tag }));
}

async function load(param: string) {
  let key: string;
  try {
    key = hashtagKey(decodeURIComponent(param)); // Vietnamese segments arrive percent-encoded
  } catch {
    return null;
  }
  const posts = await getPostsByHashtag(key);
  const tag = posts[0]?.hashtags.find((t) => t.key === key);
  return tag ? { tag, posts } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const found = await load((await params).tag);
  if (!found) return {};
  const title = `#${found.tag.label}`;
  const description = `Những bài viết có hashtag ${title} trên My Forest Blog.`;
  const url = hashtagHref(found.tag);
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function HashtagPage({ params }: Params) {
  const { theme, tag } = await params;
  const found = await load(tag);
  if (!found || !isTheme(theme)) notFound();
  return <HashtagView theme={theme} label={found.tag.label} posts={found.posts.map((p) => toPostSummary(p))} />;
}
