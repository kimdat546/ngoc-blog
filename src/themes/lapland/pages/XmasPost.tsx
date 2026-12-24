import Link from 'next/link';
import type { ReactNode } from 'react';
import type { PostSummary } from '@/lib/blogData';
import { contentfulImageUrl } from '@/lib/gallery';
import { formatDateVN } from '@/lib/format';
import { Bow, Garland, Holly } from '../home/xmas';
import { Prop } from '../home/props';
import SnowflakeDivider from '../blocks/SnowflakeDivider';
import Snowfall from '../home/Snowfall';
import SkyPhase from '../home/SkyPhase';
import './pages.css';

type Head = { title: string; category: string; categorySlug?: string; date: string; readTime: string; image?: string };

/** Christmas /post/[slug] frame: Christmas-card title area, body on paper, cosy comments, related posts as ornaments. */
export default function XmasPost({ post, excerpt, body, comments, related }: { post: Head; excerpt: ReactNode; body: ReactNode; comments: ReactNode; related: PostSummary[] }) {
  const rt = /^\d+$/.test((post.readTime ?? "").trim()) ? `${(post.readTime ?? "").trim()} phút đọc` : post.readTime;
  return (
    <div className="xp-page">
      <SkyPhase />
      <header className="xp-cardhead">
        <div className="xp-band-sky" aria-hidden="true"><i className="xp-stars" /></div>
        <Snowfall n={18} className="xp-band-snow" />
        <Garland className="xp-band-garland" />
        <div className="container mx-auto px-5 sm:px-6 max-w-4xl relative">
          <div className="xp-card">
            <Holly className="xp-card-holly" />
            <Holly className="xp-card-holly is-r" flip />
            <Link href="/posts" className="xp-back">← Tất cả câu chuyện</Link>
            <p className="lp-label xp-kicker">
              ✦ {post.categorySlug ? <Link href={`/category/${post.categorySlug}`}>{post.category}</Link> : post.category}
            </p>
            <h1 className="xp-title xp-title-post">{post.title}</h1>
            <p className="xp-meta lp-hand">{formatDateVN(post.date)} · {rt}</p>
            {post.image && (
              <div className="xp-hero-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={contentfulImageUrl(post.image, 1600)} alt={post.title} />
              </div>
            )}
          </div>
        </div>
        <svg className="xp-band-edge" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 30C120 14 220 40 360 28S600 6 740 26 1000 48 1140 26 1360 10 1440 22V60H0z" fill="var(--xp-paper)" />
        </svg>
      </header>

      <article className="container mx-auto px-5 sm:px-6 max-w-3xl xp-article">
        <div className="xp-excerpt">{excerpt}</div>
        <SnowflakeDivider />
        <div className="prose prose-lg max-w-none">{body}</div>
      </article>

      <section className="xp-comments" aria-label="Bình luận">
        <Prop name="mittens-red" className="xp-comments-mittens" />
        <div className="container mx-auto px-5 sm:px-6 max-w-3xl">{comments}</div>
      </section>

      {related.length > 0 && (
        <section className="xp-related" aria-labelledby="xp-related-h">
          <h2 id="xp-related-h" className="xp-h2">Có thể bạn cũng thích</h2>
          {/* the posts hang from the garland: one bow or swag every 220 px, same pitch as the ornaments */}
          <div className="xp-hang">
            <Garland hanger />
            <ul className={`xp-ornaments is-n${related.length}`}>
              {related.map((r, i) => (
                <li key={r.id} style={{ ['--d' as string]: `${-i * 1.3}s` }}>
                  <Link href={`/post/${r.slug}`} className="xp-orn group">
                    <svg viewBox="-20 -14 40 40" className="xp-orn-bow" aria-hidden="true"><Bow /></svg>
                    <span className="xp-orn-cap" aria-hidden="true" />
                    <span className="xp-orn-ball">
                      {r.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={contentfulImageUrl(r.image, 320)} alt="" loading="lazy" decoding="async" />
                      ) : null}
                    </span>
                    <span className="xp-orn-title">{r.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
