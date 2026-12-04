import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { TitleCat } from "../components/ui";
import { Dab, PlateSpread, SwatchSheet } from "../components/plates";
import { swatchFor } from "../components/palette";

// /category/[slug]: the drawer's colour washed big onto the page under its title, then its plates.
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
    <main className="container mx-auto max-w-6xl px-5 pb-20 pt-28 sm:px-6 sm:pt-32">
      <Link href={parent ? `/category/${parent.slug}` : "/posts"} className="text-page-muted inline-flex items-center gap-1 font-hand text-xl hover:opacity-80">
        ← {parent ? parent.name : "Tất cả bài viết"}
      </Link>

      <header className="relative mt-10 grid items-center gap-8 sm:grid-cols-[minmax(0,1fr)_14rem]" style={{ ["--c" as string]: sw.paint, ["--ink" as string]: sw.ink }}>
        <div className="relative">
          <p className="font-hand ink-sw text-xl">
            ngăn chuyện · màu {sw.note}
          </p>
          <h1 className="text-page mt-1 text-[2.6rem] font-medium leading-[1.05] tracking-tight sm:text-[3.6rem]">{category.name}</h1>
          <span className="vine-rule mt-2 block w-60" aria-hidden="true" />
          <p className="text-page-muted mt-3">
            {posts.length} trang tranh
            {children.length > 0 && <> · gồm {children.length} ngăn nhỏ</>}
          </p>
          {category.description && <p className="text-page mt-5 max-w-2xl whitespace-pre-line text-lg leading-relaxed">{category.description}</p>}
        </div>
        <div className="relative hidden h-44 sm:block" aria-hidden="true">
          <Dab color={sw.paint} seed={3} className="absolute inset-0 h-full w-full opacity-90" />
          <span className="cs-label absolute -bottom-7 left-4">{sw.note}, pha loãng</span>
          <TitleCat width={88} className="-top-[52px] right-6 z-10" />
        </div>
      </header>

      {children.length > 0 && (
        <SwatchSheet className="mt-12" items={children.map((c) => ({ id: c.id, slug: c.slug, name: c.name }))} />
      )}

      {posts.length === 0 ? (
        <p className="mt-20 text-center font-hand text-2xl text-page-accent">Ngăn này còn trống ^^ Ngọc chưa vẽ gì ở đây, bạn ghé lại sau nha.</p>
      ) : (
        <div className="mt-20">
          <PlateSpread posts={posts} headingLevel={2} eager={1} notes={false} />
        </div>
      )}
    </main>
  );
}
