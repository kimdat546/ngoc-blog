import type { ReactNode } from 'react';
import { Garland } from '../home/xmas';
import { PaintedTree, Prop } from '../home/props';
import Snowfall from '../home/Snowfall';
import SkyPhase from '../home/SkyPhase';
import './pages.css';

/**
 * Painted header band for the Christmas sub-pages (/posts, /category, 404): snowy sky with painted spruces,
 * the painted tree with presents, a garland of lights on top and gentle snowfall. Day/night follows SkyPhase (?t=).
 */
export default function XmasBand({ kicker, title, children, small = false }: { kicker?: string; title: ReactNode; children?: ReactNode; small?: boolean }) {
  return (
    <header className={`xp-band ${small ? 'is-small' : ''}`}>
      <SkyPhase />
      <div className="xp-band-sky" aria-hidden="true"><i className="xp-stars" /></div>
      <Snowfall n={22} className="xp-band-snow" />
      {/* eslint-disable @next/next/no-img-element */}
      <img src="/images/lapland/spruce-l-360.webp" alt="" aria-hidden="true" className="xp-spruce is-l" loading="lazy" decoding="async" />
      <img src="/images/lapland/spruce-r-360.webp" alt="" aria-hidden="true" className="xp-spruce is-r" loading="lazy" decoding="async" />
      {/* eslint-enable @next/next/no-img-element */}
      <span className="xp-band-treeglow" aria-hidden="true" />
      <PaintedTree size={320} className="xp-band-tree" />
      <Prop name="gift-red" className="xp-band-gift is-a" />
      <Prop name="gift-stripe" className="xp-band-gift is-b" />
      <Prop name="stocking-red" className="xp-band-stocking lp-sway lp-sway-slow" />
      <Garland className="xp-band-garland" />
      <div className="container mx-auto px-5 sm:px-6 relative xp-band-copy">
        {kicker && <p className="lp-label xp-kicker">✦ {kicker}</p>}
        <h1 className="xp-title">{title}</h1>
        {children}
      </div>
      <svg className="xp-band-edge" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30C120 14 220 40 360 28S600 6 740 26 1000 48 1140 26 1360 10 1440 22V60H0z" fill="var(--xp-paper)" />
      </svg>
    </header>
  );
}
