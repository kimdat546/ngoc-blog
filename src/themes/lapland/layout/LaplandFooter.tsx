import Link from 'next/link';
import KnitBand from '../home/KnitBand';
import { LaplandMark } from '../Logo';
import { Garland, Village } from '../home/xmas';

export default function LaplandFooter() {
  return (
    <footer className="lp-footer">
      <KnitBand className="text-lingonberry/80" />
      <Garland dark className="lp-garland-footer" />
      <div className="lp-footer-aurora" aria-hidden="true" />
      <div className="container mx-auto px-5 sm:px-6 py-12 grid gap-10 md:grid-cols-3">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <LaplandMark className="w-11 h-11" mono />
            <span className="lp-brand text-white">My Forest Blog</span>
          </Link>
          <p className="mt-4 text-glacier/90 text-sm leading-relaxed max-w-xs">Mùa Giáng sinh ở căn nhà gỗ nhỏ: chuyện nhỏ, ảnh đẹp và những đêm tuyết rơi.</p>
        </div>
        <nav aria-label="Liên kết chân trang" className="text-sm">
          <p className="lp-label text-aurora mb-3">Đi đâu tiếp</p>
          <ul className="space-y-2 text-glacier">
            <li><Link href="/" className="hover:text-white">Trang chủ</Link></li>
            <li><Link href="/posts" className="hover:text-white">Tất cả bài viết</Link></li>
            <li><Link href="/#about" className="hover:text-white">Về Ngọc</Link></li>
            <li><Link href="/#contact" className="hover:text-white">Hộp thư</Link></li>
          </ul>
        </nav>
        <div className="relative">
          <p className="lp-title text-2xl text-white leading-snug">Chúc bạn một mùa Giáng sinh an lành và thật ấm áp.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/lapland/cat-closed-160.webp" alt="" aria-hidden="true" className="lp-footer-cat" loading="lazy" />
        </div>
      </div>
      <div className="lp-village-wrap">
        <Village className="lp-village" />
        <p className="lp-village-copy">© {new Date().getFullYear()} My Forest Blog · Giáng sinh an lành</p>
      </div>
    </footer>
  );
}
