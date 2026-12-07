import LaplandScene from './LaplandScene';
import CabinInterior from './CabinInterior';
import './interior.css';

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
        <h1 className="lp-hero-title" aria-label="Merry Christmas">
          <span className="lp-write" style={{ ['--d' as string]: '0s', ['--t' as string]: '1.4s' }} aria-hidden="true">Merry<i className="lp-nib" /></span>
          <span className="lp-write" style={{ ['--d' as string]: '1.35s', ['--t' as string]: '1.1s' }} aria-hidden="true">Christmas<i className="lp-nib" /></span>
        </h1>
      </div>
      <CabinInterior />
      <SnowEdge />
    </section>
  );
}
