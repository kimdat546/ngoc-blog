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

      {/* Main Content */}
      <div className="hero-copy relative z-20 pointer-events-none [&>*]:pointer-events-auto max-w-[72%] sm:max-w-xl md:max-w-2xl ml-5 sm:ml-[7vw] pt-[5.25rem] sm:pt-28 md:pt-[16vh] portrait:md:pt-24 text-left">
        <div className="mb-5 sm:mb-6 hidden md:flex portrait:hidden">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-moss rounded-full flex items-center justify-center animate-float">
            <div className="icon-sparkles !text-2xl sm:!text-3xl text-white"></div>
          </div>
        </div>

        <h1 className="text-[2rem] sm:text-5xl md:text-6xl portrait:sm:text-[2.6rem] font-bold text-white mb-3 sm:mb-6 leading-tight [text-shadow:0_0_24px_rgba(0,0,0,0.55),0_0_12px_rgba(0,0,0,0.45)]">
          Welcome to My
          <span className="block text-cream">Forest Blog</span>
        </h1>

        <p className="text-sm sm:text-lg md:text-xl portrait:sm:text-base text-white mb-5 sm:mb-8 portrait:sm:mb-5 max-w-md leading-relaxed [text-shadow:0_0_18px_rgba(0,0,0,0.6),0_0_8px_rgba(0,0,0,0.5)] ">
          Join me on a journey through nature-inspired stories, personal
          adventures, and articles about the magical connections between life
          and the natural world.
        </p>

        <div className="flex flex-row flex-wrap gap-2.5 sm:gap-4">
          <button
            onClick={() => scrollToSection("blog")}
            className="btn-forest text-sm sm:text-lg portrait:sm:text-base px-4 sm:px-8 py-2.5 sm:py-4 portrait:sm:py-2.5"
          >
            <div className="flex items-center justify-center space-x-2">
              <span>Read My Stories</span>
              <div className="icon-arrow-right text-sm sm:text-lg"></div>
            </div>
          </button>
          <button
            onClick={() => scrollToSection("about")}
            className="px-4 sm:px-8 py-2.5 sm:py-4 portrait:sm:py-2.5 text-sm sm:text-lg portrait:sm:text-base bg-moss border-2 border-moss text-white hover:border-white rounded-full transition-all duration-300"
          >
            About Me
          </button>
        </div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute z-20 pointer-events-none bottom-6 left-1/2 transform -translate-x-1/2 animate-bounce motion-reduce:animate-none">
        <div className="icon-chevron-down text-2xl text-sage"></div>
      </div>
    </section>
  );
}
