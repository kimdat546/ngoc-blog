import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import ArtTile from "./artbook/ArtTile";
import { Note, PageTitle } from "./artbook/Pencil";
import { swatchFor } from "./artbook/palette";
import { swatchBg } from "./artbook/edges";

// Irregular picture-book spread: big and small plates alternating, like the
// pages of an artbook. Single column on phones, two staggered columns on tablets.
const SLOTS = [
  { cls: "lg:col-span-7", shape: "wide", size: "lg", ex: true },
  { cls: "md:mt-24 lg:col-start-9 lg:col-span-4 lg:mt-32", shape: "tall", size: "md", ex: false },
  { cls: "lg:col-start-2 lg:col-span-4 lg:-mt-4", shape: "square", size: "sm", ex: false },
  { cls: "md:mt-24 lg:col-start-7 lg:col-span-6 lg:mt-20", shape: "wide", size: "md", ex: true },
  { cls: "lg:col-start-1 lg:col-span-5 lg:mt-2", shape: "wide", size: "md", ex: false },
  { cls: "md:mt-24 lg:col-start-8 lg:col-span-4 lg:mt-24", shape: "tall", size: "sm", ex: false },
] as const;

export default function LatestPosts({ posts, categories }: { posts: PostSummary[]; categories: Category[] }) {
  const latest = posts.slice(0, SLOTS.length);
  const used = new Set(latest.map((p) => p.categorySlug));
  const margin = categories.filter((c) => c.slug && used.has(c.slug));

  return (
    <section id="blog" className="relative scroll-mt-20 pb-24 pt-14 sm:pt-20">
      <div className="container mx-auto px-5 sm:px-8">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-4 sm:mb-20">
          <PageTitle kicker="những trang vẽ gần đây">Bài mới</PageTitle>
          <Link href="/posts" className="note group text-xl text-page-accent">
            Lật xem cả cuốn <span className="inline-block transition-transform duration-700 group-hover:translate-x-1">→</span>
          </Link>
        </div>

        <div className="xl:grid xl:grid-cols-[8.5rem_1fr] xl:gap-12">
          {/* Margin: colour test swatches of the categories on this spread */}
          <aside className="hidden xl:block" aria-label="Màu của các ngăn chuyện">
            <ul className="sticky top-28 space-y-7 border-r gutter-rule pr-6">
              {margin.map((c, i) => {
                const sw = swatchFor(c.slug);
                return (
                  <li key={c.id}>
                    <Link href={`/category/${c.slug}`} className="group block">
                      <span className="swatch block h-10 w-20 transition-transform duration-700 group-hover:-rotate-3" style={{ backgroundImage: swatchBg(sw.paint, i + 2) }} aria-hidden="true" />
                      <span className="note mt-1 block text-[1.02rem] cat-ink" style={{ ["--ink" as string]: sw.ink }}>{c.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </aside>

          {latest.length === 0 ? (
            <div className="mx-auto max-w-md py-16 text-center">
              <Note className="text-2xl">Trang này còn trắng ^^</Note>
              <p className="mt-2 text-page">Ngọc đang vẽ dở, bạn ghé lại sau chút nha.</p>
            </div>
          ) : (
            <div className="grid items-start gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-12">
              {latest.map((post, i) => {
                const s = SLOTS[i];
                return (
                  <ArtTile
                    key={post.id}
                    post={post}
                    shape={s.shape}
                    size={s.size}
                    excerpt={s.ex}
                    seed={i * 3 + 1}
                    priority={i === 0}
                    className={`${s.cls} max-md:w-[88%] ${i % 2 ? "max-md:ml-auto" : ""}`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
