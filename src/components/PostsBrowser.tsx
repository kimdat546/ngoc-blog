"use client";

import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { useEffect, useMemo, useState } from "react";
import ArtTile from "./artbook/ArtTile";
import { Note, PageTitle } from "./artbook/Pencil";
import { swatchFor } from "./artbook/palette";
import { swatchBg } from "./artbook/edges";

// Rhythm of plate shapes down the page (repeats); the middle column sits lower.
const SHAPES = ["wide", "tall", "square", "tall", "wide", "square"] as const;

// Interactive part of /posts: the whole artbook — pencil search + colour swatch filters.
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

  const chips = categories.filter((c) => c.slug);

  return (
    <main className="container mx-auto px-5 pb-20 pt-28 sm:px-8 sm:pt-36">
      <div className="mx-auto grid max-w-6xl items-end gap-10 lg:grid-cols-[1fr_22rem]">
        <div>
          <PageTitle as="h1" kicker="cả cuốn sách tranh">Tất cả bài viết</PageTitle>
          <p className="mt-4 max-w-xl text-lg text-page-muted">
            Những trang nhật ký, ghi chép đường đi, mấy điều nhỏ xinh. Chọn một vệt màu, hoặc tìm thử một chữ nha.
          </p>
        </div>
        <div>
          <label htmlFor="post-search" className="note text-xl">
            tìm trong sách
          </label>
          <input
            id="post-search"
            type="search"
            placeholder="ví dụ: Đà Lạt, tử đằng…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pencil-field mt-1 text-lg"
          />
        </div>
      </div>

      {chips.length > 0 && (
        <ul className="mx-auto mt-12 flex max-w-6xl flex-wrap gap-x-2 gap-y-2" role="group" aria-label="Lọc theo danh mục">
          {[{ id: "all", name: "Tất cả", slug: "" }, ...chips].map((c, i) => {
            const sw = c.slug ? swatchFor(c.slug) : { paint: "#c9bfa9", ink: "var(--page-ink)" };
            const active = (slug ?? "") === c.slug;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => selectCategory(c.slug || null)}
                  aria-pressed={active}
                  className={`note cat-ink inline-flex items-center gap-2 rounded-full px-3 py-1 text-[1.05rem] transition-colors duration-500 ${active ? "bg-[#fffaf0]/70 shadow-[inset_0_0_0_1.5px_currentColor]" : "hover:bg-[#fffaf0]/40"}`}
                  style={{ ["--ink" as string]: sw.ink }}
                >
                  <span className="swatch-dot" style={{ backgroundImage: swatchBg(sw.paint, i + 3) }} aria-hidden="true" />
                  {c.name}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected?.description && (
        <p className="mx-auto mt-8 max-w-2xl whitespace-pre-line text-center text-lg leading-relaxed text-page-muted">{selected.description}</p>
      )}

      <Note className="mx-auto mt-10 max-w-6xl text-lg" aria-live="polite">
        {filtered.length > 0 ? `${filtered.length} trang tranh` : ""}
      </Note>

      {filtered.length > 0 ? (
        <div className="mx-auto mt-8 grid max-w-6xl items-start gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post, i) => (
            <ArtTile
              key={post.id}
              post={post}
              shape={SHAPES[i % SHAPES.length]}
              seed={i * 3 + 1}
              size="sm"
              priority={i < 2}
              className={`${i % 3 === 1 ? "lg:mt-16" : ""} max-sm:w-[88%] ${i % 2 ? "max-sm:ml-auto" : ""}`}
            />
          ))}
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-md py-10 text-center">
          <Note className="text-2xl">Hông tìm thấy trang nào hết :(</Note>
          <p className="mt-2 text-page">Bạn thử chữ khác, hoặc chọn “Tất cả” nha.</p>
        </div>
      )}
    </main>
  );
}
