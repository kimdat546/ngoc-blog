'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Turnstile, { type TurnstileHandle } from '@/components/Turnstile';
import Snowfall from './Snowfall';
import { wishThread } from './wishes';
import { Bow, Holly } from './xmas';
import { PaintedTree, Prop } from './props';

interface Wish { id: string; name: string | null; content: string; created_at: string }

const WISH_MAX = 300;
const SLOTS = 6;
const TAGS = [
  { bg: '#fff8ec', ink: '#1d2633', edge: '#d9a63c' },
  { bg: '#b3263a', ink: '#fff', edge: '#f0cf7a' },
  { bg: '#24563f', ink: '#fff', edge: '#f0cf7a' },
  { bg: '#eaf2f7', ink: '#1f3a5a', edge: '#a9c7dd' },
  { bg: '#f3e3c7', ink: '#4d3a2c', edge: '#b98a5e' },
];
const IDEAS = [
  'Chúc Ngọc và bé cún một mùa Giáng sinh thật ấm!',
  'Mong năm tới mình đều bình an, nhẹ nhàng.',
  'Giáng sinh an lành nha, cảm ơn những bài viết dịu dàng.',
];

const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const fmtDate = (iso: string) => {
  const d = new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);
  return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit' }).format(d);
};

function WishTag({ w, fresh }: { w: Wish; fresh: boolean }) {
  const h = hash(w.id);
  const t = TAGS[h % TAGS.length];
  return (
    <li className={`lp-wish ${fresh ? 'is-fresh' : ''}`} style={{ ['--rot' as string]: `${(h % 9) - 4}deg`, ['--tag' as string]: t.bg, ['--ink' as string]: t.ink, ['--edge' as string]: t.edge, ['--sw' as string]: `${-((h % 50) / 10)}s` }}>
      <span className="lp-wish-string" aria-hidden="true" />
      <span className="lp-wish-pin" aria-hidden="true" />
      <figure className="lp-wish-tag">
        <span className="lp-wish-hole" aria-hidden="true" />
        <blockquote className="lp-hand lp-wish-text">{w.content}</blockquote>
        <figcaption className="lp-wish-from">
          <span>{w.name?.trim() || 'Một người bạn'}</span>
          {fmtDate(w.created_at) && <time dateTime={w.created_at}>{fmtDate(w.created_at)}</time>}
        </figcaption>
      </figure>
    </li>
  );
}

function EmptyTag({ i, onPick }: { i: number; onPick: () => void }) {
  return (
    <li className="lp-wish is-empty" style={{ ['--rot' as string]: `${[3, -4, -2, 4, 2, -3][i % 6]}deg`, ['--sw' as string]: `${-i * 0.8}s` }}>
      <span className="lp-wish-string" aria-hidden="true" />
      <span className="lp-wish-pin" aria-hidden="true" />
      <button type="button" onClick={onPick} className="lp-wish-tag lp-wish-blank">
        <span className="lp-wish-hole" aria-hidden="true" />
        <span className="lp-wish-plus" aria-hidden="true">+</span>
        <span className="lp-hand">treo lời chúc của bạn ở đây</span>
      </button>
    </li>
  );
}

