import Link from "next/link";
import type { ReactNode } from "react";
import type { BlogPost } from "@/lib/blogData";
import { toPostSummary } from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import PostContent from "@/components/PostContent";
import HashtagList from "@/components/hashtags/HashtagList";
import PostDisclaimer from "@/components/PostDisclaimer";
import PostMeta from "@/components/PostMeta";
import CommentSection from "@/components/CommentSection";
import { CategoryBadge, PostGrid, SpreadHead } from "../components/plates";

// /post/[slug]: the post is written straight on the page (no sheet around it).
// `excerpt` is the rendered rich-text excerpt (rendering stays in the route).
export default function PostView({ post, related, excerpt }: { post: BlogPost; related: BlogPost[]; excerpt: ReactNode }) {
  return (
    <main className="container mx-auto px-5 pb-12 pt-24 sm:px-6 sm:pt-28">
      <div className="mx-auto max-w-3xl">
        <Link href="/posts" className="fr-back">
          ← Trở về
        </Link>
        <header className="mt-8">
          {post.category && <CategoryBadge slug={post.categorySlug} name={post.category} />}
          <h1 className="text-page mt-4 text-[2.2rem] font-semibold leading-[1.15] tracking-tight [text-wrap:balance] sm:text-[3.1rem]">{post.title}</h1>
          <PostMeta date={post.date} readTime={post.readTime} className="text-page-muted mt-4" />
        </header>
      </div>

      {post.image && (
        <img
          src={contentfulImageUrl(post.image, 1400)}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="fr-cover mx-auto mt-10"
        />
      )}

      <article className="fr-reading mx-auto mt-12 max-w-[42rem] text-ink">
        <div className="mb-8 text-[1.2rem] italic leading-relaxed">{excerpt}</div>
        <PostContent document={post.contentRichText} />
        <HashtagList tags={post.hashtags} />
        <span className="fr-ornament mx-auto mt-14 block" aria-hidden="true" />
        <PostDisclaimer />
      </article>

      <div className="fr-comments mx-auto mt-14 max-w-[42rem]">
        <CommentSection postSlug={post.slug} postId={post.id} postTitle={post.title} />
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-20 max-w-6xl" aria-labelledby="related-title">
          <SpreadHead title="Có thể bạn cũng thích" id="related-title" vine={false} />
          <div className="mt-8">
            <PostGrid posts={related.slice(0, 3).map((rp) => toPostSummary(rp))} />
          </div>
        </section>
      )}
    </main>
  );
}
