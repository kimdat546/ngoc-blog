'use client';

import { useEffect, useState } from 'react';
import { vnParts } from '@/lib/seasonalTheme';
import { Bow, Holly } from './xmas';

/** 24 small hand-drawn things, one per window (simple line icons). */
const ICONS: { d: string; note: string }[] = [
  { d: 'M7 9h9v7a4 4 0 0 1-4 4h-1a4 4 0 0 1-4-4zM16 11h2a2 2 0 0 1 0 4h-2M9 4c0 1.5 1 1.5 1 3M12 4c0 1.5 1 1.5 1 3', note: 'Một cốc ca cao nóng cho buổi sáng lạnh.' },
  { d: 'M12 3v18M4 7.5l16 9M4 16.5l16-9M9 4l3 2 3-2M9 20l3-2 3 2', note: 'Bông tuyết đầu tiên đậu trên khăn len.' },
  { d: 'M12 4a3 3 0 0 1 3 3 3 3 0 0 1-1 2l4 3-2 2-3-2v6h-2v-6l-3 2-2-2 4-3a3 3 0 0 1-1-2 3 3 0 0 1 3-3z', note: 'Bánh gừng hình người, hơi cháy một chút.' },
  { d: 'M8 20V9a4 4 0 0 1 8 0v11zM12 5V3M10 13h4', note: 'Thắp một ngọn nến bên cửa sổ.' },
  { d: 'M6 20h12M8 20l1-6h6l1 6M12 14V8M9 8c0-3 6-3 6 0', note: 'Đôi găng len đỏ phơi trên lò sưởi.' },
  { d: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8l5.5-.8z', note: 'Ngôi sao sáng nhất phía trên rừng thông.' },
  { d: 'M4 12h16v8H4zM12 12v8M4 12l2-4h12l2 4M10 8c-2-3 0-5 2-4 2-1 4 1 2 4', note: 'Một món quà nhỏ gói giấy kraft.' },
  { d: 'M12 3l6 9h-3l4 6H5l4-6H6zM12 18v3', note: 'Cây thông nhỏ trong chậu ở hiên nhà.' },
  { d: 'M5 14c3-6 11-6 14 0M3 18c4-8 14-8 18 0M8 10c2-3 6-3 8 0', note: 'Cực quang lấp ló sau rặng núi.' },
  { d: 'M5 20V11l7-6 7 6v9zM10 20v-5h4v5', note: 'Căn nhà gỗ phủ tuyết, cửa sổ vàng ấm.' },
  { d: 'M12 21a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM11 7h.01M13 7h.01', note: 'Người tuyết mũi cà rốt trước sân.' },
  { d: 'M6 5c2 0 3 2 3 4v6h6V9c0-2 1-4 3-4M6 19h12', note: 'Đôi tất len ấm treo cạnh giường.' },
];
const NOTES_24 = Array.from({ length: 24 }, (_, i) => ICONS[i % ICONS.length]);

/** "Lịch Mùa Vọng": 24 little cabin windows; past days and today are lit (Vietnam time). */
export default function AdventStrip() {
  const [today, setToday] = useState<{ m: number; d: number } | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const { m, d } = vnParts();
    setToday({ m, d });
  }, []);

  const day = today ? (today.m === 12 ? today.d : today.m === 1 ? 32 : 0) : 0;
  const left = 24 - day;
  const title = !today ? 'Lịch Mùa Vọng' : left > 0 ? `Còn ${left} ngày nữa là Giáng sinh` : 'Giáng sinh rồi!';

  return (
    <section className="lp-advent" aria-label="Lịch Mùa Vọng">
      <div className="container mx-auto px-5 sm:px-6 py-8">
        <div className="lp-advent-board">
        <svg viewBox="-20 -14 40 30" className="lp-advent-bow" aria-hidden="true"><Bow s={1} /></svg>
        <Holly className="lp-advent-holly" />
        <Holly className="lp-advent-holly is-right" flip />
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-4">
          <div>
            <p className="lp-label lp-gold">Lịch Mùa Vọng</p>
            <h2 className="lp-title text-2xl sm:text-3xl text-snowpaper">{title}</h2>
          </div>
          <p className="lp-hand text-lg text-[#f6dca0]">mỗi ngày mở một cánh cửa, bấm ô hôm nay nhé</p>
        </div>
        <ol className="lp-advent-row">
          {NOTES_24.map((it, i) => {
            const n = i + 1;
            const lit = n <= day;
            const isToday = n === day || (day > 24 && n === 24);
            return (
              <li key={n}>
                <button
                  type="button"
                  className={`lp-advent-win ${lit ? 'is-lit' : ''} ${isToday ? 'is-today' : ''}`}
                  disabled={!lit}
                  aria-label={lit ? `Ngày ${n}: mở cửa sổ` : `Ngày ${n}: chưa tới`}
                  aria-expanded={open === n}
                  onClick={() => setOpen(open === n ? null : n)}
                >
                  {lit && <svg viewBox="0 0 24 24" className="lp-advent-icon" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={it.d} /></svg>}
                  <span className="lp-advent-n">{n}</span>
                </button>
              </li>
            );
          })}
        </ol>
        {open && (
          <div className="lp-advent-pop" role="status">
            <svg viewBox="0 0 24 24" className="w-10 h-10 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={NOTES_24[open - 1].d} />
            </svg>
            <p><span className="lp-label">Ngày {open} tháng 12</span><br /><span className="lp-hand text-lg">{NOTES_24[open - 1].note}</span></p>
          </div>
        )}
        </div>
      </div>
    </section>
  );
}
