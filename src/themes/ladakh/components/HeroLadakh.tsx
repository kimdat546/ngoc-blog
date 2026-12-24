import LadakhScene from '../hero/LadakhScene';
import FlagString from './FlagString';
import { Souvenir, souvenirAspect, widths } from '../hero/layout';

// Homepage hero, theme "Sổ tay": the first page of the notebook opens on the
// Ladakh trip — a painted scene taped onto the paper, the things a traveller
// keeps around it, and a string of Lungta flags across the top of the page.

const POLAROIDS: { k: Souvenir; tilt: string }[] = [
  { k: 'pol-stupa', tilt: '3deg' },
  { k: 'pol-tea', tilt: '-4deg' },
  { k: 'pol-gompa', tilt: '4deg' },
  { k: 'pol-stars', tilt: '-5deg' },
];

/** A keepsake stuck on the page with a strip of tape (same tape as the big photo). */
function Taped({ k, w, className = '', tilt = '0deg' }: { k: Souvenir; w: number; className?: string; tilt?: string }) {
  return (
    <div className={`lk-taped ${className}`} style={{ rotate: tilt }}>
      <span className="washi washi-top lk-tape" aria-hidden="true" />
      <Keepsake k={k} w={w} />
    </div>
  );
}

function Keepsake({ k, w, className = '', style }: { k: Souvenir; w: number; className?: string; style?: React.CSSProperties }) {
  const ws = widths(k);
  const pick = ws.find((x) => x >= w * 2) ?? ws[ws.length - 1];
  const set = (ext: string) => ws.map((x) => `/images/hero-ladakh/${k}-${x}.${ext} ${x}w`).join(', ');
  return (
    <picture className={`lk-keep block ${className}`} style={style}>
      <source type="image/avif" srcSet={set('avif')} sizes={`${w}px`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/hero-ladakh/${k}-${pick}.webp`} srcSet={set('webp')} sizes={`${w}px`} width={w} height={Math.round(w * souvenirAspect(k))} alt="" loading="lazy" decoding="async" draggable={false} className="block h-auto w-full select-none" />
    </picture>
  );
}

/** Leh boarding pass, drawn in CSS (no art for it). Decorative. */
function Ticket({ className = '' }: { className?: string }) {
  return (
    <div className={`lk-keep lk-ticket ${className}`} aria-hidden="true">
      <div className="lk-ticket-main">
        <p className="lk-ticket-kicker">Thẻ lên máy bay</p>
        <div className="flex items-end gap-3">
          <div>
            <p className="lk-ticket-code">DEL</p>
            <p className="lk-ticket-city">Delhi</p>
          </div>
          <svg viewBox="0 0 40 16" className="mb-3 h-4 w-9 shrink-0" aria-hidden="true">
            <path d="M2 8h30M26 3l7 5-7 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <p className="lk-ticket-code">IXL</p>
            <p className="lk-ticket-city">Leh · Ladakh</p>
          </div>
        </div>
        <div className="lk-ticket-row">
          <span>Ghế <b>12A</b></span>
          <span>Cửa <b>3</b></span>
          <span>Lên lúc <b>05:40</b></span>
        </div>
      </div>
      <div className="lk-ticket-stub">
        <span className="lk-ticket-bar" />
        <span className="lk-ticket-stub-code">IXL</span>
      </div>
    </div>
  );
}

export default function HeroLadakh() {
  return (
    <section id="hero" className="lk-hero paper relative overflow-hidden">
      {/* Lungta string for the static / no-WebGL hero (the WebGL one simulates it) */}
      <div className="lk-lungta-static" aria-hidden="true">
        <FlagString count={30} sag={30} height={92} />
      </div>

      <div className="container relative mx-auto grid items-center gap-10 lg:items-start px-5 pb-16 pt-[8.5rem] sm:px-6 lg:min-h-[min(100svh,960px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:pb-20 lg:pt-32">
        {/* the painting, taped onto the page */}
        <figure className="relative order-1 lg:order-2 lg:-mr-4 xl:-mr-10">
          <div className="lk-print">
            <div className="lk-photo">
              <LadakhScene />
            </div>
            <figcaption className="lk-caption ">Pangong, một chiều gió lộng ở Ladakh</figcaption>
          </div>
          <span className="washi lk-tape lk-tape-tl" aria-hidden="true" />
          <span className="washi lk-tape lk-tape-br" aria-hidden="true" />
          {/* four polaroids in an even row under the painting (desktop), never over it */}
          <div className="lk-polaroids" aria-hidden="true">
            {POLAROIDS.map((p) => <Taped key={p.k} k={p.k} w={150} tilt={p.tilt} />)}
          </div>
        </figure>

        {/* the words, left page */}
        <div className="relative z-20 order-2 lg:order-1 lg:pt-8">
          <p className="mb-3 text-[1.65rem] leading-tight text-page-accent sm:text-[2.6rem] lg:text-4xl xl:text-[2.4rem]">Chào bạn, mình là <span className="whitespace-nowrap">Ngọc ^^</span></p>
          <h1 className="text-page mb-7 max-w-sm text-xl font-bold leading-snug sm:text-2xl xl:text-[1.7rem]">
            Nhật ký đường xa của những điều dịu dàng
          </h1>
          <a href="#blog" className="lk-btn lk-btn-main">
            Đọc chuyện của mình <span aria-hidden="true">→</span>
          </a>

          {/* keepsakes under the words  */}
          <div className="lk-keepsakes" aria-hidden="true">
            <Ticket className="lk-ticket-pos" />
            <Taped k="stamp" w={84} className="lk-stamp-pos" tilt="6deg" />
            <Taped k="leaf" w={74} className="lk-leaf-pos" tilt="-10deg" />
            <Taped k="pol-stupa" w={72} className="lk-mobile-only" tilt="3deg" />
            <Taped k="pol-stars" w={72} className="lk-mobile-only" tilt="-4deg" />
          </div>
        </div>
      </div>
    </section>
  );
}
