import Link from 'next/link';
import type { PostSummary } from '@/lib/blogData';
import { contentfulImageUrl } from '@/lib/gallery';
import SledRunner from './SledRunner';
import { Garland, Holly } from './xmas';

/** "Đêm cực quang": night section with a cheap CSS aurora, 3 glowing cards and light snow. */
export default function AuroraNight({ posts }: { posts: PostSummary[] }) {
  if (!posts.length) return null;
  return (
    <section className="lp-section lp-night lp-has-garland" aria-labelledby="lp-night-h">
      <Garland dark />
      <div className="lp-night-aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="lp-night-snow" aria-hidden="true">
        {Array.from({ length: 15 }, (_, i) => <i key={i} style={{ left: `${(i * 41 + 7) % 100}%`, animationDelay: `${-((i * 2.3) % 13)}s`, animationDuration: `${9 + (i % 6)}s` }} />)}
      </div>
      <div className="container mx-auto px-5 sm:px-6 relative">
        <p className="lp-label lp-xlabel text-aurora">Ngắm từ lều kính sau nhà</p>
        <h2 id="lp-night-h" className="lp-title lp-h2 text-white">Đêm Thánh dưới cực quang</h2>
        <p className="lp-hand text-glacier text-lg mt-1">Mấy bài mình thích đọc lại mỗi mùa Noel</p>
        <ul className="mt-10 grid gap-8 md:grid-cols-3">
          {posts.map((p) => (
            <li key={p.id}>
              <Link href={`/post/${p.slug}`} className="lp-glow-card group">
                <Holly className="lp-card-holly" />
                <div className="aspect-[4/3] overflow-hidden rounded-xl">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={contentfulImageUrl(p.image, 560)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:opacity-100 group-hover:scale-105" />
                  ) : <div className="h-full w-full bg-fjord" />}
                </div>
                <p className="lp-label text-aurora mt-4">{p.category}</p>
                <h3 className="lp-title text-xl text-white mt-1 leading-snug line-clamp-2">{p.title}</h3>
                <p className="text-sm text-glacier/90 mt-2 line-clamp-2">{p.excerpt}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <SledRunner />
    </section>
  );
}
