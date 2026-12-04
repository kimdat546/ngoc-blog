import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Footer from "@/themes/ladakh/components/Footer";
import PostDisclaimer from "@/components/PostDisclaimer";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { getEmbeddableYouTube, paragraphHasYouTubeEmbed } from "@/lib/youtube";
import CommentSection from "@/components/CommentSection";
import PostContent from "@/components/PostContent";
import { renderColoredText } from "@/lib/textColor";
import {
  getBlogPosts,
  getPostById,
  getPostBySlug,
  getRelatedPosts,
} from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import Companion from "@/themes/ladakh/components/Companion";
import Signature from "@/themes/ladakh/components/Signature";
import PostCard, { formatDateVi } from "@/themes/ladakh/components/PostCard";
import ReadingModeToggle from "@/themes/ladakh/components/ReadingModeToggle";
import { InkRule } from "@/themes/ladakh/components/Doodles";
import { categoryTheme } from "@/themes/ladakh/components/categoryTheme";
import { toPostSummary } from "@/lib/blogData";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { BLOCKS, INLINES, Block, Inline } from "@contentful/rich-text-types";
import type { ReactNode } from "react";

// Contentful sys.id: 22-char base62 (alphanumeric, no hyphens). Slugs are kebab-case with hyphens.
const CONTENTFUL_ID_RE = /^[A-Za-z0-9]{22}$/;

// Pages are prebuilt at deploy and refreshed in the background at most every
// 10 minutes (and on demand via /api/revalidate). New slugs render on first visit.
export const revalidate = 600;

export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return posts.filter((p) => p.slug).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  if (CONTENTFUL_ID_RE.test(slug)) {
    return {};
  }

  const post = await getPostBySlug(slug);
  if (!post) return {};

  const description = post.excerpt.slice(0, 200).trim();
  const url = `/post/${post.slug}`;

  return {
    title: post.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description,
      images: post.image ? [post.image] : undefined,
      publishedTime: post.date,
      tags: post.category ? [post.category] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: post.image ? [post.image] : undefined,
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (CONTENTFUL_ID_RE.test(slug)) {
    const legacyPost = await getPostById(slug);
    if (legacyPost?.slug) {
      permanentRedirect(`/post/${legacyPost.slug}`);
    }
  }

  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = await getRelatedPosts(post);
  // Structured data so search engines understand this is a blog post.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt.slice(0, 200),
    image: post.image ? [post.image] : undefined,
    datePublished: post.date,
    dateModified: post.updatedAt,
    articleSection: post.category || undefined,
    inLanguage: "vi",
    mainEntityOfPage: `${SITE_URL}/post/${post.slug}`,
    publisher: { "@type": "Organization", name: "My Forest Blog" },
  };

  const theme = categoryTheme(post.categorySlug);

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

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
            {documentToReactComponents(post.excerptRichText, {
              renderText: renderColoredText,
              renderNode: {
                [BLOCKS.PARAGRAPH]: (
                  node: Block | Inline,
                  children: ReactNode
                ) =>
                  paragraphHasYouTubeEmbed(node) ? (
                    <div className="mb-4">{children}</div>
                  ) : (
                    <p className="mb-4">{children}</p>
                  ),
                [BLOCKS.QUOTE]: (
                  _node: Block | Inline,
                  children: ReactNode
                ) => (
                  <blockquote className="blog-quote">
                    <div className="quote-content text-lg leading-relaxed text-forest">
                      {children}
                    </div>
                  </blockquote>
                ),
                [INLINES.HYPERLINK]: (
                  node: Block | Inline,
                  children: ReactNode
                ) => {
                  const uri = (node as Inline).data.uri as string;
                  const yt = getEmbeddableYouTube(node as Inline);
                  if (yt) {
                    return <YouTubeEmbed videoId={yt.videoId} start={yt.start} />;
                  }
                  return (
                    <a
                      href={uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-moss underline underline-offset-2 cursor-pointer hover:text-forest transition-colors break-words"
                    >
                      {children}
                    </a>
                  );
                },
              },
            })}
            </div>

            <PostContent document={post.contentRichText} />

            <InkRule className="mx-auto mt-14 h-4 w-56 text-[#b9a5dc]" />
            <Signature className="mt-8" />
          </div>

          <PostDisclaimer />
        </article>

        <div className="mx-auto mt-14 max-w-3xl">
          <CommentSection postSlug={post.slug} postId={post.id} postTitle={post.title} />
        </div>

        {relatedPosts.length > 0 && (
          <section className="mx-auto mt-20 max-w-5xl" aria-labelledby="related-title">
            <p className="text-page-accent font-hand text-xl">lật tiếp trang khác</p>
            <h2 id="related-title" className="text-page text-3xl font-semibold"><span className="scribble-underline">Có thể bạn cũng thích</span></h2>
            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((rp, i) => (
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
