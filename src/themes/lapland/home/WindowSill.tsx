'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { currentSky, skyLabel } from '../hero/daycycle';
import { Garland } from './xmas';
import { PaintedStockings } from './props';

const AT_HOME = [
  'nướng bánh quế',
  'đan dở chiếc khăn',
  'ngồi canh cực quang',
  'pha ca cao nóng',
  'xúc tuyết trước cửa',
  'đọc sách bên lò sưởi',
  'cho bé cún đi dạo trong tuyết',
  'treo thêm dây đèn ở hiên',
];

function Thermometer() {
  return (
    <svg viewBox="0 0 24 64" className="w-5 h-14 shrink-0" aria-hidden="true">
      <rect x="8" y="3" width="8" height="46" rx="4" fill="#fff" stroke="var(--lp-fjord)" strokeWidth="1.6" />
      <rect x="10.5" y="30" width="3" height="20" rx="1.5" fill="var(--lp-lingonberry)" />
      <circle cx="12" cy="54" r="7" fill="var(--lp-lingonberry)" stroke="var(--lp-fjord)" strokeWidth="1.6" />
      {[12, 20, 28, 36].map((y) => <path key={y} d={`M16 ${y} h3`} stroke="var(--lp-fjord)" strokeWidth="1.2" />)}
    </svg>
  );
}

/** "Bậu cửa sổ": thin wooden sill under the hero — outside temperature, Vietnam time, sky, today at home. */
export default function WindowSill() {
  const [now, setNow] = useState<{ time: string; sky: string; todo: string; temp: number } | null>(null);
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    const upd = () => {
      const t = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
      const s = currentSky();
      const tq = new URLSearchParams(window.location.search).get('t')?.match(/(\d{1,2}):(\d{2})$/);
      const day = Math.floor(Date.now() / 86_400_000);
      // colder at night, a little "random" per hour but stable on reload
      const temp = -Math.round(12 + s.night * 8 + ((day * 7 + Math.floor(s.hour)) % 5));
      setNow({ time: tq ? `${tq[1].padStart(2, '0')}:${tq[2]}` : t, sky: skyLabel(s), todo: AT_HOME[(day + Math.floor(s.hour / 6)) % AT_HOME.length], temp });
    };
    upd();
    const q0 = localStorage.getItem('lp-quiet') === '1';
    setQuiet(q0);
    document.documentElement.dataset.quiet = q0 ? '1' : '0';
    const id = window.setInterval(upd, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const toggleQuiet = () => {
    const q = !quiet;
    setQuiet(q);
    localStorage.setItem('lp-quiet', q ? '1' : '0');
    document.documentElement.dataset.quiet = q ? '1' : '0';
    if (q) window.dispatchEvent(new Event('lp-quiet'));
    else window.location.reload();
  };

  return (
    <section className="lp-sill" aria-label="Bậu cửa sổ">
      <Garland className="lp-garland-top" />
      <PaintedStockings className="lp-stockings" />
      <div className="container mx-auto px-5 sm:px-6 py-5 flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-8">
        <div className="flex items-center gap-4 min-w-0">
          <Thermometer />
          <div className="min-w-0">
            <p className="lp-label text-fjord/80">Ngoài trời {now ? `${now.temp}°C` : '−18°C'} · trong nhà ấm áp, đèn cây thông đã bật</p>
            <p className="lp-title text-xl sm:text-2xl text-fjord leading-tight">
              <span className="tabular-nums">{now?.time ?? '--:--'}</span> giờ Việt Nam · {now?.sky ?? 'Mặt trời chỉ ló một chút'}
            </p>
            <p className="lp-hand text-birch text-lg">Hôm nay ở nhà: {now?.todo ?? 'pha ca cao nóng'}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:ml-auto">
          <Link href="/posts" className="lp-btn lp-btn-red">Vào nhà đọc bài</Link>
          <a href="#about" className="lp-btn lp-btn-outline">Về Ngọc</a>
          <button type="button" onClick={toggleQuiet} className="lp-quiet-toggle" aria-pressed={quiet}>
            {quiet ? 'Bật tuyết' : 'Tắt tuyết'}
          </button>
        </div>
      </div>
    </section>
  );
}
