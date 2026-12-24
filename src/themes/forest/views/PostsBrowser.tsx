"use client";

import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { useEffect, useMemo, useState } from "react";
import { FiSearch } from "react-icons/fi";
import Pager from "@/components/Pager";
import { postsHref, usePostsPage } from "@/lib/usePostsPage";
import { foldSearch } from "@/lib/hashtags";
import { Char } from "../components/ui";
import { PostGrid, SpreadHead } from "../components/plates";

// /posts: title, search, category pills, then an even grid of cards.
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

  const chips = [{ id: "all", name: "Tất cả", slug: "" }, ...categories.filter((c) => c.slug)];

  return (
    <main className="container mx-auto max-w-6xl px-5 pb-20 pt-28 sm:px-6 sm:pt-32">
      <SpreadHead as="h1" title="Tất cả bài viết" vine={false} />

      <div className="relative mt-7 max-w-2xl">
        <label htmlFor="post-search" className="text-page font-semibold">
          Tìm kiếm bài viết
        </label>
        <div className="fr-search mt-2">
          <FiSearch aria-hidden="true" />
          <input
            id="post-search"
            type="search"
            placeholder="Ví dụ: từ khóa, tên bài viết…"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              pg.reset();
            }}
          />
        </div>
        <Char name="spirit" width={30} className="bottom-[calc(100%-2.05rem)] right-6" />
      </div>

      {chips.length > 1 && (
        <div role="group" aria-labelledby="filter-label" className="mt-8">
          <p id="filter-label" className="text-page font-semibold">Lọc theo danh mục</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => selectCategory(c.slug || null)} aria-pressed={(slug ?? "") === c.slug} className="fr-pill">
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {selected?.description && <p className="text-page-muted mt-8 max-w-2xl whitespace-pre-line text-lg leading-relaxed">{selected.description}</p>}

      <div ref={pg.top} />
      <p className="text-page-muted mt-8" aria-live="polite">
        {filtered.length > 0 ? `${filtered.length} bài viết` : ""}
      </p>

      {filtered.length > 0 ? (
        <div className="mt-4">
          <PostGrid posts={pg.shown} headingLevel={2} eager={3} />
          <Pager page={pg.page} pages={pg.pages} hrefFor={(n) => postsHref(slug, n)} onGo={pg.go} className="pager-page" />
        </div>
      ) : (
        <div className="relative mx-auto mt-12 max-w-md text-center">
          <p className="text-2xl text-page-accent">Hông tìm thấy trang nào hết :(</p>
          <p className="text-page mt-2">Bạn thử chữ khác, hoặc chọn “Tất cả” nha.</p>
          <Char name="pup" width={90} className="relative! mx-auto mt-6" />
        </div>
      )}
    </main>
  );
}
