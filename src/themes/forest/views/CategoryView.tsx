import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { CategoryList, PostGrid } from "../components/plates";
import { categoryArt } from "../components/palette";

// /category/[slug]: title and description next to the category's painted detail, then its posts.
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
  return (
    <main className="container mx-auto max-w-6xl px-5 pb-20 pt-28 sm:px-6 sm:pt-32">
      <Link href={parent ? `/category/${parent.slug}` : "/posts"} className="fr-back">
        ← {parent ? parent.name : "Tất cả bài viết"}
      </Link>

      <header className="relative mt-8 grid items-center gap-8 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div>
          <h1 className="text-page text-4xl font-semibold leading-[1.1] tracking-tight sm:text-[3.2rem]">{category.name}</h1>
          <p className="text-page-muted mt-3">
            {posts.length} bài viết
            {children.length > 0 && <> · {children.length} danh mục con</>}
          </p>
          {category.description && <p className="text-page mt-5 max-w-2xl whitespace-pre-line text-lg leading-relaxed">{category.description}</p>}
        </div>
        <span className="fr-cat-pic fr-cat-pic-lg max-sm:hidden!" aria-hidden="true">
          <img src={categoryArt(category.slug)} alt="" width={360} height={360} decoding="async" />
        </span>
      </header>

      {children.length > 0 && <CategoryList className="mt-10" items={children.map((c) => ({ id: c.id, slug: c.slug, name: c.name }))} />}

      {posts.length === 0 ? (
        <p className="mt-20 text-center text-xl text-page-accent">Ngăn này còn trống ^^ Ngọc chưa viết gì ở đây, bạn ghé lại sau nha.</p>
      ) : (
        <div className="mt-12">
          <PostGrid posts={posts} headingLevel={2} eager={1} />
        </div>
      )}
    </main>
  );
}
