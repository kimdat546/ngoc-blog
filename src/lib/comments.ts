// Server-only client for the blog Worker (workers/comments): comments and
// notification emails to the blog owner. The API secret must never reach the browser.

const apiUrl = process.env.COMMENTS_API_URL?.replace(/\/$/, '');
const preview = process.env.VERCEL_ENV === "preview";
const apiSecret = process.env.COMMENTS_API_SECRET;

export interface CommentRow {
  id: string;
  name: string | null;
  email: string | null;
  content: string;
  created_at: string;
}

export interface NewComment {
  post_slug: string;
  post_id: string | null;
  name: string | null;
  email: string | null;
  content: string;
  ip_hash: string | null;
  turnstile_token: string;
  remote_ip: string | null;
}

export class CommentsApiError extends Error {
  constructor(public status: number, public code: string) {
    super(`Comments API error ${status}: ${code}`);
  }
}

async function callWorker<T>(path: string, init?: RequestInit): Promise<T> {
  // The preview Worker verifies Turnstile itself and never needs the live bearer.
  if (!apiUrl || (!preview && !apiSecret)) {
    throw new CommentsApiError(500, "not_configured");
  }
  if (preview && !/^https:\/\/ngoc-blog-comments-preview\.[a-z0-9-]+\.workers\.dev\/?$/i.test(apiUrl)) {
    throw new CommentsApiError(500, "preview_not_isolated");
  }
  const res = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      ...(!preview ? { Authorization: `Bearer ${apiSecret}` } : {}),
      "Content-Type": "application/json",
    },
    cache: "no-store",
    redirect: "error",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new CommentsApiError(res.status, data.error || "unknown");
  }
  return data as T;
}

export async function listComments(postSlug: string): Promise<CommentRow[]> {
  const data = await callWorker<{ comments: CommentRow[] }>(
    `/comments?post_slug=${encodeURIComponent(postSlug)}`
  );
  return data.comments ?? [];
}

export async function createComment(input: NewComment): Promise<CommentRow> {
  const data = await callWorker<{ comment: CommentRow }>("/comments", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.comment;
}

export async function hashIp(ip: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${ip}:${apiSecret ?? ""}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export interface Notification {
  subject: string;
  html: string;
  text?: string;
  replyTo?: string | null;
  /** Set for messages written by visitors: the Worker checks the token before it sends anything. */
  turnstile?: { token: string; remoteIp: string | null };
}

// Emails the blog owner via Cloudflare Email Routing (recipient is set on the Worker).
// /notify doesn't look at Turnstile, so visitor messages go to /contact. A Worker without that route answers
// 404 and nothing is sent (never an unverified email).
export async function sendNotification({ subject, html, text, replyTo, turnstile }: Notification) {
  if (preview && !turnstile) return;
  await callWorker<{ ok: true }>(turnstile ? "/contact" : "/notify", {
    method: "POST",
    body: JSON.stringify({
      subject,
      html,
      text,
      reply_to: replyTo ?? null,
      ...(turnstile ? { turnstile_token: turnstile.token, remote_ip: turnstile.remoteIp } : {}),
    }),
  });
}
