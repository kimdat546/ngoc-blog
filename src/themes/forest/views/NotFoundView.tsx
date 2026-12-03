import Link from "next/link";
import { Char } from "../components/ui";

export default function NotFoundView() {
  return (
    <main className="container mx-auto px-5 pb-16 pt-36 sm:px-6">
      <div className="fr-panel relative mx-auto max-w-xl px-8 pb-12 pt-12 text-center sm:px-12">
        <Char name="dragon" width={200} className="fr-extra -top-14 left-1/2 -translate-x-1/2" />
        <p className="mt-6 font-hand text-6xl text-wisteria">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Trang này đi lạc trong rừng rồi :(</h1>
        <p className="mt-4 text-lg leading-relaxed">
          Có thể bài viết đã đổi chỗ, hoặc bé rồng ngố bay ngang làm gió thổi bay mất trang giấy. Không sao đâu, mình cùng quay lại lối mòn nha ^^
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link href="/" className="btn-forest">Về trang chủ</Link>
          <Link href="/posts" className="font-hand text-xl text-grass underline decoration-dashed underline-offset-4">Xem tất cả bài viết</Link>
        </div>
        <Char name="spirit" width={40} className="fr-extra -bottom-6 left-6" />
      </div>
    </main>
  );
}
