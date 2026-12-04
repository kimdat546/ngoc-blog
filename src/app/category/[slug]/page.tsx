import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryView, Footer } from "@/themes/forest";
import { getCategories, getCategoryBySlug, getChildCategories } from "@/lib/categoryData";
import { getPostsByCategoryIds, toPostSummary } from "@/lib/blogData";

// Prebuilt at deploy, refreshed at most every 10 minutes (and via /api/revalidate).
export const revalidate = 600;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.filter((c) => c.slug).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return {};
  const title = category.name;
  const description = category.description || `Những bài viết trong ngăn “${category.name}” của My Forest Blog.`;
  return {
    title,
    description,
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: { title, description, url: `/category/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [children, allCategories] = await Promise.all([getChildCategories(category.id), getCategories()]);
  // Parent may be unpublished/deleted; then the back link falls back to /posts.
  const parent = allCategories.find((c) => c.id === category.parentId) ?? null;
  const posts = await getPostsByCategoryIds([category.id, ...children.map((c) => c.id)]);
  return (
    <div className="min-h-screen">
      <CategoryView category={category} parent={parent} children={children} posts={posts.map((p) => toPostSummary(p))} />
      <Footer />
    </div>
  );
}
