import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView, Footer } from "@/themes/forest";
import { getCategories, getCategoryBySlug, getChildCategories } from "@/lib/categoryData";
import { getPostsByCategoryIds, toPostSummary } from "@/lib/blogData";
import LadakhCategory from "@/themes/ladakh/views/CategoryView";
import XmasCategory from "@/themes/lapland/pages/XmasCategory";
import LaplandFooter from "@/themes/lapland/layout/LaplandFooter";

// Prebuilt at deploy, refreshed at most every 10 minutes (and via /api/revalidate).
export const revalidate = 600;
// Overrides the [theme] layout's dynamicParams=false: slugs published after the build
// (and legacy /post/<sys.id> redirects) must render on first visit. Unknown
// themes are still rejected by the layout's isTheme() guard.
export const dynamicParams = true;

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

export default async function CategoryPage({ params }: { params: Promise<{ theme: string; slug: string }> }) {
  const { theme, slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [children, allCategories] = await Promise.all([getChildCategories(category.id), getCategories()]);
  // Parent may be unpublished/deleted; then the back link falls back to /posts.
  const parent = allCategories.find((c) => c.id === category.parentId) ?? null;
  const posts = await getPostsByCategoryIds([category.id, ...children.map((c) => c.id)]);
  const props = { category, parent, children, posts: posts.map((p) => toPostSummary(p)) };
  if (theme === "ladakh") return <LadakhCategory {...props} />;
  if (theme === "christmas")
    return (
      <>
        <XmasCategory {...props} />
        <LaplandFooter />
      </>
    );
  return (
    <div className="min-h-screen">
      <CategoryView category={category} parent={parent} children={children} posts={posts.map((p) => toPostSummary(p))} />
      <Footer />
    </div>
  );
}
