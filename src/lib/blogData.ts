import { cache } from 'react';
import { publishedEntries } from './contentful';
import { Document } from '@contentful/rich-text-types';
import { documentToPlainTextString } from '@contentful/rich-text-plain-text-renderer';
import { stripColorSyntax } from './textColor';
import { foldSearch, parseHashtags, type Hashtag } from './hashtags';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  excerptRichText: Document;
  content: string;
  contentRichText: Document;
  category: string;
  categoryId: string;
  categorySlug: string;
  date: string;
  readTime: string;
  featured: boolean;
  image: string;
  hashtags: Hashtag[];
  updatedAt: string;
}

function transformContentfulPost(entry: any): BlogPost {
  const fields = entry.fields;
  const categoryName = fields.category?.fields?.name || '';
  const imageUrl = fields.featuredImage?.fields?.file?.url ? `https:${fields.featuredImage.fields.file.url}` : '';

  return {
    id: entry.sys.id,
    title: fields.title,
    slug: fields.slug,
    excerpt: fields.excerpt ? stripColorSyntax(documentToPlainTextString(fields.excerpt)) : '',
    excerptRichText: fields.excerpt ?? { nodeType: 'document', data: {}, content: [] },
    content: stripColorSyntax(documentToPlainTextString(fields.content)),
    contentRichText: fields.content,
    category: categoryName,
    categoryId: fields.category?.sys?.id || '',
    categorySlug: fields.category?.fields?.slug || '',
    date: fields.publishDate,
    readTime: fields.readTime ?? '',
    featured: false, // You can add a "featured" boolean field if needed
    image: imageUrl,
    hashtags: parseHashtags(fields.hashtags),
    updatedAt: entry.sys.updatedAt,
  };
}

export const getBlogPosts = cache(async (): Promise<BlogPost[]> =>
  (await publishedEntries('blogPost')).map(transformContentfulPost)
);

// Detail, listing and tag pages always use the same published fields.
export const getPostsByHashtag = async (key: string): Promise<BlogPost[]> =>
  (await getBlogPosts()).filter((p) => p.hashtags.some((t) => t.key === key));

export const getFeaturedPosts = async () => (await getBlogPosts()).slice(0, 3);

export const getPostsByCategoryIds = async (categoryIds: string[]) =>
  (await getBlogPosts()).filter((p) => categoryIds.includes(p.categoryId));

export const getPostsByCategory = async (slug: string) =>
  (await getBlogPosts()).filter((p) => p.categorySlug === slug);

export const getPostBySlug = cache(async (slug: string) =>
  (await getBlogPosts()).find((p) => p.slug === slug) ?? null
);

export const getPostById = cache(async (id: string) =>
  (await getBlogPosts()).find((p) => p.id === id) ?? null
);

export const getRelatedPosts = async (post: BlogPost, limit = 3) => {
  if (!post.categoryId) return [];
  return (await getBlogPosts())
    .filter((p) => p.categoryId === post.categoryId && p.id !== post.id)
    .slice(0, limit);
};

// Lightweight shape for listing pages rendered by client components (keeps the
// rich-text documents out of the client payload).
export interface PostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  categorySlug: string;
  date: string;
  readTime: string;
  image: string;
  searchText?: string;
}

export function toPostSummary(post: BlogPost, { withSearchText = false } = {}): PostSummary {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    category: post.category,
    categorySlug: post.categorySlug,
    date: post.date,
    readTime: post.readTime,
    image: post.image,
    ...(withSearchText
      ? { searchText: foldSearch([post.title, post.excerpt, post.content, ...post.hashtags.map((t) => `#${t.label}`)].join('\n')) }
      : {}),
  };
}
