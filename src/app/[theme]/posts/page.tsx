import type { Metadata } from "next";
import { Footer, PostsBrowser } from "@/themes/forest";
import LadakhPosts from "@/themes/ladakh/components/PostsBrowser";
import LadakhFooter from "@/themes/ladakh/components/Footer";
import XmasPostsBrowser from "@/themes/lapland/pages/XmasPostsBrowser";
import LaplandFooter from "@/themes/lapland/layout/LaplandFooter";
import { getBlogPosts, toPostSummary } from "@/lib/blogData";
import { getCategories } from "@/lib/categoryData";

export const metadata: Metadata = {
  title: "Tất cả bài viết",
  description: "Tất cả câu chuyện, ghi chép và trải nghiệm trong cuốn sổ tay của Ngọc trên My Forest Blog.",
  alternates: { canonical: "/posts" },
};

// Rebuilt in the background at most every 10 minutes (and on demand via /api/revalidate).
export const revalidate = 600;

export default async function PostsPage({ params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  const [all, categories] = await Promise.all([getBlogPosts(), getCategories()]);
  const posts = all.map((p) => toPostSummary(p, { withSearchText: true }));

  if (theme === "christmas")
    return (
      <>
        <XmasPostsBrowser posts={posts} categories={categories} />
        <LaplandFooter />
      </>
    );
  return (
    <div className="min-h-screen">
      {theme === "ladakh" ? <LadakhPosts posts={posts} categories={categories} /> : <PostsBrowser posts={posts} categories={categories} />}
      {theme === "ladakh" ? <LadakhFooter /> : <Footer />}
    </div>
  );
}
