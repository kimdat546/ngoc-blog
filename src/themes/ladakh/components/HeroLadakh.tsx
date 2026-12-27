import LadakhScene from '../hero/LadakhScene';
import FlagString from './FlagString';
import { Souvenir, souvenirAspect, widths } from '../hero/layout';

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
    <section id="hero" className="lk-hero">
      <figure>
        <div className="lk-photo"><LadakhScene /></div>
        <figcaption className="lk-caption">Pangong, một chiều gió lộng ở Ladakh</figcaption>
      </figure>
      <div className="lk-lungta-static" aria-hidden="true">
        <FlagString count={30} sag={30} height={92} />
      </div>
      <div className="lk-greeting">
        <p className="mb-3 text-[1.65rem] leading-tight sm:text-4xl xl:text-[2.4rem]">
          Chào bạn, mình là <span className="whitespace-nowrap">Ngọc ^^</span>
        </p>
        <h1 className="mb-6 max-w-sm text-xl font-bold leading-snug sm:text-2xl xl:text-[1.7rem]">
          Nhật ký đường xa của những điều dịu dàng
        </h1>
        <a href="#blog" className="lk-btn lk-btn-main">
          Đọc chuyện của mình <span aria-hidden="true">→</span>
        </a>
      </div>
      <div className="lk-keepsakes" aria-hidden="true">
        <Ticket className="lk-ticket-pos" />
        <Taped k="stamp" w={84} className="lk-stamp-pos" tilt="6deg" />
        <Taped k="leaf" w={74} className="lk-leaf-pos" tilt="-10deg" />
      </div>
    </section>
  );
}
