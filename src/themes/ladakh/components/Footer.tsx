import Link from 'next/link';
import { ABOUT_HREF } from '@/lib/siteConfig';

// The trip goes on: snow range, ochre hills, a stupa and a golden tree, painted from the same
// layers as the hero (scripts/ladakh-footer.py). Day / night follow html[data-tod] like the hero.
const WIDTHS = [960, 1600, 2560];
const srcSet = (tod: string, ext: string) => WIDTHS.map((w) => `/images/hero-ladakh/footer-${tod}-${w}.${ext} ${w}w`).join(', ');

function Painting({ tod }: { tod: 'day' | 'night' }) {
  const sizes = '(max-width: 640px) 1390px, max(100vw, 1300px)';
  return (
    <picture className={`lk-foot-${tod}`}>
      <source type="image/avif" srcSet={srcSet(tod, 'avif')} sizes={sizes} />
      <img src={`/images/hero-ladakh/footer-${tod}-1600.webp`} srcSet={srcSet(tod, 'webp')} sizes={sizes} width={2752} height={1350} alt="" loading="lazy" decoding="async" draggable={false} />
    </picture>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();
  const link = 'underline-offset-4 hover:underline';
  return (
    <footer className="lk-foot">
      <div className="lk-foot-art" aria-hidden="true">
        <Painting tod="day" />
        <Painting tod="night" />
        <img className="lk-lamps" src="/images/hero-ladakh/butter-lamps.webp" alt="" loading="lazy" />
      </div>
      <div className="lk-foot-body container mx-auto px-5 sm:px-6">
        <div className="text-center">
          <p className="text-xl font-semibold leading-snug sm:text-2xl">Cảm ơn bạn đã ghé cuốn nhật ký đường xa này.</p>
          <p className="mt-2 text-base sm:text-lg">Cứ đi chậm thôi nha, từ từ rồi sẽ tới mà ^^</p>
          <nav aria-label="Liên kết cuối trang" className="mt-5">
            <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-[0.95rem] sm:gap-x-6 sm:text-base">
              <li><Link href="/" className={link}>Trang chủ</Link></li>
              <li><Link href="/posts" className={link}>Tất cả bài viết</Link></li>
              <li><Link href={ABOUT_HREF} className={link}>Về mình</Link></li>
              <li><a href="/sitemap.xml" className={link}>Sơ đồ trang</a></li>
            </ul>
          </nav>
        </div>
        <p className="lk-foot-copy text-center text-sm">© {year} My Forest Blog <span className="hidden sm:inline">· </span><span className="block sm:inline">vẽ bằng tình thương, gió và trăng</span></p>
      </div>
    </footer>
  );
}
