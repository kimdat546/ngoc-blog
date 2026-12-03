'use client';

import HeroScene from './hero/HeroScene';
import { ABOUT_HREF } from '@/lib/siteConfig';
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

      {/* Main Content */}
      <div className="hero-copy relative z-20 pointer-events-none [&>*]:pointer-events-auto max-w-[72%] sm:max-w-xl md:max-w-2xl ml-5 sm:ml-[7vw] pt-[5.75rem] sm:pt-28 md:pt-[16vh] portrait:md:pt-28 text-left">
        <p className="font-hand text-lg sm:text-2xl text-cream mb-1 sm:mb-2 [text-shadow:0_0_14px_rgba(0,0,0,0.6)]">Chào bạn, mình là Ngọc ^^</p>
        <h1 className="text-[2rem] sm:text-5xl md:text-6xl portrait:sm:text-[2.6rem] font-bold text-white mb-3 sm:mb-6 leading-tight [text-shadow:0_0_24px_rgba(0,0,0,0.55),0_0_12px_rgba(0,0,0,0.45)]">
          Khu rừng nhỏ
          <span className="block text-cream">của những điều dịu dàng</span>
        </h1>

        <p className="text-sm sm:text-lg md:text-xl portrait:sm:text-base text-white mb-5 sm:mb-8 portrait:sm:mb-5 max-w-md leading-relaxed [text-shadow:0_0_18px_rgba(0,0,0,0.6),0_0_8px_rgba(0,0,0,0.5)] ">
          Nơi mình ghi lại gió, trăng, hoa tử đằng, những chuyến đi và những
          ngày học cách thương lấy chính mình. Cứ từ từ thôi, rồi sẽ tới mà.
        </p>

        <div className="flex flex-row flex-wrap gap-2.5 sm:gap-4">
          <button
            onClick={() => scrollToSection("blog")}
            className="btn-forest text-sm sm:text-lg portrait:sm:text-base px-4 sm:px-8 py-2.5 sm:py-4 portrait:sm:py-2.5"
          >
            Đọc chuyện của mình <span aria-hidden="true">→</span>
          </button>
          <a
            href={ABOUT_HREF}
            className="px-4 sm:px-8 py-2.5 sm:py-4 portrait:sm:py-2.5 text-sm sm:text-lg portrait:sm:text-base text-white border-2 border-white/80 hover:bg-white/15 transition-colors duration-500 [border-radius:255px_18px_225px_18px/18px_225px_18px_255px] [text-shadow:0_1px_6px_rgba(0,0,0,0.6)]"
          >
            Về mình
          </a>
        </div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute z-20 pointer-events-none bottom-6 left-1/2 transform -translate-x-1/2 animate-bounce motion-reduce:animate-none">
        <span className="sr-only">Cuộn xuống</span><div className="icon-chevron-down text-2xl text-sage" aria-hidden="true"></div>
      </div>
    </section>
  );
}
