import Link from 'next/link';
import { NightMeadowStrip } from './artbook/Strips';
import { Note, Signature } from './artbook/Pencil';
import { ABOUT_HREF } from '@/lib/siteConfig';

// Last page of the artbook: a signed note on the paper, then the moonlit meadow.
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative pt-16">
      <div className="container mx-auto px-5 pb-12 sm:px-8">
        <div className="mx-auto grid max-w-4xl gap-10 sm:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="display text-[1.7rem] leading-snug">Cảm ơn bạn đã ghé khu rừng nhỏ này.</p>
            <p className="mt-2 text-lg text-page-muted">Cứ đi chậm thôi nha, từ từ rồi sẽ tới mà ^^</p>
            <Signature className="mt-5" />
          </div>
          <nav aria-label="Liên kết cuối trang">
            <Note className="text-xl">mục lục</Note>
            <ul className="mt-2 space-y-1.5 text-[1.05rem] text-page">
              <li><Link href="/" className="hover:text-page-accent">Trang chủ</Link></li>
              <li><Link href="/posts" className="hover:text-page-accent">Tất cả bài viết</Link></li>
              <li><Link href={ABOUT_HREF} className="hover:text-page-accent">Về mình</Link></li>
              <li><a href="/sitemap.xml" className="hover:text-page-accent">Sơ đồ trang</a></li>
            </ul>
          </nav>
        </div>
      </div>
      <NightMeadowStrip />
      <p className="note py-6 text-center text-[1rem]">© {year} My Forest Blog · vẽ bằng tình thương, gió và trăng</p>
    </footer>
  );
}
