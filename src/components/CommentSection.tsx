'use client';

import { useCallback, useEffect, useState } from 'react';
import CommentForm from './CommentForm';
import { formatDateVN, maskEmail } from '@/lib/format';

interface Comment {
  id: string;
  name: string | null;
  email: string | null;
  content: string;
  created_at: string;
}

interface Props {
  postSlug: string;
  postId: string;
  postTitle: string;
}

export default function CommentSection({ postSlug, postId, postTitle }: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/comments?post_slug=${encodeURIComponent(postSlug)}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      setComments(Array.isArray(data.comments) ? data.comments : []);
    } catch {
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [postSlug]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section aria-labelledby="comments-title" className="comment-section">
      <p className="text-page-accent font-hand text-xl">để lại đôi dòng</p>
      <h2 id="comments-title" className="text-page text-3xl font-semibold">
        <span className="scribble-underline">Lời nhắn</span>
      </h2>
      <p className="text-page-muted mt-3 mb-8" aria-live="polite">
        {loading
          ? 'Đang mở sổ lưu bút...'
          : comments.length === 0
            ? 'Chưa có ai ghé lại. Bạn viết dòng đầu tiên nha ^^'
            : `${comments.length} lời nhắn trong sổ`}
      </p>

      {comments.length > 0 && (
        <ul className="comment-list mb-12 space-y-8">
          {comments.map((c, i) => {
            const isAnon = !c.name && !c.email;
            const date = formatDateVN(c.created_at);
            const who = isAnon ? 'Một người bạn giấu tên' : [c.name, c.email ? maskEmail(c.email) : null].filter(Boolean).join(' · ');
            return (
              <li
                key={c.id}
                className="comment-note sheet px-5 pb-5 pt-5 sm:px-7"
                style={{ ['--tilt' as string]: `${i % 2 ? 0.5 : -0.5}deg`, backgroundColor: i % 3 === 1 ? '#f3ecf9' : i % 3 === 2 ? '#eef4e6' : undefined }}
              >
                <p className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-hand text-xl text-wisteria">{who}</span>
                  <span className="text-sm text-[#5a5562]">{date}</span>
                </p>
                <p className="mt-2 whitespace-pre-wrap leading-relaxed text-ink">{c.content}</p>
              </li>
            );
          })}
        </ul>
      )}

      <div className="comment-form-sheet sheet sheet-ruled relative px-6 pb-6 pt-8 sm:px-10" style={{ ['--tilt' as string]: '-0.3deg' }}>
        <span className="washi washi-top" aria-hidden="true" />
        <div className="pl-6">
          <CommentForm postSlug={postSlug} postId={postId} postTitle={postTitle} onPosted={load} />
        </div>
      </div>
    </section>
  );
}
