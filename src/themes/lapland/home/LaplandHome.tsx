import type { PostSummary } from '@/lib/blogData';
import type { Category } from '@/lib/categoryData';
import LaplandHero from '../hero/LaplandHero';
import WindowSill from './WindowSill';
import AdventStrip from './AdventStrip';
import FramedPosts from './FramedPosts';
import Signpost from './Signpost';
import AuroraNight from './AuroraNight';
import AboutWreath from './AboutWreath';
import WishesWall from './WishesWall';
import SkyPhase from './SkyPhase';
import KnitBand from './KnitBand';
import ContactSection from '@/components/contact/ContactSection';
import LaplandFooter from '../layout/LaplandFooter';

export default function LaplandHome({ posts, categories }: { posts: PostSummary[]; categories: Category[] }) {
  const latest = posts.slice(0, 6);
  // "favourites": a few older posts so the night section doesn't repeat the wall
  const older = posts.length > 6 ? posts.slice(6) : posts;
  const favs = older.filter((_, i) => i % Math.max(1, Math.floor(older.length / 3)) === 0).slice(0, 3);
  const counts: Record<string, number> = {};
  const byName = new Map(categories.map((c) => [c.name, c]));
  for (const p of posts) {
    const c = categories.find((x) => x.slug === p.categorySlug) ?? byName.get(p.category);
    if (!c) continue;
    const top = c.parentId ? categories.find((x) => x.id === c.parentId) ?? c : c;
    counts[top.id] = (counts[top.id] ?? 0) + 1;
  }
  return (
    <main className="lp-home">
      <SkyPhase />
      <LaplandHero />
      <WindowSill />
      <AdventStrip />
      <KnitBand className="text-glacier" />
      <FramedPosts posts={latest} />
      <Signpost categories={categories} counts={counts} />
      <AuroraNight posts={favs} />
      <AboutWreath />
      <WishesWall />
      <ContactSection theme="christmas" />
      <LaplandFooter />
    </main>
  );
}
