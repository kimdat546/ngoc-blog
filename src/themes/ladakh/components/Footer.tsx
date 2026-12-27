import Link from 'next/link';
import { ABOUT_HREF } from '@/lib/siteConfig';
import Candles from './Candles';

export default function Footer() {
  return (
    <footer className="lk-foot">
      <div className="lk-foot-art" aria-hidden="true">
        <img className="lk-foot-day" src="/images/hero-ladakh/valley-day.webp" alt="" loading="lazy" />
        <picture className="lk-foot-night">
          <source media="(max-width: 640px)" srcSet="/images/hero-ladakh/cave-phone.webp" />
          <img src="/images/hero-ladakh/cave-night.webp" alt="" loading="lazy" />
        </picture>
        <Candles scene="cave" />
      </div>
      <div className="lk-foot-body container mx-auto px-5 text-center sm:px-6">
        <p className="text-xl font-semibold leading-snug sm:text-2xl">Cảm ơn bạn đã ghé thăm cuốn nhật ký này.</p>
        <nav aria-label="Liên kết cuối trang" className="mt-4">
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-[0.95rem] sm:gap-x-6 sm:text-base">
            <li><Link href="/">Trang chủ</Link></li>
            <li><Link href="/posts">Tất cả bài viết</Link></li>
            <li><Link href={ABOUT_HREF}>Về mình</Link></li>
            <li><a href="/sitemap.xml">Sơ đồ trang</a></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
