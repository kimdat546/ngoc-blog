import Link from 'next/link';
import KnitBand from '../home/KnitBand';
import Snowfall from '../home/Snowfall';
import { LaplandMark } from '../Logo';
import { Garland } from '../home/xmas';
import { Prop } from '../home/props';

export default function LaplandFooter() {
  return (
    <footer className="lp-footer">
      <KnitBand className="text-lingonberry/80" />
      <Garland dark className="lp-garland-footer" />
      <div className="lp-foot-sky" aria-hidden="true">
        <div className="lp-night-aurora"><i /><i /><i /></div>
        <span className="lp-holy-stars" />
      </div>
      <Snowfall n={24} />
      <div className="container mx-auto px-5 sm:px-6 pt-14 pb-4 relative z-[2]">
        <div className="lp-foot-grid">
          <div className="lp-foot-brand">
            <Link href="/" className="flex items-center gap-2.5">
              <LaplandMark className="w-11 h-11" mono />
              <span className="lp-brand text-white">My Forest Blog</span>
            </Link>
            <p className="mt-4 text-glacier/90 text-sm leading-relaxed max-w-xs">Một mùa Giáng sinh an lành ở khu rừng nhỏ, chuyện nhỏ, ảnh đẹp, trà nóng và những đêm tuyệt vời</p>
          </div>
          <div className="lp-foot-wish">
            {/* a pile of painted presents (the wishes wall right above already has the tree) */}
            <div className="lp-foot-treewrap lp-foot-gifts" aria-hidden="true">
              <span className="lp-foot-giftglow" />
              <Prop name="gift-blue" big className="is-1" />
              <Prop name="gift-stripe" big className="is-2" />
              <Prop name="gift-red" big className="is-3" />
              <Prop name="gift-gold" big className="is-4" />
              <Prop name="gift-green" big className="is-5" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/lapland/cat-closed-160.webp" alt="" aria-hidden="true" className="lp-footer-cat" loading="lazy" />
            </div>
            <p className="lp-foot-line">Chúc bạn một mùa Giáng sinh an lành và thật ấm áp.</p>
            <p className="lp-hand text-lantern/90 mt-2">Giáng sinh vui vẻ · Merry Christmas</p>
          </div>
          <nav aria-label="Liên kết chân trang" className="lp-foot-nav text-sm">
            <p className="lp-label text-lantern mb-3">Đi đâu tiếp</p>
            <ul className="space-y-2 text-glacier">
              <li><Link href="/" className="hover:text-white">Trang chủ</Link></li>
              <li><Link href="/posts" className="hover:text-white">Tất cả bài viết</Link></li>
              <li><Link href="/#about" className="hover:text-white">Về Ngọc</Link></li>
              <li><Link href="/#wishes" className="hover:text-white">Gửi lời chúc</Link></li>
            </ul>
          </nav>
        </div>
      </div>
      <div className="lp-foot-ground" aria-hidden="true">
        <svg className="lp-foot-drift" viewBox="0 0 1440 90" preserveAspectRatio="none">
          <path d="M0 40 Q180 8 380 34 T780 30 T1160 36 T1440 24 V90 H0z" fill="#c9dbe9" />
          <path d="M0 58 Q240 30 520 52 T1040 50 T1440 44 V90 H0z" fill="#eef4f8" />
        </svg>
      </div>
      <p className="lp-foot-copy">© {new Date().getFullYear()} My Forest Blog · Giáng sinh an lành</p>
    </footer>
  );
}
