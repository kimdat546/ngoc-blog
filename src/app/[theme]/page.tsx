import Hero from '@/components/Hero';
import { AboutScene, CategoriesScene, Footer, LatestPosts } from '@/themes/forest';
import HeroLadakh from '@/themes/ladakh/components/HeroLadakh';
import LadakhLatest from '@/themes/ladakh/components/LatestPosts';
import CategoryFlags from '@/themes/ladakh/components/CategoryFlags';
import LadakhAbout from '@/themes/ladakh/components/About';
import LadakhFooter from '@/themes/ladakh/components/Footer';
import LaplandHome from '@/themes/lapland/home/LaplandHome';
import ContactSection from '@/components/contact/ContactSection';
import { getBlogPosts, toPostSummary } from '@/lib/blogData';
import { getCategories } from '@/lib/categoryData';
import { SHOW_ABOUT_INLINE } from '@/lib/siteConfig';

// Rebuilt in the background at most every 10 minutes (and on demand via /api/revalidate).
export const revalidate = 600;

export default async function Home({ params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  const [posts, categories] = await Promise.all([getBlogPosts(), getCategories()]);

  if (theme === 'christmas') return <LaplandHome posts={posts.map((p) => toPostSummary(p))} categories={categories} />;

  if (theme === 'ladakh')
    return (
      <main>
        <HeroLadakh />
        <LadakhLatest posts={posts.slice(0, 6).map((p) => toPostSummary(p))} />
        <CategoryFlags categories={categories} />
        {SHOW_ABOUT_INLINE && <LadakhAbout />}
        <ContactSection theme="ladakh" />
        <LadakhFooter />
      </main>
    );

  const counts: Record<string, number> = {};
  for (const p of posts) if (p.categorySlug) counts[p.categorySlug] = (counts[p.categorySlug] ?? 0) + 1;
  return (
    <main>
      <Hero />
      <LatestPosts posts={posts.slice(0, 6).map((p) => toPostSummary(p))} />
      <CategoriesScene categories={categories} counts={counts} />
      {SHOW_ABOUT_INLINE && <AboutScene />}
      <ContactSection theme="forest" />
      <Footer />
    </main>
  );
}
