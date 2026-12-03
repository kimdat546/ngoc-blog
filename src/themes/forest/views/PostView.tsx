import Link from "next/link";
import type { ReactNode } from "react";
import type { BlogPost } from "@/lib/blogData";
import { toPostSummary } from "@/lib/blogData";
import PostContent from "@/components/PostContent";
import PostDisclaimer from "@/components/PostDisclaimer";
import CommentSection from "@/components/CommentSection";
import ReadingModeToggle from "../components/ReadingModeToggle";
import { Signature, TitleCat, formatDateVi } from "../components/ui";
import { CatTag, Note, PlateSpread, SpreadHead, Wash } from "../components/plates";
import { swatchFor } from "../components/palette";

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

      <header className="mx-auto mt-10 max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {post.category ? <CatTag slug={post.categorySlug} name={post.category} className="-rotate-1" /> : <span />}
          <ReadingModeToggle />
        </div>
        <h1 className="text-page mt-5 text-[2.2rem] font-medium leading-[1.1] tracking-tight [text-wrap:balance] sm:text-[3.3rem]">{post.title}</h1>
        <p className="text-page-muted mt-4">
          <time dateTime={post.date}>{formatDateVi(post.date)}</time>
          {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
        </p>
      </header>

      {post.image && (
        <div className="relative z-10 mx-auto mt-10 max-w-4xl px-1 sm:px-6">
          <Wash src={post.image} width={1400} aspect="16/9" seed={2} color={swatchFor(post.categorySlug).paint} priority className="pl-cover" />
          <Note arrow="down-left" className="fr-extra -top-9 right-2 hidden sm:inline-flex">
            tranh mở đầu
          </Note>
          <TitleCat width={86} className="-top-[58px] left-[12%] z-10 hidden sm:block" />
        </div>
      )}

      <div className={`relative mx-auto max-w-3xl ${post.image ? "-mt-16 sm:-mt-24" : "mt-12"}`}>
        {!post.image && <TitleCat width={88} className="-top-[64px] right-8 z-10 hidden sm:block" />}
        <article className={`fr-panel px-5 pb-12 sm:px-12 md:px-16 ${post.image ? "pt-24 sm:pt-32" : "pt-10"}`}>
          <div className="fr-reading mx-auto max-w-[40rem] text-ink">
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
        <section className="mx-auto mt-24 max-w-6xl" aria-labelledby="related-title">
          <SpreadHead kicker="lật tiếp vài trang" title="Có thể bạn cũng thích" id="related-title" />
          <div className="mt-16">
            <PlateSpread posts={related.slice(0, 3).map((rp) => toPostSummary(rp))} notes={false} />
          </div>
        </section>
      )}
    </main>
  );
}
