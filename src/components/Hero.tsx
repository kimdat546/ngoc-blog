'use client';

import HeroScene from './hero/HeroScene';
import { edgeMaskSvg, floatLines, EDGE_SPAN, EDGE_BAND } from './hero/paperEdge';

// Static, computed once at module load (same shape as the WebGL edge).
const EDGE_MASK = edgeMaskSvg();
const LINES = floatLines();

const HELLO = 'Chào bạn, mình là Ngọc ^^';
// one span per grapheme (NFC keeps Vietnamese letters with their marks)
const GLYPHS = Array.from(HELLO.normalize('NFC'));

export default function Hero() {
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

      {/* Copy: only Ngọc's handwritten hello, written on in the open sky (upper left).
          The page h1 stays for SEO / screen readers but is visually hidden. */}
      <div className="hero-copy absolute left-0 top-[max(6rem,16svh)] z-20 px-5 sm:px-[7vw] pointer-events-none portrait:top-[max(5.5rem,11svh)]">
        <span aria-hidden="true" className="hero-night-scrim" />
        <h1 className="sr-only">My Forest Blog – Khu rừng nhỏ của những điều dịu dàng</h1>
        <p className="hero-hello relative font-hand text-cream text-[2.4rem] leading-tight sm:text-6xl lg:text-7xl">
          <span className="sr-only">{HELLO}</span>
          <span aria-hidden="true">
            {GLYPHS.map((g, i) => (
              <span key={i} className="hw-glyph" style={{ ['--i' as string]: i }}>
                {g === ' ' ? '\u00a0' : g}
              </span>
            ))}
          </span>
        </p>
      </div>

      {/* scroll cue: a small handwritten note + arrow, the way into the forest */}
      <a href="#blog" className="hero-cue absolute bottom-7 left-1/2 z-20 -translate-x-1/2 flex flex-col items-center font-hand text-lg text-cream [text-shadow:0_1px_8px_rgba(0,0,0,0.6)]">
        cuộn xuống nha
        <svg aria-hidden="true" viewBox="0 0 24 30" width="20" height="26" fill="none" className="mt-0.5">
          <path d="M12 2 C 10 10, 14 16, 12 26 M5 19 C 8 22, 10 24, 12 27 C 14 23, 16 21, 19 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </section>
  );
}