/** "Gửi lời chúc Giáng sinh": visitors hang a wish (stored as comments on a fixed thread through /api/comments + Turnstile) on garlands next to the tree. */
export default function WishesWall() {
  const thread = useMemo(() => wishThread(), []);
  const [wishes, setWishes] = useState<Wish[] | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const [all, setAll] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [website, setWebsite] = useState('');
  const [token, setToken] = useState('');
  const ts = useRef<TurnstileHandle>(null);
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/comments?post_slug=${encodeURIComponent(thread)}`);
      if (!r.ok) throw new Error();
      const d = await r.json();
      const list: Wish[] = (d.comments ?? []).map((c: Wish) => ({ id: c.id, name: c.name, content: c.content, created_at: c.created_at }));
      list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
      setWishes(list); setLoadErr(false);
    } catch {
      setWishes((w) => w ?? []); setLoadErr(true);
    }
  }, [thread]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) { setErr('Bạn tích vào ô xác minh phía trên rồi bấm treo lời chúc lại nha.'); return; }
    setBusy(true); setErr(''); setOk(false);
    try {
      const r = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, content, postSlug: thread, postId: null, postTitle: 'Lời chúc Giáng sinh', website, turnstileToken: token }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Chưa treo được lời chúc, bạn thử lại nhé.');
      if (d.comment) {
        const w: Wish = { id: d.comment.id, name: d.comment.name, content: d.comment.content, created_at: d.comment.created_at };
        setWishes((ws) => [w, ...(ws ?? []).filter((x) => x.id !== w.id)]);
        setFresh(w.id);
      }
      setOk(true); setContent('');
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Chưa treo được lời chúc, bạn thử lại nhé.');
    } finally {
      ts.current?.reset(); setToken(''); setBusy(false);
    }
  };

  const list = wishes ?? [];
  const slots = list.slice(0, SLOTS);
  const rest = list.slice(SLOTS);
  const rows: Wish[][] = [];
  for (let i = 0; i < rest.length; i += 3) rows.push(rest.slice(i, i + 3));
  // the tree holds the newest six; the next ones hang on garlands right below it, older ones behind "Xem thêm"
  const OPEN_ROWS = 2;
  const shownRows = all ? rows : rows.slice(0, OPEN_ROWS);
  const hidden = rows.slice(OPEN_ROWS).reduce((n, r) => n + r.length, 0);
  const pick = () => {
    const t = document.getElementById('lp-wish-text') as HTMLTextAreaElement | null;
    t?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => t?.focus({ preventScroll: true }), 450);
  };

  return (
    <section id="wishes" className="lp-section lp-wishes" aria-labelledby="lp-wish-h">
      <div className="lp-wish-glow" aria-hidden="true" />
      <svg className="lp-wish-swag" viewBox="0 0 1400 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 6 Q350 74 700 10 T1400 6" fill="none" stroke="#2f6b4a" strokeWidth="9" strokeLinecap="round" />
        <path d="M0 6 Q350 74 700 10 T1400 6" fill="none" stroke="#24563f" strokeWidth="3" strokeDasharray="2 9" />
        {Array.from({ length: 26 }, (_, i) => {
          const t = (i + 0.5) / 26; const half = t < 0.5; const u = half ? t * 2 : (t - 0.5) * 2;
          const [y0, c, y1] = half ? [6, 74, 10] : [10, -54, 6];
          const y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * c + u * u * y1;
          return <circle key={i} className="lp-twinkle" style={{ animationDelay: `${-(i * 0.43) % 3}s` }} cx={t * 1400} cy={y + 8} r="5" fill={['#ffd27a', '#ff8a7a', '#9fe0b4', '#fff1c4', '#ffb3c0'][i % 5]} />;
        })}
      </svg>
      <Snowfall n={14} />
      <div className="container mx-auto px-5 sm:px-6 relative z-[2]">
        <div className="text-center">
          <p className="lp-label lp-xlabel lp-wish-kicker">Cây lời chúc</p>
          <h2 id="lp-wish-h" className="lp-title lp-h2 lp-wish-title lp-center-h2">Gửi lời chúc Giáng sinh</h2>
          <p className="lp-hand lp-wish-sub text-lg mt-1">viết một lời chúc, mình treo nó lên cây thông cho cả nhà cùng đọc</p>
        </div>

        <div className="lp-wish-stage" aria-live="polite">
          <div className="lp-wish-centre">
            <PaintedTree size={800} className="lp-wish-ptree" />
            <Prop name="gift-red" big className="lp-wish-g1" />
            <Prop name="gift-gold" big className="lp-wish-g2" />
            <Prop name="gift-blue" big className="lp-wish-g3" />
            <Prop name="stocking-green" className="lp-wish-g4" />
            <p className="lp-wish-count lp-hand">
              {wishes === null ? 'đang đếm lời chúc…' : list.length ? <><b>{list.length}</b> lời chúc đã treo lên cây</> : 'cây đang chờ lời chúc đầu tiên'}
            </p>
          </div>
          <ul className="lp-wish-slots">
            {Array.from({ length: SLOTS }, (_, i) => {
              const w = slots[i];
              return w ? <WishTag key={w.id} w={w} fresh={w.id === fresh} /> : <EmptyTag key={`e${i}`} i={i} onPick={pick} />;
            })}
          </ul>
        </div>
        {loadErr && <p className="lp-hand lp-wish-sub text-center mt-4">Tuyết rơi dày quá, chưa tải được lời chúc. Bạn quay lại sau nhé.</p>}

        {rest.length > 0 && (
          <div className="lp-wish-more">
            {shownRows.map((r, ri) => (
              <div key={ri} className="lp-wish-row">
                <svg className="lp-wish-line" viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4 Q300 44 600 4" /></svg>
                <ul className="lp-wish-list">{r.map((w) => <WishTag key={w.id} w={w} fresh={w.id === fresh} />)}</ul>
              </div>
            ))}
            {!all && hidden > 0 && (
              <div className="text-center mt-6"><button type="button" onClick={() => setAll(true)} className="lp-btn lp-btn-outline lp-btn-sm lp-wish-morebtn">Xem thêm {hidden} lời chúc</button></div>
            )}
          </div>
        )}

        <form onSubmit={submit} className="lp-giftcard" aria-label="Viết lời chúc">
          <span className="lp-giftcard-ribbon" aria-hidden="true" />
          <svg viewBox="0 0 60 30" className="lp-giftcard-bow" aria-hidden="true"><Bow x={30} y={12} s={1.25} /></svg>
          <Prop name="mittens-green" className="lp-giftcard-mittens lp-sway lp-sway-slow" />
          <Prop name="gift-stripe" big className="lp-giftcard-gift" />
          <Holly className="lp-giftcard-holly" />
          <p className="lp-hand lp-giftcard-to">Gửi Ngọc &amp; cả nhà gỗ nhỏ,</p>
          <label className="lp-field mt-3">
            <span>Lời chúc</span>
            <textarea id="lp-wish-text" required rows={4} maxLength={WISH_MAX} value={content} onChange={(e) => setContent(e.target.value)} className="lp-lined" placeholder={IDEAS[0]} />
          </label>
          <div className="lp-wish-ideas" aria-label="Gợi ý">
            {IDEAS.map((x) => <button type="button" key={x} onClick={() => setContent(x)} className="lp-wish-idea">{x}</button>)}
          </div>
          <label className="lp-field mt-4"><span>Ký tên (không bắt buộc)</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" placeholder="Một người bạn" /></label>
          <div className="hidden" aria-hidden="true"><input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></div>
          <div className="mt-4"><Turnstile ref={ts} onToken={setToken} /></div>
          <div className="mt-4 flex flex-wrap items-center gap-3 justify-between">
            <span className="text-xs text-birch">{content.length}/{WISH_MAX}</span>
            <button type="submit" disabled={busy || !content.trim()} className="lp-btn lp-btn-red disabled:opacity-50 disabled:cursor-not-allowed">{busy ? 'Đang treo…' : 'Treo lời chúc lên cây'}</button>
          </div>
          {ok && <p className="lp-hand text-spruce text-lg mt-3" role="status">Lời chúc đã lên cây rồi, cảm ơn bạn nhiều nhé! ✨</p>}
          {err && <p className="text-lingonberry text-sm mt-3" role="alert">{err}</p>}
        </form>
      </div>
      <div className="lp-wish-floor" aria-hidden="true" />
    </section>
  );
}
