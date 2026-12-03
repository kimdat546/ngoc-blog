import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import ArtTile from "@/components/artbook/ArtTile";
import { Note } from "@/components/artbook/Pencil";
import { swatchFor } from "@/components/artbook/palette";
import { swatchBg } from "@/components/artbook/edges";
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

const SHAPES = ["wide", "tall", "square", "wide", "square", "tall"] as const;

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [children, allCategories] = await Promise.all([getChildCategories(category.id), getCategories()]);
  // Parent may be unpublished/deleted; then the back link falls back to /posts.
  const parent = allCategories.find((c) => c.id === category.parentId) ?? null;
  const posts = await getPostsByCategoryIds([category.id, ...children.map((c) => c.id)]);
  const sw = swatchFor(category.slug);

  return (
    <div className="min-h-screen">
      <main className="container mx-auto max-w-6xl px-5 pb-20 pt-28 sm:px-8 sm:pt-36">
        <Link href={parent ? `/category/${parent.slug}` : "/posts"} className="note text-lg hover:text-page-accent">
          ← {parent ? parent.name : "cả cuốn sách"}
        </Link>

        {/* Title page of the chapter: a big test swatch of its colour behind the title */}
        <header className="relative mt-10 pb-4">
          <span
            className="swatch pointer-events-none absolute -left-6 -top-8 h-44 w-[min(30rem,92vw)] opacity-60 sm:-left-10 sm:h-52"
            style={{ backgroundImage: swatchBg(sw.paint, 31) }}
            aria-hidden="true"
          />
          <div className="relative">
            <Note className="text-lg">
              chương · <span className="cat-ink" style={{ ["--ink" as string]: sw.ink }}>{sw.note}</span>
            </Note>
            <h1 className="display mt-1 text-[2.8rem] leading-[1.05] sm:text-[4rem]">{category.name}</h1>
            <Note className="mt-3 text-lg">
              {posts.length} bài
              {children.length > 0 && <> · gồm {children.length} ngăn nhỏ</>}
            </Note>
            {category.description && <p className="mt-6 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-page">{category.description}</p>}
            {children.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                {children.map((c, i) => {
                  const t = swatchFor(c.slug);
                  return (
                    <li key={c.id}>
                      <Link href={`/category/${c.slug}`} className="note inline-flex items-center gap-2 text-xl hover:underline cat-ink" style={{ ["--ink" as string]: t.ink }}>
                        <span className="swatch-dot" style={{ backgroundImage: swatchBg(t.paint, i + 7) }} aria-hidden="true" />
                        {c.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </header>

        {posts.length === 0 ? (
          <div className="mx-auto mt-14 max-w-md py-10 text-center">
            <Note className="text-2xl">Chương này còn trắng ^^</Note>
            <p className="mt-2 text-page">Ngọc chưa vẽ gì ở đây, bạn ghé lại sau nha.</p>
          </div>
        ) : (
          <div className="mt-20 grid items-start gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => (
              <ArtTile
                key={post.id}
                post={toPostSummary(post)}
                shape={SHAPES[i % SHAPES.length]}
                seed={i * 4 + 3}
                size={i === 0 ? "md" : "sm"}
                excerpt={i === 0}
                priority={i < 2}
                className={`${i % 3 === 1 ? "lg:mt-16" : ""} max-sm:w-[88%] ${i % 2 ? "max-sm:ml-auto" : ""}`}
              />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
