import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/themes/ladakh/components/Footer";
import PostCard from "@/themes/ladakh/components/PostCard";
import Companion, { type CompanionName } from "@/themes/ladakh/components/Companion";
import { DOODLES } from "@/themes/ladakh/components/Doodles";
import { categoryTheme } from "@/themes/ladakh/components/categoryTheme";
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

const COMPANIONS: CompanionName[] = ["cat", "pup", "spirit", "dragon"];

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [children, allCategories] = await Promise.all([getChildCategories(category.id), getCategories()]);
  // Parent may be unpublished/deleted; then the back link falls back to /posts.
  const parent = allCategories.find((c) => c.id === category.parentId) ?? null;
  const posts = await getPostsByCategoryIds([category.id, ...children.map((c) => c.id)]);

  const theme = categoryTheme(category.slug);
  const Icon = DOODLES[theme.doodle];
  const companion = COMPANIONS[category.slug.length % COMPANIONS.length];

  return (
    <div className="min-h-screen">
      <main className="container mx-auto max-w-6xl px-5 pb-12 pt-28 sm:px-6 sm:pt-32">
        <Link href={parent ? `/category/${parent.slug}` : "/posts"} className="text-page-muted inline-flex items-center gap-1 font-hand text-xl hover:opacity-80">
          ← {parent ? parent.name : "Tất cả bài viết"}
        </Link>

        {/* Category title page: its own wash colour, tape and doodle */}
        <header className="sheet relative mt-6 overflow-hidden px-7 pb-9 pt-10 sm:px-12" style={{ ["--tilt" as string]: "-0.5deg" }}>
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full opacity-70 blur-2xl" style={{ background: theme.wash }} />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-10 size-56 rounded-full opacity-50 blur-2xl" style={{ background: theme.wash }} />
          <span className="washi washi-corner" style={{ ["--tape" as string]: theme.tape }} aria-hidden="true" />
          <div className="relative flex flex-wrap items-start gap-6">
            <span className="grid size-20 shrink-0 place-items-center rounded-full border-2 border-dashed" style={{ borderColor: theme.ink, color: theme.ink }}>
              <Icon className="breathe size-11" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-hand text-xl" style={{ color: theme.ink }}>ngăn sổ</p>
              <h1 className="text-4xl font-semibold text-ink sm:text-5xl">{category.name}</h1>
              <p className="mt-2 text-[#4a4652]">
                {posts.length} bài viết
                {children.length > 0 && <> · gồm {children.length} ngăn nhỏ</>}
              </p>
              {category.description && <p className="mt-4 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-ink">{category.description}</p>}
              {children.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2">
                  {children.map((c) => {
                    const t = categoryTheme(c.slug);
                    return (
                      <li key={c.id}>
                        <Link href={`/category/${c.slug}`} className="inline-block rounded-sm px-3 py-1 font-hand text-lg shadow-[1px_2px_0_rgba(0,0,0,0.12)] transition-transform duration-500 hover:-rotate-2" style={{ background: t.flag.bg, color: t.flag.fg }}>
                          {c.name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
          <Companion name={companion} width={companion === "dragon" ? 150 : companion === "spirit" ? 44 : 84} className="bottom-2 right-4 hidden sm:block" motion={companion === "dragon" ? "drift" : "breathe"} />
        </header>

        {posts.length === 0 ? (
          <div className="sheet mx-auto mt-14 max-w-md px-8 py-10 text-center">
            <p className="font-hand text-2xl text-wisteria">Ngăn này còn trống ^^</p>
            <p className="mt-2 text-ink">Ngọc chưa viết gì ở đây, bạn ghé lại sau nha.</p>
          </div>
        ) : (
          <div className="mt-16 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => (
              <PostCard key={post.id} post={toPostSummary(post)} index={i} attach={i % 3 === 2 ? "pin" : "tape"} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
