"use client";

import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { useEffect, useMemo, useState } from "react";
import { Char, PostCard, SectionTitle } from "../components/ui";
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
    window.history.replaceState(null, "", next ? `/posts?category=${next}` : "/posts");
  };

  const filtered = useMemo(() => {
    let list = posts;
    if (selected) list = list.filter((p) => p.category === selected.name);
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter((p) => p.searchText?.includes(q));
    }
    return list;
  }, [posts, selected, searchTerm]);

  const chips = [{ id: "all", name: "Tất cả", slug: "" }, ...categories.filter((c) => c.slug)];

  return (
    <main className="container mx-auto px-5 pb-16 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto grid max-w-6xl items-end gap-8 lg:grid-cols-[1fr_22rem]">
        <div>
          <SectionTitle as="h1" kicker="mọi lối mòn trong rừng">
            Tất cả bài viết
          </SectionTitle>
          <p className="text-page-muted mt-4 max-w-xl text-lg">Nhật ký, ghi chép đường đi, mấy điều nhỏ xinh. Chọn một ngăn chuyện, hoặc tìm thử một chữ nha.</p>
        </div>
        <div className="fr-panel relative px-5 pb-4 pt-4">
          <label htmlFor="post-search" className="font-hand text-xl text-wisteria">
            Tìm trong rừng
          </label>
          <input id="post-search" type="search" placeholder="ví dụ: Đà Lạt, tử đằng…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="fr-field mt-1 text-lg" />
          <Char name="spirit" width={30} className="fr-extra -right-3 -top-12" />
        </div>
      </div>

      {chips.length > 1 && (
        <div role="group" aria-label="Lọc theo danh mục" className="mx-auto mt-10 max-w-6xl">
        <ul className="flex flex-wrap gap-x-2 gap-y-2.5">
          {chips.map((c) => {
            const sw = c.slug ? swatchFor(c.slug) : { paint: "#b8b0a0", ink: "#2b2b36" };
            return (
              <li key={c.id}>
                <button type="button" onClick={() => selectCategory(c.slug || null)} aria-pressed={(slug ?? "") === c.slug} className="fr-pill" style={{ ["--c" as string]: sw.paint, ["--ink" as string]: sw.ink }}>
                  {c.name}
                </button>
              </li>
            );
          })}
        </ul>
        </div>
      )}

      {selected?.description && <p className="text-page-muted mx-auto mt-8 max-w-2xl whitespace-pre-line text-center text-lg leading-relaxed">{selected.description}</p>}

      <p className="text-page-muted mx-auto mt-8 max-w-6xl font-hand text-lg" aria-live="polite">
        {filtered.length > 0 ? `${filtered.length} bài viết` : ""}
      </p>

      {filtered.length > 0 ? (
        <div className="mx-auto mt-5 grid max-w-6xl gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post, i) => (
            <PostCard key={post.id} post={post} priority={i < 2} headingLevel={2} />
          ))}
        </div>
      ) : (
        <div className="fr-panel relative mx-auto mt-10 max-w-md px-8 py-10 text-center">
          <p className="font-hand text-2xl text-wisteria">Hông tìm thấy bài nào hết :(</p>
          <p className="mt-2">Bạn thử chữ khác, hoặc chọn “Tất cả” nha.</p>
          <Char name="cat" width={80} className="fr-extra -bottom-3 -right-6" />
        </div>
      )}
    </main>
  );
}
