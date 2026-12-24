import Link from 'next/link';
import type { Category } from '@/lib/categoryData';
import Snowfall from './Snowfall';
import { Bow } from './xmas';
import { Prop } from './props';

const BAUBLES = ['#b3263a', '#d9a63c', '#24563f', '#c0263b', '#e3b14d'];

const SPAN = 350; // one swag of the string, between two nails
const TOP = 5;
const SAG = 88; // control point; the string itself hangs halfway down to it
const LIGHTS = ['#ffd27a', '#ff8a7a', '#9fe0b4', '#fff1c4', '#ffb3c0'];

/** String of fairy lights swagged across the top of the yard. Every socket sits on the curve of the string. */
function YardLights() {
  const spans = 4;
  const per = 7;
  const bulbs = Array.from({ length: spans * per }, (_, i) => {
    const t = ((i % per) + 0.5) / per;
    // same quadratic curve as the path below
    return { x: (Math.floor(i / per) + t) * SPAN, y: TOP + 2 * (1 - t) * t * (SAG - TOP) };
  });
  const wire = Array.from({ length: spans }, (_, k) => `${k ? '' : `M0 ${TOP}`}Q${(k + 0.5) * SPAN} ${SAG} ${(k + 1) * SPAN} ${TOP}`).join('');
  return (
    <svg className="lp-yard-lights" viewBox={`0 0 ${spans * SPAN} 70`} preserveAspectRatio="none" aria-hidden="true">
      <path className="lp-yard-wire" d={wire} fill="none" strokeWidth="2" />
      {bulbs.map(({ x, y }, i) => {
        const col = LIGHTS[i % LIGHTS.length];
        return (
          <g key={i} transform={`translate(${x} ${y.toFixed(1)})`}>
            <circle className="lp-twinkle lp-bulb-glow" style={{ animationDelay: `${-(i * 0.37) % 3}s` }} cy="11" r="12" fill={col} opacity=".5" />
            <ellipse cy="10.5" rx="4.2" ry="6" fill={col} />
            <rect className="lp-yard-socket" x="-2.4" y="-1" width="4.8" height="6.5" rx="1" />
          </g>
        );
      })}
    </svg>
  );
}

const WOODS = ['warm', 'grey', 'red'] as const;

type Board = { c: Category; dir: 'r' | 'l'; wood: (typeof WOODS)[number]; rot: number };

/** One painted arrow board: a real link, name in Itim on the wood, count on a small paper tag. */
function SignBoard({ b, count }: { b: Board; count?: number }) {
  return (
    <li className={`lp-sb is-${b.dir}`} style={{ ['--rot' as string]: `${b.rot}deg` }}>
      <Link
        href={`/category/${b.c.slug}`}
        className="lp-sb-link"
        style={{ backgroundImage: `url(/images/lapland/xmas-sign-${b.dir}-${b.wood}-560.webp)` }}
        aria-label={count ? `${b.c.name} (${count} bài)` : b.c.name}
      >
        <span className="lp-sb-name">{b.c.name}</span>
        {count ? <span className="lp-sb-tag" aria-hidden="true">{count}</span> : null}
      </Link>
    </li>
  );
}

function Pole({ boards, counts, className = '' }: { boards: Board[]; counts: Record<string, number>; className?: string }) {
  return (
    <div className={`lp-sp ${className}`}>
      <div className="lp-sp-pole" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lapland/xmas-sign-pole-top-240.webp" alt="" loading="lazy" />
        <span className="lp-sp-shaft" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lapland/xmas-sign-pole-base-240.webp" alt="" loading="lazy" />
      </div>
      <ul className="lp-sp-boards">
        {boards.map((b) => <SignBoard key={b.c.id} b={b} count={counts[b.c.id]} />)}
      </ul>
    </div>
  );
}

/** "Biển chỉ đường mùa Noel": a snowy front yard (painted spruces + cabin), every top-level category is a painted wooden arrow board on a painted pole; a gift sign leads to the wishes wall. */
export default function Signpost({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const top = categories.filter((c) => !c.parentId);
  const list = top.length ? top : categories;
  const half = Math.ceil(list.length / 2);
  const groups = list.length > 5 ? [list.slice(0, half), list.slice(half)] : [list];
  const rot = (i: number) => (((i * 37) % 7) - 3) * 0.8;
  const desk = groups.map((g, gi) => g.map((c, i): Board => ({ c, dir: (i + gi) % 2 ? 'l' : 'r', wood: WOODS[(i + gi * 2) % 3], rot: rot(i + gi * 5) })));
  const mob = list.map((c, i): Board => ({ c, dir: i % 2 ? 'l' : 'r', wood: WOODS[i % 3], rot: rot(i) }));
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
          <h2 id="lp-signs" className="lp-title lp-h2 lp-yard-title">Biển chỉ đường mùa Noel</h2>
          <p className="lp-hand lp-yard-note text-lg mt-1">muốn đọc gì thì theo biển, nhớ quàng khăn len nhé</p>
        </div>
        <nav className="lp-signyard" aria-label="Danh mục">
          <div className="lp-sp-desk">
            {desk.map((g, gi) => <Pole key={gi} boards={g} counts={counts} />)}
          </div>
          <Pole boards={mob} counts={counts} className="lp-sp-mob" />
          <a href="#wishes" className="lp-wish-sign" aria-label="Tới cây lời chúc Giáng sinh">
            <span className="lp-yard-presents" aria-hidden="true"><Prop name="gift-gold" className="is-a" /><Prop name="gift-green" className="is-b" /><Prop name="gift-blue" className="is-c" /></span>
            <span className="lp-wishsign-board">
              <svg viewBox="0 0 60 30" className="lp-wish-bow" aria-hidden="true"><Bow x={30} y={14} s={1.1} /></svg>
              <span className="lp-hand">gửi lời chúc</span>
              <span className="lp-hand lp-wish-arrow" aria-hidden="true">↓</span>
            </span>
          </a>
        </nav>
      </div>
      <div className="lp-yard-ground" aria-hidden="true" />
    </section>
  );
}
