"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Turnstile, { type TurnstileHandle } from "../Turnstile";
import { CONTACT_LIMITS } from "./limits";

const EMPTY = { name: "", email: "", message: "", website: "" };

export default function ContactForm() {
  const [values, setValues] = useState(EMPTY);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "preview">("idle");
  const [error, setError] = useState("");
  const turnstile = useRef<TurnstileHandle>(null);
  const form = useRef<HTMLFormElement>(null);
  const [showTurnstile, setShowTurnstile] = useState(false);

  // Load Turnstile only when the reader gets near the form. If another form on the page (Christmas wishes) is
  // still loading the script, wait for it: next/script never calls onReady for the second one.
  useEffect(() => {
    const show = () => setShowTurnstile(true);
    let script: Element | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        script = window.turnstile ? null : document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
        if (script) script.addEventListener("load", show, { once: true });
        else show();
      },
      { rootMargin: "600px" }
    );
    if (form.current) io.observe(form.current);
    return () => {
      io.disconnect();
      script?.removeEventListener("load", show);
    };
  }, []);

  const bind = (key: keyof typeof EMPTY) => ({
    name: key,
    value: values[key],
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target;
      setValues((v) => ({ ...v, [key]: value }));
    },
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setError("");
    if (!turnstileToken) {
      setStatus("idle");
      setError("Bạn đợi hoặc bấm vào ô xác minh rồi gửi lại nhé");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, turnstileToken }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Chưa gửi được lời nhắn, bạn thử lại nhé");
        setStatus("idle");
      } else {
        setValues(EMPTY);
        setStatus((await res.json()).preview ? "preview" : "sent");
      }
    } catch {
      setError("Chưa gửi được lời nhắn, bạn thử lại nhé");
      setStatus("idle");
    }
    // Tokens are single-use.
    turnstile.current?.reset();
  }

  return (
    <form ref={form} onSubmit={submit} className="ct-form">
      <div className="hidden" aria-hidden="true">
        <input type="text" tabIndex={-1} autoComplete="off" {...bind("website")} />
      </div>
      <label>
        <span>Tên</span>
        <input type="text" required maxLength={CONTACT_LIMITS.name} autoComplete="name" {...bind("name")} />
      </label>
      <label>
        <span>Email</span>
        <input type="email" required maxLength={CONTACT_LIMITS.email} autoComplete="email" {...bind("email")} />
      </label>
      <label>
        <span>Lời nhắn</span>
        <textarea required rows={5} maxLength={CONTACT_LIMITS.message} {...bind("message")} />
      </label>
      <div className="ct-check">{showTurnstile && <Turnstile ref={turnstile} onToken={setTurnstileToken} />}</div>
      <button type="submit" disabled={status === "sending"} className="ct-send">
        {status === "sending" ? "Đang gửi..." : "Gửi lời nhắn"}
      </button>
      {status === "preview" && <p role="status">Bản thử đã nhận lời nhắn. Không gửi email thật.</p>}
      {status === "sent" && <p role="status">Lời nhắn đã được gửi tới Ngọc. Cảm ơn bạn nhiều nhé!</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
