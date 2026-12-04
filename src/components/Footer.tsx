import Link from 'next/link';
import Companion from './notebook/Companion';
import Signature from './notebook/Signature';
import { Moon, Star } from './notebook/Doodles';
import { ABOUT_HREF } from '@/lib/siteConfig';

// Last page of the sketchbook: a signed note, the pup napping in the corner.
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="paper relative overflow-hidden pt-16 pb-10">
      <div className="container relative mx-auto px-5 sm:px-6">
        <div className="sheet sheet-ruled mx-auto max-w-3xl px-8 pb-10 pt-10 sm:px-14" style={{ ['--tilt' as string]: '0.4deg' }}>
          <span className="washi washi-corner" aria-hidden="true" />
          <span className="washi" style={{ top: '-0.6rem', right: '-1.2rem', transform: 'rotate(35deg)', width: '5rem', ['--tape' as string]: 'rgba(238,179,156,0.8)' }} aria-hidden="true" />
          <div className="grid gap-8 pl-6 sm:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="text-lg leading-relaxed text-ink">
                Cảm ơn bạn đã ghé cuốn nhật ký đường xa này. Cứ đi chậm thôi nha, từ từ rồi sẽ tới mà ^^
              </p>
              <Signature className="mt-5" />
            </div>
            <nav aria-label="Liên kết cuối trang" className="text-ink">
              <p className="font-hand text-xl text-wisteria">Lật trang</p>
              <ul className="mt-1 space-y-1">
                <li><Link href="/" className="hover:text-wisteria">Trang chủ</Link></li>
                <li><Link href="/posts" className="hover:text-wisteria">Tất cả bài viết</Link></li>
                <li><Link href={ABOUT_HREF} className="hover:text-wisteria">Về mình</Link></li>
                <li><a href="/sitemap.xml" className="hover:text-wisteria">Sơ đồ trang</a></li>
              </ul>
            </nav>
          </div>
        </div>
        <Companion name="pup" width={110} motion="breathe" className="bottom-[-0.6rem] right-[4%] hidden sm:block" />
        <div className="text-page-muted mt-10 flex items-center justify-center gap-2 text-sm">
          <Moon className="twinkle size-4" />
          <span>© {year} My Forest Blog · vẽ bằng tình thương, gió và trăng</span>
          <Star className="twinkle size-4" style={{ animationDelay: '-2s' }} />
        </div>
      </div>
    </footer>
  );
}
