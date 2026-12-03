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
    <section aria-labelledby="comments-title">
      <p className="note text-lg">để lại đôi dòng bên lề</p>
      <h2 id="comments-title" className="display text-[2.2rem]">Lời nhắn</h2>
      <p className="text-page-muted mt-2 mb-8" aria-live="polite">
        {loading
          ? 'Đang mở sổ lưu bút...'
          : comments.length === 0
            ? 'Chưa có ai ghé lại. Bạn viết dòng đầu tiên nha ^^'
            : `${comments.length} lời nhắn trong sổ`}
      </p>

      <div className="mb-12 border-y gutter-rule py-8">
        <CommentForm postSlug={postSlug} postId={postId} postTitle={postTitle} onPosted={load} />
      </div>

      {comments.length > 0 && (
        <ul className="space-y-9">
          {comments.map((c, i) => {
            const isAnon = !c.name && !c.email;
            const date = formatDateVN(c.created_at);
            const who = isAnon ? 'Một người bạn giấu tên' : [c.name, c.email ? maskEmail(c.email) : null].filter(Boolean).join(' · ');
            return (
              <li key={c.id} className="border-l-2 pl-5" style={{ borderColor: ['#a98ad8', '#93ae5c', '#eab19b'][i % 3] }}>
                <p className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="note text-xl text-page-accent">{who}</span>
                  <span className="note text-[0.95rem]">{date}</span>
                </p>
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-page">{c.content}</p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
