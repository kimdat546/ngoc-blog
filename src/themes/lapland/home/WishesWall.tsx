'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Turnstile, { type TurnstileHandle } from '@/components/Turnstile';
import Snowfall from './Snowfall';
import { wishThread } from './wishes';
import { Bow, Holly, XmasTree } from './xmas';

interface Wish { id: string; name: string | null; content: string; created_at: string }

const WISH_MAX = 300;
const SHOW = 18;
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

  const shown = wishes ? (all ? wishes : wishes.slice(0, SHOW)) : [];
  const rows: Wish[][] = [];
  for (let i = 0; i < shown.length; i += 3) rows.push(shown.slice(i, i + 3));

  return (
    <section id="wishes" className="lp-section lp-wishes" aria-labelledby="lp-wish-h">
      <Snowfall n={16} />
      <div className="container mx-auto px-5 sm:px-6 relative z-[1]">
        <div className="text-center">
          <p className="lp-label lp-xlabel text-lingonberry">Cây lời chúc</p>
          <h2 id="lp-wish-h" className="lp-title lp-h2 text-fjord lp-center-h2">Gửi lời chúc Giáng sinh</h2>
          <p className="lp-hand text-birch text-lg mt-1">viết một lời chúc, mình treo nó lên dây đèn cho cả nhà cùng đọc</p>
        </div>

        <div className="lp-wish-layout">
          <div className="lp-wish-side">
            <div className="lp-wish-tree">
              <XmasTree className="lp-wish-tree-svg" />
              <p className="lp-wish-count lp-hand">
                {wishes === null ? 'đang đếm lời chúc…' : wishes.length ? <><b>{wishes.length}</b> lời chúc đã treo lên cây</> : 'cây còn trống, bạn treo lời chúc đầu tiên nhé!'}
              </p>
            </div>

            <form onSubmit={submit} className="lp-wish-form" aria-label="Viết lời chúc">
              <Holly className="lp-wish-form-holly" />
              <svg viewBox="0 0 60 30" className="lp-wish-form-bow" aria-hidden="true"><Bow x={30} y={12} s={1.15} /></svg>
              <label className="lp-field"><span>Tên bạn (không bắt buộc)</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" placeholder="Một người bạn" /></label>
              <label className="lp-field mt-4">
                <span>Lời chúc</span>
                <textarea required rows={4} maxLength={WISH_MAX} value={content} onChange={(e) => setContent(e.target.value)} className="lp-lined" placeholder={IDEAS[0]} />
              </label>
              <div className="lp-wish-ideas" aria-label="Gợi ý">
                {IDEAS.map((s) => <button type="button" key={s} onClick={() => setContent(s)} className="lp-wish-idea">{s}</button>)}
              </div>
              <div className="hidden" aria-hidden="true"><input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></div>
              <div className="mt-4"><Turnstile ref={ts} onToken={setToken} /></div>
              <div className="mt-4 flex flex-wrap items-center gap-3 justify-between">
                <span className="text-xs text-birch">{content.length}/{WISH_MAX}</span>
                <button type="submit" disabled={busy || !content.trim() || !token} className="lp-btn lp-btn-red disabled:opacity-50 disabled:cursor-not-allowed">{busy ? 'Đang treo…' : 'Treo lời chúc'}</button>
              </div>
              {ok && <p className="lp-hand text-spruce text-lg mt-3" role="status">Lời chúc đã lên cây rồi, cảm ơn bạn nhiều nhé! ✨</p>}
              {err && <p className="text-lingonberry text-sm mt-3" role="alert">{err}</p>}
            </form>
          </div>

          <div className="lp-wish-board" aria-live="polite">
            {wishes === null && <p className="lp-hand text-birch text-lg text-center py-10">đang gỡ lời chúc khỏi tuyết…</p>}
            {wishes !== null && !wishes.length && (
              <div className="lp-wish-empty">
                <svg className="lp-wish-line" viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4 Q300 44 600 4" /></svg>
                <p className="lp-hand text-birch text-lg">{loadErr ? 'Tuyết rơi dày quá, chưa tải được lời chúc. Bạn quay lại sau nhé.' : 'Dây đèn còn trống chỗ cho lời chúc đầu tiên.'}</p>
              </div>
            )}
            {rows.map((r, ri) => (
              <div key={ri} className="lp-wish-row">
                <svg className="lp-wish-line" viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 4 Q300 44 600 4" />
                  {Array.from({ length: 9 }, (_, i) => {
                    const t = (i + 0.5) / 9; const x = t * 600; const y = 4 + 80 * t * (1 - t) * 0.5 * 2;
                    return <circle key={i} className="lp-twinkle" style={{ animationDelay: `${-(i * 0.6 + ri)}s` }} cx={x} cy={y + 4} r="4" fill={['#ffd27a', '#ff8a7a', '#9fe0b4', '#fff1c4'][(i + ri) % 4]} />;
                  })}
                </svg>
                <ul className="lp-wish-list">
                  {r.map((w) => <WishTag key={w.id} w={w} fresh={w.id === fresh} />)}
                </ul>
              </div>
            ))}
            {wishes && wishes.length > SHOW && (
              <div className="text-center mt-6">
                <button type="button" onClick={() => setAll((a) => !a)} className="lp-btn lp-btn-outline lp-btn-sm">{all ? 'Thu gọn' : `Xem thêm ${wishes.length - SHOW} lời chúc`}</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
