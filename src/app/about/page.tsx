import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import CharacterSheet from "@/components/artbook/CharacterSheet";
import { WindyHillStrip } from "@/components/artbook/Strips";
import { Note, PageTitle, PencilRule, Signature } from "@/components/artbook/Pencil";
import { swatchBg } from "@/components/artbook/edges";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";

// About — version B: the full character-sheet page. Toggle with NEXT_PUBLIC_ABOUT_MODE (see src/lib/siteConfig.ts).
export const metadata: Metadata = {
  title: "Về mình",
  description: "Đôi dòng về Ngọc và khu rừng nhỏ My Forest Blog: chậm rãi, dịu dàng, yêu trăng sao, tử đằng, gió và matcha.",
  alternates: { canonical: "/about" },
};

const FRIENDS = [
  { file: "pup", w: 200, h: 171, name: "Bé cún mây", note: "bông xù, đeo nơ cỏ ba lá, đi đâu cũng theo" },
  { file: "cat-closed", w: 200, h: 175, name: "Mèo mực", note: "ngủ trên cành tử đằng, đêm mới chịu dậy" },
  { file: "spirit", w: 100, h: 182, name: "Lặng", note: "linh hồn nhỏ của rừng, chỉ ngồi im… hiện diện" },
  { file: "dragon", w: 480, h: 125, name: "Rồng ngố", note: "bay ngang trời cho vui, hông có hù ai đâu" },
];

const LOVES = [
  { paint: "#f1e3b8", title: "Trăng & sao", text: "Mình mê ánh trăng, thích ngồi đếm sao. Bầu trời đêm là nơi lòng mình nhẹ nhất." },
  { paint: "#a98ad8", title: "Hoa tử đằng", text: "Loài hoa của tình yêu bền bỉ. Mình tập vẽ nó mãi, rồi một ngày cũng vẽ được ^^" },
  { paint: "#4f82b8", title: "Gió & cờ Lungta", text: "Những lá cờ năm màu gửi lời nguyện cầu theo gió. Gió thổi là mình lại nhớ." },
  { paint: "#93ae5c", title: "Ly matcha", text: "Một ly matcha (hoặc Thiết Quan Âm latte) cho buổi chiều tự hẹn hò với chính mình." },
  { paint: "#9bb19a", title: "Đà Lạt", text: "Thông, sương, gió lạnh. Ước mơ nhỏ: một căn nhà ở đó, trồng tử đằng leo từ từ." },
];

export default function AboutPage() {
  if (!SHOW_ABOUT_PAGE) notFound();
  return (
    <div className="min-h-screen">
      <main className="pt-28 sm:pt-36">
        <div className="container mx-auto px-5 sm:px-8">
          <div className="mx-auto grid max-w-6xl items-start gap-14 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="md:sticky md:top-28">
              <CharacterSheet big />
            </div>
            <article className="reading max-w-xl">
              <PageTitle as="h1" kicker="trang ký hoạ nhân vật">
                Về mình
              </PageTitle>
              <p className="mt-8">
                Chào bạn, mình là Ngọc. Mình là kiểu người đi chậm: nói chậm, nghĩ chậm, lớn lên cũng chậm. Câu cửa miệng của mình là “từ từ
                rồi sẽ được mà”. Có lúc mình cũng muốn mạnh mẽ, dữ dằn lên một chút, mà thử hoài không được, vì đó đâu phải là mình =))
              </p>
              <p className="mt-4">
                My Forest Blog là khu rừng nhỏ mình tự trồng. Ở đây mình kể chuyện những chuyến đi xa, những buổi chiều bình thường, những
                điều mình học được trên hành trình chữa lành và thương lấy chính mình. Không cần hoàn hảo, chỉ cần thật.
              </p>
              <p className="mt-4">
                Mình thích vẽ (tranh vẫn chưa cứng tay lắm), từng mê múa, có kéo đàn một chút (thôi khỏi nói 🤣). Mỗi tuần mình cố dành ra một
                ngày để tự hẹn hò với chính mình: đi xe buýt, ngồi quán quen, nhấm nháp ly trà và nhìn mây.
              </p>
              <p className="mt-4">
                Nếu bạn đang mệt, cứ ngồi lại đây một chút nha. Khu rừng này không vội, gió vẫn thổi, trăng vẫn lên, và mọi thứ rồi sẽ ổn.
              </p>
              <PencilRule className="mt-10 h-2 w-40" />
              <Signature className="mt-6" />
            </article>
          </div>

          <section className="mx-auto mt-28 max-w-6xl" aria-labelledby="friends-title" data-motion>
            <PageTitle kicker="ký hoạ phụ" id="friends-title">
              Bạn đồng hành
            </PageTitle>
            <ul className="mt-12 grid grid-cols-2 gap-x-8 gap-y-12 lg:grid-cols-4">
              {FRIENDS.map((f) => (
                <li key={f.name} className="flex flex-col">
                  <div className="flex h-36 items-end justify-center border-b gutter-rule pb-2">
                    <picture>
                      <source type="image/avif" srcSet={`/images/hero/${f.file}-${f.w}.avif`} />
                      <img src={`/images/hero/${f.file}-${f.w}.webp`} alt="" width={f.w} height={f.h} loading="lazy" decoding="async" className="ab-breathe max-h-32 w-auto max-w-full" />
                    </picture>
                  </div>
                  <h3 className="display mt-3 text-[1.45rem]">{f.name}</h3>
                  <Note className="text-[1.02rem]">{f.note}</Note>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-28">
          <WindyHillStrip />
        </div>

        <section className="container mx-auto mt-24 px-5 sm:px-8" aria-labelledby="loves-title">
          <div className="mx-auto max-w-5xl">
            <PageTitle kicker="quệt thử ra lề giấy" id="loves-title">
              Những thứ mình thương
            </PageTitle>
            <ul className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {LOVES.map((l, i) => (
                <li key={l.title} className="grid grid-cols-[4.5rem_1fr] items-start gap-4">
                  <span className="swatch mt-1 block h-12 w-[4.5rem]" style={{ backgroundImage: swatchBg(l.paint, 40 + i) }} aria-hidden="true" />
                  <div>
                    <h3 className="display text-[1.45rem] leading-tight">{l.title}</h3>
                    <p className="mt-1 leading-relaxed text-page-muted">{l.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-20 text-center">
              <p className="text-lg text-page">Muốn đọc tiếp chuyện của mình?</p>
              <Link href="/posts" className="btn-forest mt-4">
                Mở sách ra đọc nè <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
