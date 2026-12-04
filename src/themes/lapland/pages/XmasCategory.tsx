import Link from 'next/link';
import type { PostSummary } from '@/lib/blogData';
import type { Category } from '@/lib/categoryData';
import { FramedCard } from '../home/FramedPosts';
import XmasBand from './XmasBand';

/** Christmas /category/[slug]: painted band, child categories as gift tags, posts as framed pictures. */
export default function XmasCategory({ category, parent, children, posts }: { category: Category; parent: Category | null; children: Category[]; posts: PostSummary[] }) {
  return (
    <div className="xp-page">
      <XmasBand kicker="Chuyên mục" title={category.name}>
        <p className="xp-sub">
          <Link href={parent ? `/category/${parent.slug}` : '/posts'} className="xp-back">← {parent ? parent.name : 'Tất cả câu chuyện'}</Link>
          <span className="xp-dot">·</span>{posts.length} bài viết{children.length > 0 ? ` · ${children.length} chuyên mục con` : ''}
        </p>
      </XmasBand>
      <div className="container mx-auto px-5 sm:px-6 pb-16">
        {category.description && <p className="xp-desc">{category.description}</p>}
        {children.length > 0 && (
          <ul className="xp-tags" aria-label="Chuyên mục con">
            {children.map((c, i) => (
              <li key={c.id}>
                <Link href={`/category/${c.slug}`} className="xp-tag" style={{ ['--tag' as string]: ['#2f6b4a', '#b3263a', '#c9932e'][i % 3], ['--rot' as string]: `${((i * 37) % 7) - 3}deg` }}>
                  <span className="xp-tag-hole" aria-hidden="true" />{c.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {posts.length === 0 ? (
          <p className="lp-hand text-xl text-center py-16 xp-muted">Chưa có bài viết nào trong chuyên mục này.</p>
        ) : (
          <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 mt-8">
            {posts.map((p, i) => <FramedCard key={p.id} post={p} i={i} />)}
          </ul>
        )}
      </div>
    </div>
  );
}
