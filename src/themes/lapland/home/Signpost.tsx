import Link from 'next/link';
import type { Category } from '@/lib/categoryData';
import Badge from './Badge';
import Snowfall from './Snowfall';
import { Bow, Holly } from './xmas';
import { Prop } from './props';

const BAUBLES = ['#b3263a', '#d9a63c', '#24563f', '#c0263b', '#e3b14d'];

/** String of fairy lights swagged across the top of the yard. */
function YardLights() {
  const n = 28;
  return (
    <svg className="lp-yard-lights" viewBox="0 0 1400 70" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 6 Q175 58 350 14 T700 14 T1050 14 T1400 6" fill="none" stroke="#23382c" strokeWidth="2" />
      {Array.from({ length: n }, (_, i) => {
        const x = (i + 0.5) * (1400 / n);
        const seg = (x % 350) / 350;
        const y = (x < 350 ? 6 : 14) + Math.sin(seg * Math.PI) * (x < 350 ? 46 : 38) + 6;
        const col = ['#ffd27a', '#ff8a7a', '#9fe0b4', '#fff1c4', '#ffb3c0'][i % 5];
        return (
          <g key={i}>
            <rect x={x - 2} y={y - 7} width="4" height="5" fill="#23382c" />
            <ellipse cx={x} cy={y + 2} rx="4.2" ry="6" fill={col} />
            <circle className="lp-twinkle lp-bulb-glow" style={{ animationDelay: `${-(i * 0.37) % 3}s` }} cx={x} cy={y + 2} r="12" fill={col} opacity=".5" />
          </g>
        );
      })}
    </svg>
  );
}

/** "Biển chỉ đường mùa Noel": a snowy front yard (painted spruces + cabin), every top-level category is a wooden arrow board with a bauble; a gift sign leads to the wishes wall. */
export default function Signpost({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const top = categories.filter((c) => !c.parentId);
  const list = top.length ? top : categories;
  const half = Math.ceil(list.length / 2);
  const groups = list.length > 5 ? [list.slice(0, half), list.slice(half)] : [list];
  return (
    <section className="lp-section lp-yard" aria-labelledby="lp-signs">
      <div className="lp-yard-sky" aria-hidden="true"><span className="lp-yard-sun" /><span className="lp-yard-stars" /></div>
      <YardLights />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/lapland/spruce-l-540.webp" alt="" aria-hidden="true" className="lp-yard-spruce is-l" loading="lazy" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/lapland/spruce-r-540.webp" alt="" aria-hidden="true" className="lp-yard-spruce is-r" loading="lazy" />
      <div className="lp-yard-cabin" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lapland/cabin-dark-540.webp" alt="" className="is-dark" loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lapland/cabin-540.webp" alt="" className="is-lit" loading="lazy" />
      </div>
      <Snowfall n={22} />
      <div className="container mx-auto px-5 sm:px-6 relative z-[2]">
        <div className="lp-yard-head">
          <p className="lp-label lp-xlabel lp-yard-kicker">Danh mục</p>
          <h2 id="lp-signs" className="lp-title lp-h2 lp-yard-title">Biển chỉ đường mùa Noel</h2>
          <p className="lp-hand lp-yard-note text-lg mt-1">muốn đọc gì thì theo biển, nhớ quàng khăn len nhé</p>
        </div>
        <div className="lp-signyard">
          {groups.map((group, gi) => (
            <div key={gi} className="lp-signpost">
              <span className="lp-post" aria-hidden="true" />
              <span className="lp-post-star" aria-hidden="true">★</span>
              <Holly className="lp-post-holly" />
              <ul className="lp-boards">
                {group.map((c, i) => (
                  <li key={c.id}>
                    <Link href={`/category/${c.slug}`} className={`lp-board ${(i + gi) % 2 ? 'is-left' : 'is-right'}`} style={{ ['--rot' as string]: `${((i * 37 + gi * 11) % 7) - 3}deg` }}>
                      <Badge slug={c.slug} className="lp-badge-sm" />
                      <span className="lp-board-name">{c.name}</span>
                      {counts[c.id] ? <span className="lp-board-count">{counts[c.id]}</span> : null}
                      <span className="lp-board-bauble" style={{ ['--b' as string]: BAUBLES[(i + gi * 2) % BAUBLES.length] }} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <a href="#wishes" className="lp-wish-sign" aria-label="Tới bức tường lời chúc Giáng sinh">
            <span className="lp-yard-presents" aria-hidden="true"><Prop name="gift-gold" className="is-a" /><Prop name="gift-green" className="is-b" /><Prop name="gift-blue" className="is-c" /></span>
            <span className="lp-wishsign-board">
              <svg viewBox="0 0 60 30" className="lp-wish-bow" aria-hidden="true"><Bow x={30} y={14} s={1.1} /></svg>
              <span className="lp-hand">gửi lời chúc</span>
              <span className="lp-hand lp-wish-arrow" aria-hidden="true">↓</span>
            </span>
          </a>
        </div>
      </div>
      <div className="lp-yard-ground" aria-hidden="true" />
    </section>
  );
}
