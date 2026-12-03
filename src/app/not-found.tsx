import Link from "next/link";
import Footer from "@/components/Footer";
import { Note } from "@/components/artbook/Pencil";
import { swatchBg } from "@/components/artbook/edges";

export const metadata = { title: "Lạc đường rồi" };

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <main className="container mx-auto px-5 pb-10 pt-32 sm:px-8 sm:pt-40">
        <div className="relative mx-auto max-w-xl text-center">
          <span className="swatch pointer-events-none absolute left-1/2 top-[-1.5rem] h-40 w-72 -translate-x-1/2 opacity-50" style={{ backgroundImage: swatchBg("#a98ad8", 17) }} aria-hidden="true" />
          <p className="display relative text-[5.5rem] leading-none text-page-accent">404</p>
          <h1 className="display relative mt-6 text-[2.3rem] leading-tight">Trang này đi lạc trong rừng rồi :(</h1>
          <p className="mt-4 text-lg leading-relaxed text-page">
            Có thể bài viết đã đổi chỗ, hoặc gió thổi bay mất trang giấy. Không sao đâu, mình cùng quay lại lối mòn nha ^^
          </p>
          <picture>
            <source type="image/avif" srcSet="/images/hero/spirit-100.avif" />
            <img src="/images/hero/spirit-100.webp" alt="" width={50} height={91} className="mx-auto mt-10 h-auto w-[50px]" />
          </picture>
          <Note className="mt-2 text-[1rem]">Lặng đứng đây chờ bạn nè</Note>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
            <Link href="/" className="btn-forest">Về trang chủ</Link>
            <Link href="/posts" className="note text-xl text-page-accent underline decoration-1 underline-offset-4">xem cả cuốn sách</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
