"use client";

import { useEffect } from "react";
import { usePathname } from '@/themes/usePathname';

/**
 * One watcher for the whole artbook:
 *  - [data-motion] gets [data-play] only while on screen → CSS loops run only then
 *    (animation-play-state), so nothing animates off-screen.
 *  - [data-lazy] gets [data-near] about one screen ahead → background images load late.
 *  - [data-parallax] gets --p (−1…1) while on screen, one rAF per scroll, nothing
 *    under prefers-reduced-motion or reading mode.
 */
export default function MotionGate() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const visible = new Set<HTMLElement>();

    const play = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        el.toggleAttribute("data-play", e.isIntersecting);
        if (e.isIntersecting) visible.add(el);
        else visible.delete(el);
      }
      schedule();
    });
    const near = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).setAttribute("data-near", "");
          near.unobserve(e.target);
        }
      },
      { rootMargin: "100% 0px" }
    );

    document.querySelectorAll<HTMLElement>("[data-motion]").forEach((el) => play.observe(el));
    document.querySelectorAll<HTMLElement>("[data-lazy]").forEach((el) => near.observe(el));

    let raf = 0;
    function update() {
      raf = 0;
      if (reduce.matches || document.documentElement.dataset.quiet === "1") return;
      const vh = window.innerHeight;
      visible.forEach((el) => {
        if (!el.hasAttribute("data-parallax")) return;
        const r = el.getBoundingClientRect();
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2)));
        el.style.setProperty("--p", p.toFixed(3));
      });
    }
    function schedule() {
      if (!raf) raf = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      play.disconnect();
      near.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return null;
}
