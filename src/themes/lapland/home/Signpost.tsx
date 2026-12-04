import Link from 'next/link';
import type { Category } from '@/lib/categoryData';
import Badge from './Badge';
import { Holly, PresentsPile } from './xmas';

/** "Cột biển gỗ trước nhà": every top-level category is a wooden arrow board; the red mailbox leads to the contact form. */
export default function Signpost({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const top = categories.filter((c) => !c.parentId);
  const list = top.length ? top : categories;
  const half = Math.ceil(list.length / 2);
  const posts = list.length > 5 ? [list.slice(0, half), list.slice(half)] : [list];
  return (
    <section className="lp-section lp-frost" aria-labelledby="lp-signs">
      <div className="container mx-auto px-5 sm:px-6">
        <p className="lp-label lp-xlabel text-lingonberry">Danh mục</p>
        <h2 id="lp-signs" className="lp-title lp-h2 text-fjord">Biển chỉ đường mùa Noel</h2>
        <p className="lp-hand text-birch text-lg mt-1">muốn đọc gì thì theo biển, nhớ quàng khăn len nhé</p>
        <div className="lp-signyard">
          {posts.map((group, gi) => (
            <div key={gi} className="lp-signpost">
              <span className="lp-post" aria-hidden="true" />
              <Holly className="lp-post-holly" />
              <ul className="lp-boards">
                {group.map((c, i) => (
                  <li key={c.id}>
                    <Link href={`/category/${c.slug}`} className={`lp-board ${(i + gi) % 2 ? 'is-left' : 'is-right'}`} style={{ ['--rot' as string]: `${((i * 37 + gi * 11) % 7) - 3}deg` }}>
                      <Badge slug={c.slug} className="lp-badge-sm" />
                      <span className="lp-board-name">{c.name}</span>
                      {counts[c.id] ? <span className="lp-board-count">{counts[c.id]}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <a href="#contact" className="lp-mailbox-link" aria-label="Tới hộp thư, gửi thư cho Ngọc">
            <PresentsPile className="lp-yard-presents" />
            <MailboxIcon flagUp={false} className="w-24 h-28" />
            <span className="lp-hand text-birch">thư cho Ngọc</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function MailboxIcon({ flagUp, className }: { flagUp: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 80 96" className={className} aria-hidden="true">
      <rect x="35" y="46" width="10" height="48" rx="2" fill="#8a6a50" stroke="#4d3a2c" strokeWidth="2" />
      <path d="M12 48V30a14 14 0 0 1 14-14h28a14 14 0 0 1 14 14v18z" fill="var(--lp-lingonberry)" stroke="#5d1420" strokeWidth="2.4" />
      <path d="M12 30a14 14 0 0 1 14-14h28a14 14 0 0 1 14 14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".95" />
      <rect x="20" y="30" width="22" height="12" rx="3" fill="#5d1420" opacity=".45" />
      <circle cx="56" cy="36" r="5" fill="none" stroke="var(--lp-spruce)" strokeWidth="2.5" />
      <g className="lp-flag" style={{ transformOrigin: '68px 40px', transform: flagUp ? 'rotate(-80deg)' : 'rotate(0deg)', transition: 'transform .6s cubic-bezier(.3,1.6,.5,1)' }}>
        <rect x="66" y="38" width="4" height="22" rx="1" fill="#4d3a2c" />
        <rect x="66" y="54" width="12" height="7" rx="1.5" fill="var(--lp-lantern)" stroke="#4d3a2c" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
