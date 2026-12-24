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
import PostCard from "../components/PostCard";
import PostMeta from "@/components/PostMeta";
import CategoryBadge from "../components/CategoryBadge";
import SectionTitle from "../components/SectionTitle";

// The post sits straight on the page (no sheet around it). `lk-reading` keeps this page's
// paper light in the evening too, so the text colours chosen in Contentful stay readable.
export default function PostView({ post, related, excerpt }: { post: BlogPost; related: BlogPost[]; excerpt: ReactNode }) {
  return (
    <div className="lk-reading min-h-screen">
      <main className="container mx-auto px-5 pb-16 pt-24 sm:px-6 sm:pt-28">
        <article className="mx-auto max-w-[44rem]">
          <header>
            <Link href="/posts" className="text-page-muted inline-flex items-center gap-1 text-lg hover:opacity-80">
              ← Trở về
            </Link>
            {post.category && (
              <div className="mt-6">
                <CategoryBadge name={post.category} slug={post.categorySlug} />
              </div>
            )}
            <h1 className="mt-4 text-[2rem] font-semibold leading-tight text-ink [text-wrap:balance] sm:text-5xl">{post.title}</h1>
            <PostMeta date={post.date} readTime={post.readTime} className="mt-4 text-[#5a5562]" />
          </header>

          {post.image && (
            <img src={contentfulImageUrl(post.image, 1400)} alt="" className="mt-8 aspect-video w-full rounded-2xl object-cover" />
          )}

          <div className="reading mx-auto mt-10 max-w-[40rem] text-ink">
            <div className="mb-8 text-[1.2rem] italic leading-relaxed text-[#4a4652]">{excerpt}</div>
            <PostContent document={post.contentRichText} />
            <HashtagList tags={post.hashtags} />
          </div>

          <PostDisclaimer />
        </article>

        <div className="mx-auto mt-14 max-w-[44rem]">
          <CommentSection postSlug={post.slug} postId={post.id} postTitle={post.title} />
        </div>

        {related.length > 0 && (
          <section className="mx-auto mt-20 max-w-5xl" aria-labelledby="related-title">
            <SectionTitle>
              <span id="related-title">Có thể bạn cũng thích</span>
            </SectionTitle>
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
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
