'use client';

import HeroScene from './hero/HeroScene';
import { edgeMaskSvg, floatLines, EDGE_SPAN, EDGE_BAND } from './hero/paperEdge';

// Static, computed once at module load (same shape as the WebGL edge).
const EDGE_MASK = edgeMaskSvg();
const LINES = floatLines();

export default function Hero() {
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="hero"
      className="relative min-h-svh overflow-hidden bg-[#2f5f8f]"
    >
      <HeroScene />

      {/* Paper edge: paint running dry on the same paper as the sections below (WebGL + DOM) */}
      <div className="hero-paper-edge" aria-hidden="true">
        <div className="paper hero-paper-fill" style={{ maskImage: EDGE_MASK, WebkitMaskImage: EDGE_MASK }} />
        <svg viewBox={`0 0 ${EDGE_SPAN} ${EDGE_BAND}`} width={EDGE_SPAN} height={EDGE_BAND}>
          {LINES.map((l, i) => (
            <line key={i} x1={l.x1} x2={l.x2} y1={l.y} y2={l.y} stroke={l.c} strokeOpacity={l.o} strokeWidth={1.2} />
          ))}
        </svg>
      </div>

      {/* Copy: small and low on the left so the sky, moon and dragon have room */}
      <div className="hero-copy absolute inset-x-0 bottom-[19svh] z-20 pointer-events-none [&>*]:pointer-events-auto px-5 sm:px-[7vw] text-left portrait:bottom-auto portrait:top-[max(5.5rem,12svh)] landscape:max-md:bottom-[16svh]">
        <span aria-hidden="true" className="hero-night-scrim" />
        <p className="relative font-hand text-xl sm:text-2xl text-cream mb-1 [text-shadow:0_0_14px_rgba(0,0,0,0.6)]">Chào bạn, mình là Ngọc ^^</p>
        <h1 className="relative max-w-[22ch] sm:max-w-none text-[1.55rem] sm:text-4xl lg:text-[2.6rem] font-bold text-white leading-tight mb-4 sm:mb-6 [text-wrap:balance] [text-shadow:0_0_24px_rgba(0,0,0,0.55),0_0_12px_rgba(0,0,0,0.45)]">
          Khu rừng nhỏ <span className="text-cream">của những điều dịu dàng</span>
        </h1>
        <button
          onClick={() => scrollToSection("blog")}
          className="relative btn-forest text-base sm:text-lg px-5 sm:px-7 py-2.5 sm:py-3"
        >
          Đọc chuyện của mình <span aria-hidden="true">→</span>
        </button>
      </div>

      {/* Decorative Elements */}
      <div className="absolute z-20 pointer-events-none bottom-6 left-1/2 transform -translate-x-1/2 animate-bounce motion-reduce:animate-none">
        <span className="sr-only">Cuộn xuống</span><div className="icon-chevron-down text-2xl text-sage" aria-hidden="true"></div>
      </div>
    </section>
  );
}
