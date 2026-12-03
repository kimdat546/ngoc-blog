import LadakhScene from './hero/ladakh/LadakhScene';
import { Souvenir, souvenirAspect, widths } from './hero/ladakh/layout';
import { ABOUT_HREF } from '@/lib/siteConfig';

// Homepage hero, theme "Sổ tay": the first page of the notebook opens on the
// Ladakh trip — a painted scene taped onto the paper, the things a traveller
// keeps around it, and a string of Lungta flags across the top of the page.

const FLAG_BG = ['#3b6ea8', '#f6f1e3', '#b4443a', '#3f7a45', '#e8c25a'];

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
        <svg viewBox="0 0 1000 40" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-10 w-full">
          <path d="M-10 6 Q 500 46 1010 14" fill="none" stroke="#6b5f48" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul className="relative flex justify-between px-1">
          {Array.from({ length: 22 }, (_, i) => (
            <li key={i} className="sway lk-flag-static" style={{ background: FLAG_BG[i % 5], marginTop: `${Math.round(6 + Math.sin((Math.PI * (i + 0.5)) / 22) * 22)}px`, animationDelay: `${-((i * 1.3) % 6)}s` }} />
          ))}
        </ul>
      </div>

      <div className="container relative mx-auto grid items-center gap-10 lg:items-start px-5 pb-16 pt-[8.5rem] sm:px-6 lg:min-h-[min(100svh,960px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:pb-20 lg:pt-32">
        {/* the painting, taped onto the page */}
        <figure className="relative order-1 lg:order-2 lg:-mr-4 xl:-mr-10">
          <div className="lk-print">
            <div className="lk-photo">
              <LadakhScene />
            </div>
            <figcaption className="lk-caption font-hand">Pangong, một chiều gió lộng — Ladakh</figcaption>
          </div>
          <span className="washi lk-tape-tl" aria-hidden="true" />
          <span className="washi lk-tape-br" aria-hidden="true" />
          {/* polaroids pinned around the bottom of the painting (desktop) */}
          <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
            <div className="lk-pinned pointer-events-auto absolute -bottom-14 left-[6%] w-[16%] -rotate-6"><span className="pin" /><Keepsake k="pol-stupa" w={130} /></div>
            <div className="lk-pinned pointer-events-auto absolute -bottom-16 left-[26%] w-[15%] rotate-3"><span className="pin" /><Keepsake k="pol-tea" w={120} /></div>
            <div className="lk-pinned pointer-events-auto absolute -bottom-12 right-[4%] w-[15%] rotate-[5deg]"><span className="pin" /><Keepsake k="pol-stars" w={120} /></div>
          </div>
        </figure>

        {/* the words, left page */}
        <div className="relative z-20 order-2 lg:order-1 lg:pt-8">
          <p className="mb-2 font-hand text-xl text-page-accent sm:text-2xl">Chào bạn, mình là Ngọc ^^</p>
          <h1 className="text-page mb-5 text-[2.1rem] font-bold leading-tight sm:text-5xl xl:text-[3.4rem]">
            Khu rừng nhỏ
            <span className="mt-1 block font-hand text-[2.2rem] font-normal text-page-accent sm:text-[3.1rem] xl:text-[3.5rem]">của những điều dịu dàng</span>
          </h1>
          <p className="text-page-muted mb-7 max-w-md text-base leading-relaxed sm:text-lg">
            Nơi mình ghi lại gió, trăng, hoa tử đằng, những chuyến đi và những
            ngày học cách thương lấy chính mình. Cứ từ từ thôi, rồi sẽ tới mà.
          </p>
          <div className="flex flex-row flex-wrap gap-4">
            <a href="#blog" className="lk-btn lk-btn-main">
              Đọc chuyện của mình <span aria-hidden="true">→</span>
            </a>
            <a href={ABOUT_HREF} className="lk-btn">Về mình</a>
          </div>

          {/* keepsakes under the words (desktop), in a row below everything (mobile) */}
          <div className="lk-keepsakes" aria-hidden="true">
            <Ticket className="lk-ticket-pos" />
            <div className="lk-pinned lk-stamp-pos"><Keepsake k="stamp" w={84} /></div>
            <div className="lk-pinned lk-leaf-pos"><span className="pin" /><Keepsake k="leaf" w={74} /></div>
            <div className="lk-pinned lk-mobile-only"><span className="pin" /><Keepsake k="pol-stupa" w={92} /></div>
            <div className="lk-pinned lk-mobile-only rotate-3"><span className="pin" /><Keepsake k="pol-stars" w={92} /></div>
          </div>
        </div>
      </div>
    </section>
  );
}
