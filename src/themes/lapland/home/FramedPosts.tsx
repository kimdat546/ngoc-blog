import Link from 'next/link';
import type { PostSummary } from '@/lib/blogData';
import { contentfulImageUrl } from '@/lib/gallery';
import { formatDateVN } from '@/lib/format';
import Badge from './Badge';
import { Bow, Garland, Holly, SnowCap } from './xmas';

const TILT = ['-1.2deg', '0.8deg', '-0.5deg', '1.1deg', '-0.9deg', '0.6deg'];

/** One post as a photo in a thin pine frame hanging from red yarn. */
export function FramedCard({ post, i }: { post: PostSummary; i: number }) {
  return (
    <li className="lp-frame-wrap" style={{ ['--tilt' as string]: TILT[i % TILT.length] }}>
      <span className="lp-yarn" aria-hidden="true" />
      <svg viewBox="-20 -14 40 30" className="lp-frame-bow" aria-hidden="true"><Bow /></svg>
      <SnowCap className="lp-frame-snow" />
      <Holly className="lp-frame-holly" flip={i % 2 === 1} />
      <Link href={`/post/${post.slug}`} className="lp-frame group">
        <div className="lp-frame-photo">
          {post.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={contentfulImageUrl(post.image, 640)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className="h-full w-full lp-frame-empty" />
          )}
          <Badge slug={post.categorySlug || post.category} className="absolute right-2 top-2" />
        </div>
        <div className="px-4 pt-3 pb-4">
          <p className="lp-label text-spruce">{post.category}</p>
          <h3 className="lp-title text-xl text-fjord leading-snug mt-1 line-clamp-2">{post.title}</h3>
          <p className="text-sm text-ink/75 mt-2 line-clamp-3">{post.excerpt}</p>
          <p className="lp-hand text-birch mt-3">{formatDateVN(post.date)} · {/^\d+$/.test((post.readTime ?? "").trim()) ? `${(post.readTime ?? "").trim()} phút đọc` : post.readTime}</p>
        </div>
      </Link>
    </li>
  );
}

/** "Mới viết bên lò sưởi": latest posts as framed photos on the wall. */
export default function FramedPosts({ posts }: { posts: PostSummary[] }) {
  return (
    <section id="blog" className="lp-section lp-wall lp-has-garland">
      <Garland />
      <div className="container mx-auto px-5 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
          <div>
            <p className="lp-label lp-xlabel text-lingonberry">Bài mới mùa Noel</p>
            <h2 className="lp-title lp-h2 text-fjord">Mới viết bên lò sưởi Giáng sinh</h2>
          </div>
          <p className="lp-hand text-birch text-lg">pha cốc ca cao rồi mở từng món quà nhé ↘</p>
        </div>
        {posts.length === 0 ? (
          <p className="lp-hand text-xl text-birch text-center py-12">Tuyết rơi dày quá, bài viết đang tới chậm một chút…</p>
        ) : (
          <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => <FramedCard key={p.id} post={p} i={i} />)}
          </ul>
        )}
        <div className="mt-12 text-center">
          <Link href="/posts" className="lp-btn lp-btn-spruce">Xem hết các bài</Link>
        </div>
      </div>
    </section>
  );
}
