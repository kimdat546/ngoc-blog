import Link from "next/link";
import type { Category } from "@/lib/categoryData";
import type { PostSummary } from "@/lib/blogData";
import Candles from "../components/Candles";
import Footer from "../components/Footer";
import PostCard from "../components/PostCard";
import FlagString from "../components/FlagString";
import Lungta from "../components/Lungta";

export default function CategoryView({ category, parent, children, posts }: { category: Category; parent: Category | null; children: Category[]; posts: PostSummary[] }) {
  return (
    <div className="min-h-screen">
      <main className="container mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-6 sm:pt-32">
        <Link href={parent ? `/category/${parent.slug}` : "/posts"} className="text-page-muted inline-flex items-center gap-1 text-lg hover:opacity-80">
          ← {parent ? parent.name : "Tất cả bài viết"}
        </Link>

        {/* Title banner: a string of Lungta flags over the painted Pangong range */}
        <header className="lk-cat-head sheet relative mt-6 overflow-hidden">
          <div className="lk-cat-view" aria-hidden="true"><Candles scene="lake" /></div>
          <FlagString className="relative" />
          <div className="lk-cat-info relative px-7 pb-9 pt-5 sm:px-12 sm:pb-11">
            <div className="flex items-center gap-4 sm:gap-6">
              {/* the site's clover with its little flags */}
              <img src="/logo-ladakh.svg" alt="" width={72} height={72} className="size-14 shrink-0 sm:size-[4.5rem]" />
              <div className="min-w-0">
                <h1 className="text-3xl font-semibold leading-tight text-ink sm:text-5xl">{category.name}</h1>
                <p className="mt-2 text-[#4a4652]">
                  {posts.length} bài viết
                  {children.length > 0 && <> · {children.length} danh mục con</>}
                </p>
              </div>
            </div>
            {category.description && <p className="mt-6 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-ink">{category.description}</p>}
            {children.length > 0 && (
              <nav aria-label="Danh mục con" className="mt-7 w-fit max-w-full">
                <Lungta items={children.map((c) => ({ name: c.name, slug: c.slug }))} align="start" />
              </nav>
            )}
          </div>
        </header>

        {posts.length === 0 ? (
          <div className="sheet lk-round mx-auto mt-14 max-w-md px-8 py-10 text-center">
            <p className="text-xl font-semibold text-ink">Danh mục này chưa có bài viết</p>
            <p className="mt-2 text-ink">Ngọc chưa viết gì ở đây, bạn ghé lại sau nha.</p>
          </div>
        ) : (
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => (
              <PostCard key={post.id} post={post} index={i} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
