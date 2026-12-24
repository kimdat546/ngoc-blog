'use client';

import { useRef, useState, FormEvent } from 'react';
import Turnstile, { type TurnstileHandle } from './Turnstile';

interface Props {
  postSlug: string;
  postId: string;
  postTitle: string;
  onPosted?: () => void;
}

export default function CommentForm({ postSlug, postId, postTitle, onPosted }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [content, setContent] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileRef = useRef<TurnstileHandle>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setSuccess('');
    setError('');

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          content,
          postSlug,
          postId,
          postTitle,
          website,
          turnstileToken,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Chưa gửi được lời nhắn, bạn thử lại nha');
      }
      setSuccess('Cảm ơn bạn đã ghé và để lại đôi dòng ♥️');
      setName('');
      setEmail('');
      setContent('');
      onPosted?.();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err?.message || 'Có chút trục trặc, bạn thử lại sau nha');
      setTimeout(() => setError(''), 5000);
    } finally {
      // Turnstile tokens are single-use, so get a fresh one for the next submit.
      turnstileRef.current?.reset();
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="hidden" aria-hidden="true">
        <label>
          Trang web
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          aria-label="Tên của bạn (không bắt buộc)"
          placeholder="Tên của bạn (không bắt buộc)"
          className="w-full border-0 border-b-2 border-dashed border-[#2b2b36]/30 bg-transparent px-1 py-2 text-ink placeholder:text-[color:var(--note-muted,#6b6573)] focus:border-wisteria focus:outline-none transition-colors"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={254}
          aria-label="Email (không bắt buộc, không hiển thị đầy đủ)"
          placeholder="Email (không bắt buộc)"
          className="w-full border-0 border-b-2 border-dashed border-[#2b2b36]/30 bg-transparent px-1 py-2 text-ink placeholder:text-[color:var(--note-muted,#6b6573)] focus:border-wisteria focus:outline-none transition-colors"
        />
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        required
        rows={4}
        maxLength={2000}
        aria-label="Lời nhắn"
        placeholder="Viết đôi dòng cho Ngọc nè..."
        className="w-full resize-none rounded-sm border-2 border-dashed border-[#2b2b36]/25 bg-white/40 px-3 py-2 leading-8 text-ink placeholder:text-[color:var(--note-muted,#6b6573)] focus:border-wisteria focus:outline-none transition-colors"
      />

      <Turnstile ref={turnstileRef} onToken={setTurnstileToken} />

      <div className="flex items-center justify-between gap-4">
        <span className="text-xs text-[color:var(--note-muted,#5a5562)]">{content.length}/2000</span>
        <button
          type="submit"
          disabled={submitting || !content.trim() || !turnstileToken}
          className="btn-forest disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? 'Đang gửi...' : 'Gửi lời nhắn'}
        </button>
      </div>

      {success && <div role="status" className="font-hand text-lg text-grass">{success}</div>}
      {error && <div role="alert" className="text-sm font-medium text-peach-ink">{error}</div>}
    </form>
  );
}
