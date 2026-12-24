'use client';

import { useRef, useState, type ReactNode } from 'react';

/** One painting per framing; `night` is optional (shown when html[data-tod=night]). */
interface Art { day: string; night?: string }
interface CloseUp { land: Art; port: Art; alt: string }

const CLOSE_UP: CloseUp = {
  land: { day: '/images/hero/closeup-land-day.webp', night: '/images/hero/closeup-land-night.webp' },
  port: { day: '/images/hero/closeup-port-day.webp', night: '/images/hero/closeup-port-night.webp' },
  alt: 'Ngọc cùng cún, mèo và bạn mặt gỗ dưới tán tử đằng',
};

const NAMES = ['Khu rừng', 'Cận cảnh'];

function Picture({ art, alt }: { art: CloseUp; alt: string }) {
  const one = (tod: 'day' | 'night') => (
    <picture className={art.land.night ? `hero-closeup-${tod}` : undefined}>
      <source media="(orientation: portrait)" srcSet={art.port[tod] ?? art.port.day} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art.land[tod] ?? art.land.day} alt={alt} loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover object-[75%_bottom] portrait:object-fill" />
    </picture>
  );
  return (
    <>
      {one('day')}
      {art.land.night && one('night')}
    </>
  );
}

/** The living scene, plus the close-up painting as a second slide (dots, arrow keys, swipe). */
export default function HeroSlides({ children, closeUp = CLOSE_UP }: { children: ReactNode; closeUp?: CloseUp | null }) {
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(false); // the second painting only loads once it is asked for
  const down = useRef<[number, number] | null>(null);
  if (!closeUp) return <>{children}</>;

  const go = (i: number) => {
    if (i === 1) setSeen(true);
    setAt(i);
  };
  return (
    <div
      className="absolute inset-0"
      role="group"
      aria-roledescription="slider"
      aria-label="Tranh đầu trang"
      onTouchStart={(e) => (down.current = [e.touches[0].clientX, e.touches[0].clientY])}
      onTouchEnd={(e) => {
        if (!down.current) return;
        const dx = e.changedTouches[0].clientX - down.current[0];
        const dy = e.changedTouches[0].clientY - down.current[1];
        down.current = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) go(dx < 0 ? 1 : 0);
      }}
    >
      {children}
      <div className={`absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none ${at === 1 ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden={at !== 1}>
        {seen && <Picture art={closeUp} alt={closeUp.alt} />}
      </div>
      <div
        className="absolute bottom-20 right-5 z-20 flex sm:bottom-16 sm:right-8"
        onKeyDown={(e) => {
          const i = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 0 : -1;
          if (i < 0) return;
          go(i);
          (e.currentTarget.children[i] as HTMLElement).focus();
        }}
      >
        {NAMES.map((n, i) => (
          <button key={n} type="button" aria-label={`Tranh ${i + 1}: ${n}`} aria-pressed={at === i} onClick={() => go(i)} className="grid size-11 place-items-center">
            <span className={`block h-3 rounded-full border border-cream shadow-[0_1px_4px_rgba(0,0,0,0.5)] transition-all ${at === i ? 'w-7 bg-[#e9c46a]' : 'w-3 bg-cream/60'}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
