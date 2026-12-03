import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { PostCard, TitleCat } from "../components/ui";
import { swatchFor } from "../components/palette";

// /category/[slug]: the drawer's own title panel (its colour washed in), then its posts.
export default function CategoryView({
  category,
  parent,
  children,
  posts,
}: {
  category: Category;
  parent: Category | null;
  children: Category[];
  posts: PostSummary[];
}) {
  const sw = swatchFor(category.slug);
  return (
    <main className="container mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-6 sm:pt-32">
      <Link href={parent ? `/category/${parent.slug}` : "/posts"} className="text-page-muted inline-flex items-center gap-1 font-hand text-xl hover:opacity-80">
        ← {parent ? parent.name : "Tất cả bài viết"}
      </Link>

      <div className="relative mt-14">
      <TitleCat width={90} className="-top-[66px] right-10 z-10" />
      <header className="fr-panel overflow-hidden px-7 pb-9 pt-9 sm:px-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full opacity-45 blur-3xl" style={{ background: sw.paint }} />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/4 size-64 rounded-full opacity-25 blur-3xl" style={{ background: sw.paint }} />
        <div className="relative">
          <p className="font-hand text-xl" style={{ color: sw.ink }}>
            ngăn chuyện · {sw.note}
          </p>
          <h1 className="mt-1 text-4xl font-semibold text-ink sm:text-5xl">{category.name}</h1>
          <p className="mt-2 text-[#4a4652]">
            {posts.length} bài viết
            {children.length > 0 && <> · gồm {children.length} ngăn nhỏ</>}
          </p>
          {category.description && <p className="mt-4 max-w-2xl whitespace-pre-line text-lg leading-relaxed">{category.description}</p>}
          {children.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {children.map((c) => {
                const t = swatchFor(c.slug);
                return (
                  <li key={c.id}>
                    <Link href={`/category/${c.slug}`} className="fr-pill" style={{ ["--c" as string]: t.paint, ["--ink" as string]: t.ink }}>
                      {c.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </header>
      </div>

      {posts.length === 0 ? (
        <div className="fr-panel mx-auto mt-14 max-w-md px-8 py-10 text-center">
          <p className="font-hand text-2xl text-wisteria">Ngăn này còn trống ^^</p>
          <p className="mt-2">Ngọc chưa viết gì ở đây, bạn ghé lại sau nha.</p>
        </div>
      ) : (
        <div className="mt-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <PostCard key={post.id} post={post} priority={i < 2} headingLevel={2} />
          ))}
        </div>
      )}
    </main>
  );
}
