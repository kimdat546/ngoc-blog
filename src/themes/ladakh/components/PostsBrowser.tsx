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
import { Cup, Feather } from "./Doodles";

// Interactive part of /posts: a writing desk — sticky-note search + Lungta flag filters.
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
    <main className="container mx-auto px-5 pb-12 pt-28 sm:px-6 sm:pt-32">
      <div className="relative mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[1fr_20rem]">
        <div>
          <p className="font-hand text-xl text-page-accent">góc bàn làm việc của Ngọc</p>
          <h1 className="text-page text-4xl font-semibold sm:text-5xl">
            <span className="scribble-underline">Tất cả bài viết</span>
          </h1>
          <p className="text-page-muted mt-4 max-w-xl text-lg">
            Sổ nhật ký, ghi chép đường đi, mấy điều nhỏ xinh. Chọn một lá cờ hoặc tìm thử một chữ nha.
          </p>
        </div>

        <div className="sheet relative p-5 pt-6" style={{ ["--tilt" as string]: "1.5deg", backgroundColor: "#f6e9b4" }}>
          <span className="washi washi-top" style={{ ["--tape" as string]: "rgba(170,205,150,0.8)" }} aria-hidden="true" />
          <label htmlFor="post-search" className="flex items-center gap-2 font-hand text-xl text-ink">
            <Feather className="size-5" /> Tìm trong sổ
          </label>
          <input
            id="post-search"
            type="search"
            placeholder="ví dụ: Đà Lạt, tử đằng…"
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); pg.reset(); }}
            className="mt-2 w-full border-0 border-b-2 border-dashed border-[#2b2b36]/40 bg-transparent px-1 py-2 text-lg text-ink placeholder:text-[#6b6573] focus:border-wisteria focus:outline-none"
          />
          <Cup className="absolute -bottom-3 -right-3 size-10 rotate-6 text-grass" />
        </div>
        <Companion name="spirit" width={46} motion="drift" className="-top-6 right-[22rem] hidden lg:block" />
      </div>

      {categories.length > 0 && (
        <div className="mx-auto mt-12 max-w-6xl" role="group" aria-label="Lọc theo danh mục">
          <Lungta items={flags} activeSlug={slug ?? ""} onSelect={selectCategory} />
        </div>
      )}

      {selected?.description && (
        <p className="text-page-muted mx-auto mt-8 max-w-2xl whitespace-pre-line text-center text-lg leading-relaxed">{selected.description}</p>
      )}

      <div ref={pg.top} />
      <p className="text-page-muted mx-auto mt-8 max-w-6xl font-hand text-lg" aria-live="polite">
        {filtered.length > 0 ? `${filtered.length} trang trong sổ` : ""}
      </p>

      {filtered.length > 0 ? (
        <div className="mx-auto mt-6 grid max-w-6xl gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {pg.shown.map((post, i) => (
            <PostCard key={post.id} post={post} index={i} attach={i % 4 === 2 ? "pin" : "tape"} priority={i < 3} />
          ))}
        </div>
      ) : null}
      {filtered.length > 0 && <Pager page={pg.page} pages={pg.pages} hrefFor={(n) => postsHref(slug, n)} onGo={pg.go} className="pager-page mx-auto max-w-6xl" />}
      {filtered.length > 0 ? null : (
        <div className="sheet relative mx-auto mt-10 max-w-md px-8 py-10 text-center" style={{ ["--tilt" as string]: "-1deg" }}>
          <span className="washi washi-top" aria-hidden="true" />
          <p className="font-hand text-2xl text-wisteria">Hông tìm thấy trang nào hết :(</p>
          <p className="mt-2 text-ink">Bạn thử chữ khác, hoặc chọn lá cờ “Tất cả” nha.</p>
          <Companion name="cat" width={80} className="-bottom-4 -right-6" />
        </div>
      )}
    </main>
  );
}
