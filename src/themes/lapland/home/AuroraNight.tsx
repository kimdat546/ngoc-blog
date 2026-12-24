import Link from 'next/link';
import type { PostSummary } from '@/lib/blogData';
import { contentfulImageUrl } from '@/lib/gallery';
import CategoryBadge from './CategoryBadge';
import SledRunner from './SledRunner';
import Snowfall from './Snowfall';

const CAPS = ['#b3263a', '#24563f', '#c9932e'];
// Each ornament's ribbon starts on the garland: the garland path (below) is at y ≈ 41 / 26 / 5 px over the three column centres.
const DROPS = [5, 4.05, 2.75];

/** Silhouette of snowy spruces + hills along the bottom of the night section. */
function NightForest() {
  const trees = Array.from({ length: 34 }, (_, i) => {
    const x = i * 44 + ((i * 17) % 23);
    const h = 60 + ((i * 53) % 70);
    return `M${x} 170 l${h * 0.32} -${h} l${h * 0.32} ${h}z`;
  });
  return (
    <svg className="lp-holy-forest" viewBox="0 0 1500 200" preserveAspectRatio="none" aria-hidden="true">
      <path d={trees.join('')} fill="#0a1424" />
      <path d="M0 160 Q200 120 420 150 T860 140 T1260 150 T1500 135 V200 H0z" fill="#dfe9f2" />
      <path d="M0 175 Q300 150 620 172 T1180 165 T1500 170 V200 H0z" fill="#fff" />
    </svg>
  );
}

/** "Đêm Thánh dưới cực quang": a holy-night sky (aurora curtains, the Christmas star with rays), three favourite posts hung as glass ornaments. */
export default function AuroraNight({ posts }: { posts: PostSummary[] }) {
  if (!posts.length) return null;
  return (
    <section className="lp-section lp-night lp-holy" aria-labelledby="lp-night-h">
      <div className="lp-night-aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="lp-holy-stars" aria-hidden="true" />
      <div className="lp-holy-star" aria-hidden="true">
        <svg viewBox="-60 -60 120 120">
          <g className="lp-pulse"><circle r="40" fill="rgba(255,226,150,.18)" /></g>
          <path d="M0-56L4-6 0 0-4-6zM0 56L4 6 0 0-4 6zM-56 0L-6 4 0 0-6-4zM56 0L6 4 0 0 6-4z" fill="#fff4cf" />
          <path d="M-22-22L-2 2 0 0 2-2zM22 22L2-2 0 0-2 2zM22-22L-2-2 0 0 2 2zM-22 22L2 2 0 0-2-2z" fill="#ffe3a0" opacity=".8" />
          <circle r="6" fill="#fff" />
        </svg>
      </div>
      <Snowfall n={20} />
      <div className="container mx-auto px-5 sm:px-6 relative z-[2]">
        <div className="text-center">
          <p className="lp-label lp-xlabel text-lantern">Ngắm từ lều kính sau nhà</p>
          <h2 id="lp-night-h" className="lp-title lp-h2 text-white lp-center-h2">Đêm Thánh dưới cực quang</h2>
          <p className="lp-hand text-glacier text-lg mt-1">Mấy bài mình thích đọc lại mỗi mùa Noel, treo lên cây như quả châu</p>
        </div>
        <svg className="lp-holy-garland" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14 Q300 62 600 26 T1200 14" fill="none" stroke="#d9a63c" strokeWidth="2.4" strokeDasharray="1 7" strokeLinecap="round" />
          <path d="M0 14 Q300 62 600 26 T1200 14" fill="none" stroke="#2f6b4a" strokeWidth="5" opacity=".55" />
        </svg>
        <ul className="lp-ornaments">
          {posts.map((p, i) => (
            <li key={p.id} style={{ ['--cap' as string]: CAPS[i % CAPS.length], ['--drop' as string]: `${DROPS[i % 3]}rem`, ['--sw' as string]: `${-(i * 1.3)}s` }}>
              <div className="lp-ornament group">
                <span className="lp-orn-ribbon" aria-hidden="true" />
                <span className="lp-orn-cap" aria-hidden="true" />
                <span className="lp-orn-ball">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={contentfulImageUrl(p.image, 420)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : <span className="block h-full w-full bg-fjord" />}
                  <span className="lp-orn-gloss" aria-hidden="true" />
                </span>
                <span className="lp-orn-tag">
                  <CategoryBadge name={p.category} slug={p.categorySlug} />
                  <span className="lp-title block text-lg text-white mt-2 leading-snug line-clamp-2"><Link href={`/post/${p.slug}`} className="lp-cover-link">{p.title}</Link></span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <NightForest />
      <SledRunner />
    </section>
  );
}
