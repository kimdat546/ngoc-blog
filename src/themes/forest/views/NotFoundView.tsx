import Link from "next/link";
import { Char } from "../components/ui";
import { Note } from "../components/plates";

// 404: a plate that was never painted — just the pencil outline, and the dragon flying off with the page.
export default function NotFoundView() {
  return (
    <main className="container mx-auto max-w-5xl overflow-x-clip px-5 pb-20 pt-32 sm:px-6 sm:pt-36">
      <div className="grid items-center gap-12 md:grid-cols-[1fr_1fr]">
        <div className="relative mx-auto aspect-[4/3] w-full max-w-md" aria-hidden="true">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 300" fill="none">
            <path className="cs-line" d="M18 22 C 120 16, 280 20, 384 18 M380 14 C 384 110, 382 200, 386 284 M390 280 C 280 284, 120 282, 14 286 M20 290 C 16 200, 18 100, 16 12" strokeWidth="1.2" strokeDasharray="5 6" />
            <path className="cs-line" d="M40 250 L 140 130 L 200 200 L 260 150 L 360 250" strokeWidth="1" opacity="0.6" />
            <circle className="cs-line" cx="300" cy="80" r="22" strokeWidth="1" opacity="0.6" />
          </svg>
          <span className="absolute left-5 top-6 font-hand text-[4.5rem] leading-none text-page-accent">404</span>
          <Char name="dragon" width={210} className="fr-extra -right-8 -top-14" />
          <Note arrow="down-left" className="-top-20 left-1/3">ơ, trang này chưa vẽ…</Note>
        </div>
        <div>
          <h1 className="text-page text-[2.2rem] font-medium leading-tight tracking-tight sm:text-[2.6rem]">Trang này đi lạc trong rừng rồi :(</h1>
          <p className="text-page mt-4 text-lg leading-relaxed">
            Có thể bài viết đã đổi chỗ, hoặc bé rồng ngố bay ngang làm gió thổi bay mất trang giấy. Không sao đâu, mình cùng quay lại lối mòn nha ^^
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href="/" className="btn-forest">Về trang chủ</Link>
            <Link href="/posts" className="font-hand text-xl text-page-accent underline decoration-dashed underline-offset-4">Lật xem cả cuốn</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
