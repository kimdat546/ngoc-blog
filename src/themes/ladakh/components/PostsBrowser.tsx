"use client";

import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { useEffect, useMemo, useState } from "react";
import Pager from "@/components/Pager";
import { postsHref, usePostsPage } from "@/lib/usePostsPage";
import { foldSearch } from "@/lib/hashtags";
import PostCard from "./PostCard";
import Lungta from "./Lungta";
import Companion from "./Companion";
import FlagString from "./FlagString";

// Interactive part of /posts: title, wide search box, Lungta flag filters.
export default function PostsBrowser({ posts, categories }: { posts: PostSummary[]; categories: Category[] }) {
  const [slug, setSlug] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const selected = categories.find((c) => c.slug === slug) ?? null;

  // Preselect from ?category=<slug>. Read on the client so the page stays static.
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("category");
    if (categories.some((c) => c.slug === s)) setSlug(s);
  }, [categories]);

  const selectCategory = (next: string | null) => {
    setSlug(next);
    window.history.replaceState(null, "", postsHref(next, 1));
    pg.reset();
  };

  const filtered = useMemo(() => {
    let list = posts;
    if (selected) list = list.filter((p) => p.category === selected.name);
    if (searchTerm) {
      const q = foldSearch(searchTerm);
      list = list.filter((p) => p.searchText?.includes(q));
    }
    return list;
  }, [posts, selected, searchTerm]);
  const pg = usePostsPage(filtered);

  const flags = [{ name: "Tất cả", slug: "" }, ...categories.filter((c) => c.slug).map((c) => ({ name: c.name, slug: c.slug }))];

  return (
    <main className="overflow-x-clip">
    <div className="container mx-auto px-5 pb-12 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-page text-4xl font-semibold sm:text-5xl">Tất cả bài viết</h1>

        <div className="relative mt-16 max-w-4xl sm:mt-14">
          {/* the wooden spirit, dressed for the cold, sits on the box; a string of flags runs from its paw */}
          <div className="lk-search-flags"><FlagString count={16} width={640} sag={0} height={52} /></div>
          <Companion name="spiritWave" width={84} className="-top-[4.6rem] right-5 z-10 sm:right-8" />
          <div className="sheet lk-round px-5 pb-5 pt-4 sm:px-7 sm:pb-6 sm:pt-5">
            <label htmlFor="post-search" className="block text-lg font-semibold text-ink">
              Tìm kiếm bài viết
            </label>
            <input
              id="post-search"
              type="search"
              placeholder="Ví dụ: từ khóa, tên bài viết…"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); pg.reset(); }}
              className="mt-2 w-full rounded-xl border border-[#2b2b36]/25 bg-white/70 px-4 py-3 text-lg text-ink placeholder:text-[#6b6573] focus:border-wisteria focus:outline-none focus:ring-2 focus:ring-wisteria/25"
            />
          </div>
        </div>
      </div>

      {categories.length > 0 && (
        <div className="mx-auto mt-10 max-w-6xl" role="group" aria-labelledby="filter-label">
          <p id="filter-label" className="text-page mb-4 text-lg font-semibold">Lọc theo danh mục</p>
          <Lungta items={flags} activeSlug={slug ?? ""} onSelect={selectCategory} />
        </div>
      )}

      {selected?.description && (
        <p className="text-page-muted mx-auto mt-8 max-w-2xl whitespace-pre-line text-center text-lg leading-relaxed">{selected.description}</p>
      )}

      <div ref={pg.top} />
      <p className="text-page-muted mx-auto mt-10 max-w-6xl text-lg" aria-live="polite">
        {filtered.length > 0 ? `${filtered.length} bài viết` : ""}
      </p>

      {filtered.length > 0 ? (
        <div className="mx-auto mt-5 grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {pg.shown.map((post, i) => (
            <PostCard key={post.id} post={post} index={i} priority={i < 3} />
          ))}
        </div>
      ) : null}
      {filtered.length > 0 && <Pager page={pg.page} pages={pg.pages} hrefFor={(n) => postsHref(slug, n)} onGo={pg.go} className="pager-page mx-auto max-w-6xl" />}
      {filtered.length > 0 ? null : (
        <div className="sheet lk-round mx-auto mt-10 max-w-md px-8 py-10 text-center">
          <p className="text-xl font-semibold text-ink">Không tìm thấy bài viết nào</p>
          <p className="mt-2 text-ink">Bạn thử từ khóa khác, hoặc chọn “Tất cả” nha.</p>
        </div>
      )}
    </div>
    </main>
  );
}
