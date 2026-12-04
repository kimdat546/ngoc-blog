import Link from 'next/link';
import LaplandScene from './LaplandScene';

/** Hand-drawn snow bank that flows from the hero into the page (no paper edge). */
function SnowEdge() {
  return (
    <svg className="lp-snow-edge" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M0 46 C 90 30 160 58 260 44 S 430 18 540 40 S 720 66 840 42 S 1020 14 1130 36 S 1320 60 1440 34 L1440 90 L0 90 Z"
        fill="var(--lp-snowpaper)"
      />
      <path
        d="M0 46 C 90 30 160 58 260 44 S 430 18 540 40 S 720 66 840 42 S 1020 14 1130 36 S 1320 60 1440 34"
        fill="none"
        stroke="var(--lp-glacier)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="1 7 40 6 90 9"
        opacity="0.8"
      />
    </svg>
  );
}

export default function LaplandHero() {
  return (
    <section id="hero" className="lp-hero">
      <LaplandScene />
      <div className="lp-hero-copy">
        {/* handwritten title, written on line by line (CSS mask + pen nib; static under reduced motion) */}
        <h1 className="lp-hero-title" aria-label="Mùa đông ở Lapland">
          <span className="lp-write" style={{ ['--d' as string]: '0s', ['--t' as string]: '1.5s' }} aria-hidden="true">Mùa đông ở<i className="lp-nib" /></span>
          <span className="lp-write" style={{ ['--d' as string]: '1.45s', ['--t' as string]: '1.15s' }} aria-hidden="true">Lapland<i className="lp-nib" /></span>
        </h1>
        <div className="lp-hero-actions">
          <Link href="/posts" className="lp-btn lp-btn-red">Vào nhà đọc bài</Link>
        </div>
      </div>
      <SnowEdge />
    </section>
  );
}
