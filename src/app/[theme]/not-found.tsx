import Link from "next/link";
import { Footer, NotFoundView } from "@/themes/forest";
import LadakhNotFound from "@/themes/ladakh/views/NotFoundView";
import LaplandFooter from "@/themes/lapland/layout/LaplandFooter";

export const metadata = { title: "Lạc đường rồi" };

// not-found.tsx gets no route params, so all three variants are rendered and CSS
// (.t-only-* in globals.css, keyed on html[data-theme]) shows the active theme's one.
export default function NotFound() {
  return (
    <>
      <div className="t-only-forest min-h-screen">
        <NotFoundView />
        <Footer />
      </div>
      <div className="t-only-ladakh">
        <LadakhNotFound />
      </div>
      <div className="t-only-christmas">
        <main className="container mx-auto px-6 pb-24 pt-36 text-center">
          <p className="font-[family-name:var(--font-lp-script)] text-6xl text-lingonberry">404</p>
          <h1 className="mt-3 text-3xl text-fjord">Trang này lạc vào bão tuyết rồi</h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-ink">Có thể bài viết đã đổi chỗ. Mình cùng quay về căn nhà gỗ nha.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="lp-btn lp-btn-red">Về trang chủ</Link>
            <Link href="/posts" className="lp-btn">Tất cả bài viết</Link>
          </div>
        </main>
        <LaplandFooter />
      </div>
    </>
  );
}
