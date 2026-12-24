import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import type { ThemeId } from "@/themes/registry";
import { Footer as ForestFooter } from "@/themes/forest";
import { PostGrid } from "@/themes/forest/components/plates";
import LadakhFooter from "@/themes/ladakh/components/Footer";
import PostCard from "@/themes/ladakh/components/PostCard";
import { FramedCard } from "@/themes/lapland/home/FramedPosts";
import LaplandFooter from "@/themes/lapland/layout/LaplandFooter";
import XmasBand from "@/themes/lapland/pages/XmasBand";

/** /hashtag/<tag>: every post with the tag, in the theme's own post cards. */
export default function HashtagView({ theme, label, posts }: { theme: ThemeId; label: string; posts: PostSummary[] }) {
  if (theme === "christmas")
    return (
      <>
        <div className="xp-page">
          <XmasBand title={<span className="break-words">#{label}</span>}>
            <p className="xp-sub">
              <Link href="/posts" className="xp-back">← Trở về</Link>
              <span className="xp-dot">·</span>{posts.length} bài viết
            </p>
          </XmasBand>
          <ul className="container mx-auto grid gap-x-8 gap-y-12 px-5 pb-16 pt-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
            {posts.map((p, i) => <FramedCard key={p.id} post={p} i={i} />)}
          </ul>
        </div>
        <LaplandFooter />
      </>
    );

  return (
    <div className="min-h-screen">
      <main className="container mx-auto max-w-6xl px-5 pb-20 pt-28 sm:px-6 sm:pt-32">
        <Link href="/posts" className={theme === "forest" ? "fr-back" : "text-page-muted hover:opacity-80"}>← Trở về</Link>
        <h1 className="text-page mt-6 break-words text-4xl font-semibold leading-tight sm:text-5xl">#{label}</h1>
        <p className="text-page-muted mt-3">{posts.length} bài viết</p>
        {theme === "forest" ? (
          <div className="mt-16">
            <PostGrid posts={posts} headingLevel={2} eager={1} />
          </div>
        ) : (
          <div className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => <PostCard key={p.id} post={p} index={i} />)}
          </div>
        )}
      </main>
      {theme === "forest" ? <ForestFooter /> : <LadakhFooter />}
    </div>
  );
}
