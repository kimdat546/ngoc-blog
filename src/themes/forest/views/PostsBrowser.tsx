"use client";

import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { useEffect, useMemo, useState } from "react";
import Pager from "@/components/Pager";
import { postsHref, usePostsPage } from "@/lib/usePostsPage";
import { foldSearch } from "@/lib/hashtags";
import { Char } from "../components/ui";
import { Dab, PlateSpread, SpreadHead } from "../components/plates";
import { swatchFor } from "../components/palette";

// /posts: every path in the forest — search + category pills + cards.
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
      <div className="grid items-end gap-10 lg:grid-cols-[1fr_22rem]">
        <div>
          <SpreadHead as="h1" kicker="cả cuốn sổ tranh" title="Tất cả bài viết" />
          <p className="text-page-muted mt-5 max-w-xl text-lg leading-relaxed">Nhật ký, ghi chép đường đi, mấy điều nhỏ xinh. Chọn một màu, hoặc tìm thử một chữ nha.</p>
        </div>
        <div className="relative">
          <label htmlFor="post-search" className="font-hand text-xl text-page-accent">
            Tìm trong rừng
          </label>
          <input id="post-search" type="search" placeholder="ví dụ: Đà Lạt, tử đằng…" value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); pg.reset(); }} className="fr-field fr-field-page mt-1 text-lg" />
          <Char name="spirit" width={30} className="fr-extra -top-10 right-2" />
        </div>
      </div>

      {chips.length > 1 && (
        <div role="group" aria-label="Lọc theo danh mục" className="mt-12">
          <p className="font-hand text-lg text-page-muted" aria-hidden="true">lọc theo màu:</p>
          <ul className="mt-2 flex flex-wrap gap-x-1.5 gap-y-2">
            {chips.map((c, i) => {
              const sw = c.slug ? swatchFor(c.slug) : { paint: "#b8b0a0", ink: "#2b2b36" };
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => selectCategory(c.slug || null)} aria-pressed={(slug ?? "") === c.slug} className="sw-btn" style={{ ["--c" as string]: sw.paint, ["--ink" as string]: sw.ink }}>
                    <Dab color={sw.paint} seed={i} />
                    {c.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {selected?.description && <p className="text-page-muted mx-auto mt-10 max-w-2xl whitespace-pre-line text-center text-lg leading-relaxed">{selected.description}</p>}

      <div ref={pg.top} />
      <p className="text-page-muted mt-10 font-hand text-lg" aria-live="polite">
        {filtered.length > 0 ? `${filtered.length} trang tranh` : ""}
      </p>

      {filtered.length > 0 ? (
        <div className="mt-14">
          <PlateSpread posts={pg.shown} headingLevel={2} eager={1} notes={false} />
          <Pager page={pg.page} pages={pg.pages} hrefFor={(n) => postsHref(slug, n)} onGo={pg.go} className="pager-page" />
        </div>
      ) : (
        <div className="relative mx-auto mt-12 max-w-md text-center">
          <p className="font-hand text-2xl text-page-accent">Hông tìm thấy trang nào hết :(</p>
          <p className="text-page mt-2">Bạn thử chữ khác, hoặc chọn “Tất cả” nha.</p>
          <Char name="cat" width={80} className="fr-extra relative! mx-auto mt-6" />
        </div>
      )}
    </main>
  );
}
