import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Footer from "@/components/Footer";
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
import ArtTile, { formatDateVi } from "@/components/artbook/ArtTile";
import Wash from "@/components/artbook/Wash";
import ReadingModeToggle from "@/components/artbook/ReadingModeToggle";
import { Note, PageTitle, PencilRule, Signature } from "@/components/artbook/Pencil";
import { swatchFor } from "@/components/artbook/palette";
import { swatchBg } from "@/components/artbook/edges";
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

  const sw = swatchFor(post.categorySlug);

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <main className="px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
        <article className="mx-auto max-w-[41rem]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/posts" className="note text-lg hover:text-page-accent">
              ← về cuốn sách
            </Link>
            <ReadingModeToggle />
          </div>

          <header className="mt-10">
            {post.category && (
              <Link href={post.categorySlug ? `/category/${post.categorySlug}` : "/posts"} className="note inline-flex items-center gap-2 text-lg hover:underline cat-ink" style={{ ["--ink" as string]: sw.ink }}>
                <span className="swatch-dot" style={{ backgroundImage: swatchBg(sw.paint, 5) }} aria-hidden="true" />
                {post.category}
              </Link>
            )}
            <h1 className="display mt-3 text-[2.4rem] leading-[1.08] sm:text-[3.4rem]">{post.title}</h1>
            <Note className="mt-4 text-lg">
              <time dateTime={post.date}>{formatDateVi(post.date)}</time>
              {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
            </Note>
          </header>
        </article>

        {post.image && (
          <figure className="mx-auto mt-10 max-w-[50rem]">
            <Wash shape="wide" seed={7} className="aspect-[16/9]">
              <img src={contentfulImageUrl(post.image, 1400)} alt="" fetchPriority="high" className="h-full w-full object-cover" />
            </Wash>
          </figure>
        )}

        <article className="mx-auto max-w-[41rem]">
          <div className="reading mt-12">
            <div className="mb-8 text-[1.22rem] italic leading-relaxed text-page-muted">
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

            <PencilRule className="mx-auto mt-16 h-2 w-48" />
            <Signature className="mt-8" />
          </div>

          <PostDisclaimer />

          <div className="mt-16">
            <CommentSection postSlug={post.slug} postId={post.id} postTitle={post.title} />
          </div>
        </article>

        {relatedPosts.length > 0 && (
          <section className="quiet-hide mx-auto mt-24 max-w-5xl" aria-labelledby="related-title">
            <PageTitle kicker="lật tiếp vài trang" id="related-title">Có thể bạn cũng thích</PageTitle>
            <div className="mt-12 grid items-start gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.slice(0, 3).map((rp, i) => (
                <ArtTile key={rp.id} post={toPostSummary(rp)} seed={i * 5 + 2} shape={i === 1 ? "tall" : "wide"} size="sm" className={i === 1 ? "lg:mt-14" : ""} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
