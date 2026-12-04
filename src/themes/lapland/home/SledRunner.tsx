'use client';

import { useEffect, useRef, useState } from 'react';

/** The little spirit pulls its sled across the bottom edge once, when the section scrolls into view. */
export default function SledRunner() {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setRun(true); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="lp-sled-lane" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/lapland/spirit-pull-180.webp" alt="" className={`lp-sled-runner ${run ? 'is-running' : ''}`} loading="lazy" />
    </div>
  );
}
