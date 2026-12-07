"use client";

import type { MouseEvent } from "react";

/** Page numbers to show: always first/last, current ±1, gaps as null. */
function pageList(page: number, pages: number): (number | null)[] {
  const out: (number | null)[] = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) out.push(n);
    else if (out[out.length - 1] !== null) out.push(null);
  }
  return out;
}

/**
 * Pagination for /posts. Real links (crawlable, open in new tab), but a plain click is handled client-side.
 * Theme look comes from `className` (base styles: `.pager` in globals.css).
 */
export default function Pager({ page, pages, hrefFor, onGo, className = "" }: { page: number; pages: number; hrefFor: (n: number) => string; onGo: (n: number) => void; className?: string }) {
  if (pages <= 1) return null;
  const click = (n: number) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onGo(n);
  };
  return (
    <nav className={`pager ${className}`} aria-label="Phân trang">
      {page > 1 ? (
        <a href={hrefFor(page - 1)} rel="prev" onClick={click(page - 1)} className="pager-step">← Trang trước</a>
      ) : <span className="pager-step is-off" aria-hidden="true">← Trang trước</span>}
      <ul className="pager-nums">
        {pageList(page, pages).map((n, i) =>
          n === null ? (
            <li key={`gap${i}`} className="pager-gap" aria-hidden="true">…</li>
          ) : (
            <li key={n}>
              <a href={hrefFor(n)} onClick={click(n)} aria-current={n === page ? "page" : undefined} aria-label={`Trang ${n}`} className={`pager-num ${n === page ? "is-on" : ""}`}>{n}</a>
            </li>
          )
        )}
      </ul>
      {page < pages ? (
        <a href={hrefFor(page + 1)} rel="next" onClick={click(page + 1)} className="pager-step">Trang sau →</a>
      ) : <span className="pager-step is-off" aria-hidden="true">Trang sau →</span>}
    </nav>
  );
}
