import Link from "next/link";
import { ABOUT_HREF } from "@/lib/siteConfig";
import { NightMeadowScene } from "../components/Scenes";

// End of every page: the meadow at the page's time of day, a goodbye in the sky,
// links + copyright together at the bottom.
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="fr-footer relative -mb-px">
      <NightMeadowScene>
        <div className="strip-content fr-on-night px-5 pt-[clamp(5.5rem,9vw,9rem)] text-center">
          <p className="text-2xl font-semibold sm:text-4xl">Cảm ơn bạn đã ghé khu rừng nhỏ này.</p>
        </div>
        <div className="strip-copy fr-on-night">
          <nav aria-label="Liên kết cuối trang">
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-[1.02rem]">
              <li><Link href="/">Trang chủ</Link></li>
              <li><Link href="/posts">Tất cả bài viết</Link></li>
              <li><Link href={ABOUT_HREF}>Về mình</Link></li>
              <li><a href="/sitemap.xml">Sơ đồ trang</a></li>
            </ul>
          </nav>
          <p className="mt-3 text-sm">© {year} My Forest Blog · vẽ bằng tình thương, gió và trăng</p>
        </div>
      </NightMeadowScene>
    </footer>
  );
}
