import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import { notFound, permanentRedirect } from "next/navigation";
import { Footer } from "@/themes/forest";
import PostView from "@/themes/forest/views/PostView";
import LadakhPostView from "@/themes/ladakh/views/PostView";
import XmasPost from "@/themes/lapland/pages/XmasPost";
import LaplandFooter from "@/themes/lapland/layout/LaplandFooter";
import PostContent from "@/components/PostContent";
import PostDisclaimer from "@/components/PostDisclaimer";
import CommentSection from "@/components/CommentSection";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { getEmbeddableYouTube, paragraphHasYouTubeEmbed } from "@/lib/youtube";
import { renderColoredText } from "@/lib/textColor";
import { getBlogPosts, getPostById, getPostBySlug, getRelatedPosts, toPostSummary } from "@/lib/blogData";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { BLOCKS, INLINES, Block, Inline } from "@contentful/rich-text-types";
import type { ReactNode } from "react";

// Contentful sys.id: 22-char base62 (alphanumeric, no hyphens). Slugs are kebab-case with hyphens.
const CONTENTFUL_ID_RE = /^[A-Za-z0-9]{22}$/;

// Pages are prebuilt at deploy and refreshed in the background at most every
// 10 minutes (and on demand via /api/revalidate). New slugs render on first visit.
export const revalidate = 600;
// Overrides the [theme] layout's dynamicParams=false: slugs published after the build
// (and legacy /post/<sys.id> redirects) must render on first visit. Unknown
// themes are still rejected by the layout's isTheme() guard.
export const dynamicParams = true;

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
  params: Promise<{ theme: string; slug: string }>;
}) {
  const { theme, slug } = await params;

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

  const excerpt = documentToReactComponents(post.excerptRichText, {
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
            });

  const ld = (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
    />
  );

  if (theme === "ladakh")
    return (
      <>
        {ld}
        <LadakhPostView post={post} related={relatedPosts} excerpt={excerpt} />
      </>
    );

  if (theme === "christmas")
    return (
      <>
        {ld}
        <XmasPost
          post={post}
          excerpt={excerpt}
          body={<PostContent document={post.contentRichText} />}
          comments={
            <>
              <PostDisclaimer />
              <CommentSection postSlug={post.slug} postId={post.id} postTitle={post.title} />
            </>
          }
          related={relatedPosts.map((p) => toPostSummary(p))}
        />
        <LaplandFooter />
      </>
    );

  return (
    <div className="min-h-screen">
      {ld}
      <PostView post={post} related={relatedPosts} excerpt={excerpt} />
      <Footer />
    </div>
  );
}
