import { NextResponse } from "next/server";
import { CommentsApiError, sendNotification } from "@/lib/comments";
import { CONTACT_EMAIL, CONTACT_LIMITS } from "@/components/contact/limits";

// One plain address only: no spaces, commas or brackets, so it is safe as a Reply-To.
const EMAIL_RE = /^[^\s@,;:<>()[\]\\"]+@[^\s@,;:<>()[\]\\"]+\.[^\s@,;:<>()[\]\\"]+$/;

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Contact form on the homepage: emails the blog owner. Nothing is stored.
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Dữ liệu gửi lên không hợp lệ");
  const input = body as Record<string, unknown>;
  const field = (key: string) => (typeof input[key] === "string" ? (input[key] as string).trim() : "");

  // Honeypot
  if (field("website")) return NextResponse.json({ ok: true });

  // The name ends up in the subject line, so it stays on one line.
  const name = field("name").replace(/[\s\p{Cc}]+/gu, " ");
  const email = field("email");
  const message = field("message");
  const token = field("turnstileToken");

  if (!name) return fail("Bạn cho Ngọc biết tên nhé");
  if (name.length > CONTACT_LIMITS.name) return fail(`Tên quá dài (tối đa ${CONTACT_LIMITS.name} ký tự)`);
  if (!email) return fail("Bạn điền email để Ngọc trả lời nhé");
  if (email.length > CONTACT_LIMITS.email || !EMAIL_RE.test(email)) return fail("Email không hợp lệ");
  if (!message) return fail("Lời nhắn không được để trống");
  if (message.length > CONTACT_LIMITS.message) return fail(`Lời nhắn quá dài (tối đa ${CONTACT_LIMITS.message} ký tự)`);
  if (!token) return fail("Vui lòng hoàn tất bước xác minh trước khi gửi");

  try {
    await sendNotification({
      subject: `[Forest Blog] Lời nhắn mới từ ${name}`,
      html: [
        `<p><strong>Tên:</strong> ${escapeHtml(name)}</p>`,
        `<p><strong>Email:</strong> ${escapeHtml(email)}</p>`,
        "<hr />",
        `<p style="white-space: pre-wrap">${escapeHtml(message)}</p>`,
      ].join("\n"),
      text: `Tên: ${name}\nEmail: ${email}\n\n${message}`,
      replyTo: email,
      turnstile: { token, remoteIp: request.headers.get("x-forwarded-for")?.split(",")[0].trim() || null },
    });
  } catch (error) {
    if (error instanceof CommentsApiError && error.code === "turnstile_failed") {
      return fail("Xác minh không thành công, vui lòng thử lại");
    }
    console.error("Contact send error:", error);
    return fail(`Chưa gửi được lời nhắn. Bạn thử lại sau, hoặc viết thẳng tới ${CONTACT_EMAIL} nhé`, 502);
  }

  return NextResponse.json({ ok: true, preview: process.env.VERCEL_ENV === "preview" });
}
