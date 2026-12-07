"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Posts per page on /posts (all themes). */
export const POSTS_PER_PAGE = 9;

/** Crawlable URL for one page of /posts (keeps the category filter). */
export function postsHref(category: string | null | undefined, page: number) {
  const q = new URLSearchParams();
  if (category) q.set("category", category);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/posts?${s}` : "/posts";
}

/**
 * Client-side pagination for /posts. `?page=` is read on the client (like `?category=`) so the page stays
 * static/ISR; the pager renders real `<a href="/posts?page=N">` links for crawlers.
 */
export function usePostsPage<T>(items: T[]) {
  const [page, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("page"));
    if (Number.isInteger(n) && n > 1) setPage(n);
  }, []);

  const pages = Math.max(1, Math.ceil(items.length / POSTS_PER_PAGE));
  const current = Math.min(Math.max(1, page), pages);
  const shown = items.slice((current - 1) * POSTS_PER_PAGE, current * POSTS_PER_PAGE);

  /** Go to page n: update state + URL (keeps other params); scroll back to the top of the list. */
  const go = useCallback((n: number, scroll = true) => {
    setPage(n);
    const u = new URL(window.location.href);
    if (n > 1) u.searchParams.set("page", String(n));
    else u.searchParams.delete("page");
    window.history.replaceState(null, "", u.pathname + u.search);
    if (scroll && top.current) {
      const y = top.current.getBoundingClientRect().top + window.scrollY - 110;
      window.scrollTo({ top: y, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, []);

  /** Back to page 1 without scrolling (after the filter or search changes). */
  const reset = useCallback(() => go(1, false), [go]);

  return { page: current, pages, shown, go, reset, top };
}
