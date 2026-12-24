'use client';

import { useEffect, useMemo, useState } from 'react';
import type { PostSummary } from '@/lib/blogData';
import type { Category } from '@/lib/categoryData';
import { FramedCard } from '../home/FramedPosts';
import XmasBand from './XmasBand';
import Pager from '@/components/Pager';
import { postsHref, usePostsPage } from '@/lib/usePostsPage';
import { foldSearch } from '@/lib/hashtags';

const TAG_COLORS = ['#b3263a', '#2f6b4a', '#c9932e', '#1f3a5a'];

/** Christmas /posts: painted band, search, categories as little gift tags, posts as framed pictures. */
export default function XmasPostsBrowser({ posts, categories }: { posts: PostSummary[]; categories: Category[] }) {
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get('category');
    const c = categories.find((x) => x.slug === slug);
    if (c) setCat(c.name);
  }, [categories]);

  const pick = (c: Category | null) => {
    setCat(c ? c.name : null);
    window.history.replaceState(null, '', postsHref(c?.slug, 1));
    pg.reset();
  };

  const shown = useMemo(() => {
    let r = posts;
    if (cat) r = r.filter((p) => p.category === cat);
    if (q) { const s = foldSearch(q); r = r.filter((p) => p.searchText?.includes(s)); }
    return r;
  }, [posts, cat, q]);
  const pg = usePostsPage(shown);
  const catSlug = categories.find((c) => c.name === cat)?.slug ?? null;
  const desc = categories.find((c) => c.name === cat)?.description;

  return (
    <div className="xp-page">
      <XmasBand kicker="Góc đọc mùa Giáng sinh" title="Tất cả câu chuyện">
        <p className="xp-sub">Mọi bài viết của Ngọc, xếp bên cây thông. Chọn một món quà mà mở nhé.</p>
        <label className="xp-search">
          <span className="sr-only">Tìm bài viết</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
          <input type="search" placeholder="Tìm bài viết…" value={q} onChange={(e) => { setQ(e.target.value); pg.reset(); }} />
        </label>
      </XmasBand>

      <div className="container mx-auto px-5 sm:px-6 pb-16">
        {categories.length > 0 && (
          <ul className="xp-tags" aria-label="Chuyên mục">
            {[null, ...categories].map((c, i) => {
              const on = c ? cat === c.name : cat === null;
              return (
                <li key={c?.id ?? 'all'}>
                  <button type="button" aria-pressed={on} onClick={() => pick(c)} className={`xp-tag ${on ? 'is-on' : ''}`} style={{ ['--tag' as string]: TAG_COLORS[i % TAG_COLORS.length], ['--rot' as string]: `${((i * 37) % 7) - 3}deg` }}>
                    <span className="xp-tag-hole" aria-hidden="true" />
                    {c ? c.name : 'Tất cả'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {desc && <p className="xp-desc">{desc}</p>}
        <div ref={pg.top} />
        <p className="xp-count lp-hand">{shown.length} bài viết{q ? ` cho “${q}”` : ''}</p>
        {shown.length === 0 ? (
          <p className="lp-hand text-xl text-center py-16 xp-muted">Chưa tìm thấy bài nào, thử từ khác nhé.</p>
        ) : (
          <>
            <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 mt-6">
              {pg.shown.map((p, i) => <FramedCard key={p.id} post={p} i={i} />)}
            </ul>
            <Pager page={pg.page} pages={pg.pages} hrefFor={(n) => postsHref(catSlug, n)} onGo={pg.go} className="xp-pager" />
          </>
        )}
      </div>
    </div>
  );
}
