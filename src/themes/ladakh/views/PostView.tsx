import Link from "next/link";
import type { ReactNode } from "react";
import type { BlogPost } from "@/lib/blogData";
import PostDisclaimer from "@/components/PostDisclaimer";
import CommentSection from "@/components/CommentSection";
import PostContent from "@/components/PostContent";
import HashtagList from "@/components/hashtags/HashtagList";
import { contentfulImageUrl } from "@/lib/gallery";
import { toPostSummary } from "@/lib/blogData";
import Footer from "../components/Footer";
import Companion from "../components/Companion";
import Signature from "../components/Signature";
import PostCard, { formatDateVi } from "../components/PostCard";
import ReadingModeToggle from "../components/ReadingModeToggle";
import { InkRule } from "../components/Doodles";
import { categoryTheme } from "../components/categoryTheme";

export default function PostView({ post, related, excerpt }: { post: BlogPost; related: BlogPost[]; excerpt: ReactNode }) {
  const theme = categoryTheme(post.categorySlug);

  return (
    <div className="min-h-screen">

      <main className="container mx-auto px-3 pb-12 pt-24 sm:px-6 sm:pt-28">
        <div className="mx-auto max-w-3xl">
          <Link href="/posts" className="text-page-muted inline-flex items-center gap-1 font-hand text-xl hover:opacity-80">
            ← Quay lại sổ
          </Link>
        </div>

        <article className="sheet relative mx-auto mt-5 max-w-3xl px-5 pb-12 pt-10 sm:px-12 sm:pt-12 md:px-16">
          <span className="washi washi-top" style={{ ["--tape" as string]: theme.tape }} aria-hidden="true" />
          <Companion name="cat" width={78} className="-right-3 -top-[3.6rem] hidden sm:block" />

          <header className="mx-auto max-w-[40rem]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {post.category &&
                (post.categorySlug ? (
                  <Link href={`/category/${post.categorySlug}`} className="font-hand text-xl hover:underline" style={{ color: theme.ink }}>
                    {post.category}
                  </Link>
                ) : (
                  <span className="font-hand text-xl" style={{ color: theme.ink }}>{post.category}</span>
                ))}
              <ReadingModeToggle />
            </div>
            <h1 className="mt-3 text-[2rem] font-semibold leading-tight text-ink [text-wrap:balance] sm:text-5xl">{post.title}</h1>
            <p className="mt-4 text-[#5a5562]">
              <time dateTime={post.date}>{formatDateVi(post.date)}</time>
              {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
            </p>
          </header>

          {post.image && (
            <figure className="photo-frame relative mx-auto mt-8 max-w-[44rem] pb-3" style={{ transform: "rotate(-0.6deg)" }}>
              <span className="washi washi-corner" aria-hidden="true" />
              <img src={contentfulImageUrl(post.image, 1400)} alt="" className="aspect-video w-full object-cover" />
            </figure>
          )}

          <div className="reading mx-auto mt-10 max-w-[40rem] text-ink">
            <div className="text-[1.2rem] italic leading-relaxed text-[#4a4652] mb-8">
            {excerpt}
            </div>

            <PostContent document={post.contentRichText} />
            <HashtagList tags={post.hashtags} />

            <InkRule className="mx-auto mt-14 h-4 w-56 text-[#b9a5dc]" />
            <Signature className="mt-8" />
          </div>

          <PostDisclaimer />
        </article>

        <div className="mx-auto mt-14 max-w-3xl">
          <CommentSection postSlug={post.slug} postId={post.id} postTitle={post.title} />
        </div>

        {related.length > 0 && (
          <section className="mx-auto mt-20 max-w-5xl" aria-labelledby="related-title">
            <p className="text-page-accent font-hand text-xl">lật tiếp trang khác</p>
            <h2 id="related-title" className="text-page text-3xl font-semibold"><span className="scribble-underline">Có thể bạn cũng thích</span></h2>
            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((rp, i) => (
                <PostCard key={rp.id} post={toPostSummary(rp)} index={i + 1} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
