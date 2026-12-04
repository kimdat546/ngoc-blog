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
        <p className="lp-label lp-hero-kicker">Tháng Mười Hai · vòng Bắc Cực</p>
        <h1 className="lp-hero-title">Mùa đông ở Lapland</h1>
        <p className="lp-hero-sub">
          Tháng Mười Hai này, Ngọc ở một căn nhà gỗ nhỏ giữa tuyết: cốc ca cao ấm, mấy chú tuần lộc hàng xóm và những đêm cực quang.
        </p>
        <div className="lp-hero-actions">
          <Link href="/posts" className="lp-btn lp-btn-red">Vào nhà đọc bài</Link>
          <a href="#about" className="lp-btn lp-btn-ghost">Về Ngọc</a>
        </div>
      </div>
      <SnowEdge />
    </section>
  );
}
