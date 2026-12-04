'use client';

import { useState, FormEvent } from 'react';
import { MailboxIcon } from './Signpost';
import { Holly, PresentsPile } from './xmas';

/** "Bỏ thư vào hộp thư nhà mình": a lined-paper letter next to the red mailbox (flag goes up when sent). */
export default function MailboxContact() {
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Chưa gửi được thư, bạn thử lại sau nhé.');
      }
      setSent(true);
      setF({ name: '', email: '', subject: '', message: '', website: '' });
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Chưa gửi được thư, bạn thử lại sau nhé.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="contact" className="lp-section lp-frost" aria-labelledby="lp-mail-h">
      <div className="container mx-auto px-5 sm:px-6 max-w-5xl">
        <p className="lp-label lp-xlabel text-lingonberry">Liên hệ</p>
        <h2 id="lp-mail-h" className="lp-title lp-h2 text-fjord">Thư gửi mùa Giáng sinh</h2>
        <p className="lp-hand text-birch text-lg mt-1">bỏ vào hộp thư đỏ, Ngọc đọc bên lò sưởi</p>
        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_180px] items-end">
          <form onSubmit={submit} className="lp-letter">
            <Holly className="lp-letter-holly" />
            <span className="lp-letter-stamp" aria-hidden="true" />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="lp-field"><span>Tên bạn</span><input required value={f.name} onChange={set('name')} autoComplete="name" /></label>
              <label className="lp-field"><span>Email</span><input required type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
            </div>
            <label className="lp-field mt-4"><span>Tiêu đề</span><input required value={f.subject} onChange={set('subject')} /></label>
            <label className="lp-field mt-4"><span>Lời nhắn</span><textarea required rows={5} value={f.message} onChange={set('message')} className="lp-lined" /></label>
            <input type="text" name="website" value={f.website} onChange={set('website')} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button type="submit" disabled={busy} className="lp-btn lp-btn-red">{busy ? 'Đang gửi…' : 'Gửi thư'}</button>
              {sent && <p className="lp-hand text-spruce text-lg" role="status">Thư đã nằm trong hộp rồi, Ngọc sẽ đọc sớm thôi!</p>}
              {err && <p className="text-lingonberry text-sm" role="alert">{err}</p>}
            </div>
          </form>
          <div className="hidden md:flex flex-col items-center">
            <MailboxIcon flagUp={sent} className="w-40 h-48" />
            <PresentsPile className="w-36 -mt-6" />
          </div>
        </div>
      </div>
    </section>
  );
}
