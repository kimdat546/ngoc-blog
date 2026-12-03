import Hero from '@/components/Hero';
import About from '@/components/About';
import LatestPosts from '@/components/LatestPosts';
import CategoryFlags from '@/components/CategoryFlags';
import Footer from '@/components/Footer';
import { SkyStrip, WindyHillStrip } from '@/components/artbook/Strips';
import { getBlogPosts, toPostSummary } from '@/lib/blogData';
import { getCategories } from '@/lib/categoryData';
import { SHOW_ABOUT_INLINE } from '@/lib/siteConfig';

// Rebuilt in the background at most every 10 minutes (and on demand via /api/revalidate).
export const revalidate = 600;

export default async function Home() {
  const [posts, categories] = await Promise.all([getBlogPosts(), getCategories()]);
  const counts: Record<string, number> = {};
  for (const p of posts) if (p.categorySlug) counts[p.categorySlug] = (counts[p.categorySlug] ?? 0) + 1;

  return (
    <main>
      <Hero />
      <LatestPosts posts={posts.slice(0, 6).map((p) => toPostSummary(p))} categories={categories} />
      <WindyHillStrip />
      <CategoryFlags categories={categories} counts={counts} />
      {SHOW_ABOUT_INLINE && (
        <>
          <SkyStrip />
          <About />
        </>
      )}
      <Footer />
    </main>
  );
}
