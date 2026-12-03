import Link from "next/link";
import type { ReactNode } from "react";
import type { BlogPost } from "@/lib/blogData";
import { toPostSummary } from "@/lib/blogData";
import PostContent from "@/components/PostContent";
import PostDisclaimer from "@/components/PostDisclaimer";
import CommentSection from "@/components/CommentSection";
import ReadingModeToggle from "../components/ReadingModeToggle";
import { CategoryPill, Framed, PostCard, SectionTitle, Signature, TitleCat, formatDateVi } from "../components/ui";

// /post/[slug]: a quiet page of painting paper in the forest; the cat keeps watch
// on top of it. `excerpt` is the rendered rich-text excerpt (rendering stays in the route).
export default function PostView({ post, related, excerpt }: { post: BlogPost; related: BlogPost[]; excerpt: ReactNode }) {
  return (
    <main className="container mx-auto px-3 pb-12 pt-24 sm:px-6 sm:pt-28">
      <div className="mx-auto max-w-3xl">
        <Link href="/posts" className="text-page-muted inline-flex items-center gap-1 font-hand text-xl hover:opacity-80">
          ← Về lối mòn
        </Link>
      </div>

      <div className="relative mx-auto mt-14 max-w-3xl">
        <TitleCat width={88} className="-top-[64px] right-8 z-10 hidden sm:block" />
        <article className="fr-panel px-5 pb-12 pt-9 sm:px-12 sm:pt-11 md:px-16">
          <header className="mx-auto max-w-[40rem]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {post.category ? <CategoryPill slug={post.categorySlug} name={post.category} /> : <span />}
              <ReadingModeToggle />
            </div>
            <h1 className="mt-4 text-[2rem] font-semibold leading-tight text-ink [text-wrap:balance] sm:text-5xl">{post.title}</h1>
            <p className="mt-4 text-[#5a5562]">
              <time dateTime={post.date}>{formatDateVi(post.date)}</time>
              {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
            </p>
          </header>

          {post.image && <Framed src={post.image} width={1400} aspect="16/9" priority className="mx-auto mt-8 max-w-[44rem]" />}

          <div className="fr-reading mx-auto mt-10 max-w-[40rem] text-ink">
            <div className="mb-8 text-[1.2rem] italic leading-relaxed text-[#4a4652]">{excerpt}</div>
            <PostContent document={post.contentRichText} />
            <svg className="mx-auto mt-14 block h-4 w-56 text-[#b9a5dc]" viewBox="0 0 220 16" fill="none" aria-hidden="true">
              <path d="M2 9 C 40 3, 70 14, 108 8 S 180 4, 218 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M104 4 c 3 3, 3 6, 0 9 M110 4 c -3 3, -3 6, 0 9" stroke="#8fae6b" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <Signature className="mt-8" />
          </div>

          <PostDisclaimer />
        </article>
      </div>

      <div className="fr-panel mx-auto mt-14 max-w-3xl px-5 pb-8 pt-8 sm:px-12">
        <CommentSection postSlug={post.slug} postId={post.id} postTitle={post.title} />
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-20 max-w-5xl" aria-labelledby="related-title">
          <SectionTitle kicker="đi tiếp lối khác" id="related-title">
            Có thể bạn cũng thích
          </SectionTitle>
          <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {related.slice(0, 3).map((rp) => (
              <PostCard key={rp.id} post={toPostSummary(rp)} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
