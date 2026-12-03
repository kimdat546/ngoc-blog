import Link from "next/link";
import { ABOUT_HREF } from "@/lib/siteConfig";
import { NightMeadowScene } from "../components/Scenes";
import { Signature } from "../components/ui";

// End of every page: the moonlit meadow, with the goodbye painted on the night sky.
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative mt-8">
      <NightMeadowScene>
        <div className="strip-content flex flex-col items-center px-5 pt-[clamp(4.5rem,7vw,7rem)] text-center fr-on-night">
          <p className="text-2xl font-semibold sm:text-3xl">Cảm ơn bạn đã ghé khu rừng nhỏ này.</p>
          <p className="mt-2 text-lg">Cứ đi chậm thôi nha, từ từ rồi sẽ tới mà ^^</p>
          <Signature light className="mt-4" />
          <nav aria-label="Liên kết cuối trang" className="mt-5">
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-[1.02rem]">
              <li><Link href="/">Trang chủ</Link></li>
              <li><Link href="/posts">Tất cả bài viết</Link></li>
              <li><Link href={ABOUT_HREF}>Về mình</Link></li>
              <li><a href="/sitemap.xml">Sơ đồ trang</a></li>
            </ul>
          </nav>
        </div>
      </NightMeadowScene>
      <p className="text-page-muted py-6 text-center text-sm">© {year} My Forest Blog · vẽ bằng tình thương, gió và trăng</p>
    </footer>
  );
}
