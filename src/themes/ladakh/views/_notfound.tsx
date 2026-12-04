import Link from "next/link";
import Footer from "@/themes/ladakh/components/Footer";
import Companion from "@/themes/ladakh/components/Companion";

export const metadata = { title: "Lạc đường rồi" };

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <main className="container mx-auto px-5 pb-16 pt-32 sm:px-6">
        <div className="sheet sheet-ruled relative mx-auto max-w-xl px-8 pb-10 pt-12 text-center sm:px-12" style={{ ["--tilt" as string]: "-0.8deg" }}>
          <span className="washi washi-top" aria-hidden="true" />
          <p className="font-hand text-6xl text-wisteria">404</p>
          <h1 className="mt-2 text-3xl font-semibold text-ink">Trang này lạc mất trên đường rồi :(</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink">
            Có thể bài viết đã đổi chỗ, hoặc gió thổi bay mất trang giấy. Không sao đâu, mình cùng quay lại lối mòn nha ^^
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-forest">Về trang chủ</Link>
            <Link href="/posts" className="inline-flex items-center px-5 py-3 font-hand text-xl text-grass underline decoration-dashed underline-offset-4">Xem tất cả bài viết</Link>
          </div>
          <Companion name="dragon" width={170} motion="drift" className="-bottom-12 -right-10" />
          <Companion name="spirit" width={40} className="-left-6 -top-10" />
        </div>
      </main>
      <Footer />
    </div>
  );
}
