import HeroLadakh from '@/components/HeroLadakh';
import About from '@/components/About';
import LatestPosts from '@/components/LatestPosts';
import CategoryFlags from '@/components/CategoryFlags';
import Footer from '@/components/Footer';
import { getBlogPosts, toPostSummary } from '@/lib/blogData';
import { getCategories } from '@/lib/categoryData';
import { SHOW_ABOUT_INLINE } from '@/lib/siteConfig';

// Rebuilt in the background at most every 10 minutes (and on demand via /api/revalidate).
export const revalidate = 600;

export default async function Home() {
  const [posts, categories] = await Promise.all([getBlogPosts(), getCategories()]);

  return (
    <main>
      <HeroLadakh />
      <LatestPosts posts={posts.slice(0, 6).map((p) => toPostSummary(p))} />
      <CategoryFlags categories={categories} />
      {SHOW_ABOUT_INLINE && <About />}
      <Footer />
    </main>
  );
}
