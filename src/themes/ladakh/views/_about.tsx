import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/themes/ladakh/components/Footer";
import Companion from "@/themes/ladakh/components/Companion";
import Signature from "@/themes/ladakh/components/Signature";
import SectionTitle from "@/themes/ladakh/components/SectionTitle";
import { DOODLES, type DoodleName } from "@/themes/ladakh/components/Doodles";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";

// About — version B: a full page. Toggle with NEXT_PUBLIC_ABOUT_MODE (see src/lib/siteConfig.ts).
export const metadata: Metadata = {
  title: "Về mình",
  description: "Đôi dòng về Ngọc và cuốn nhật ký đường xa My Forest Blog: chậm rãi, dịu dàng, yêu trăng sao, tử đằng, gió và matcha.",
  alternates: { canonical: "/about" },
};

const LOVES: { doodle: DoodleName; title: string; text: string; tilt: number; tape: string }[] = [
  { doodle: "moon", title: "Trăng & sao", text: "Mình mê ánh trăng, thích ngồi đếm sao. Bầu trời đêm là nơi mình thấy lòng nhẹ nhất.", tilt: -1.5, tape: "rgba(150,180,225,0.75)" },
  { doodle: "wisteria", title: "Hoa tử đằng", text: "Loài hoa của tình yêu bền bỉ. Mình tập vẽ nó mãi, rồi một ngày cũng vẽ được ^^", tilt: 1, tape: "rgba(201,184,230,0.8)" },
  { doodle: "flag", title: "Cờ Lungta", text: "Những lá cờ năm màu gửi lời nguyện cầu theo gió. Mình hay nghĩ về chúng mỗi khi gió thổi.", tilt: -0.6, tape: "rgba(238,179,156,0.8)" },
  { doodle: "cup", title: "Ly matcha", text: "Một ly matcha (hoặc Thiết Quan Âm latte) cho buổi chiều tự hẹn hò với chính mình.", tilt: 1.4, tape: "rgba(170,205,150,0.75)" },
  { doodle: "leaf", title: "Đà Lạt", text: "Thông, sương, gió lạnh. Ước mơ nhỏ: một căn nhà ở đó, trồng tử đằng leo từ từ.", tilt: -1, tape: "rgba(240,210,120,0.75)" },
];

export default function AboutPage() {
  if (!SHOW_ABOUT_PAGE) notFound();
  return (
    <div className="min-h-screen">
      <main className="container mx-auto px-5 pb-10 pt-28 sm:px-6 sm:pt-32">
        <div className="mx-auto grid max-w-5xl items-start gap-12 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <figure className="sheet relative mx-auto w-full max-w-sm p-4 pb-3 md:sticky md:top-28" style={{ ["--tilt" as string]: "-2deg" }}>
            <span className="washi washi-corner" aria-hidden="true" />
            <div className="photo-frame">
              <div className="relative flex aspect-[4/5] items-end justify-center overflow-hidden bg-gradient-to-b from-[#bcd3ea] via-[#e6e6d8] to-[#c8ddb0]">
                <img src="/images/hero/girl-440.webp" alt="Ngọc — tranh vẽ cô gái ngồi trên đồi cỏ" width={340} height={398} className="w-[85%] translate-y-[5%]" />
              </div>
            </div>
            <figcaption className="pt-2 text-center font-hand text-xl text-[#4a4652]">Ngọc 🍀 — trốn trong bụi hoa</figcaption>
            <Companion name="pup" width={96} className="-bottom-6 -left-8" />
          </figure>

          <article className="sheet sheet-ruled relative px-8 pb-10 pt-10 sm:px-12" style={{ ["--tilt" as string]: "0.4deg" }}>
            <span className="washi washi-top" aria-hidden="true" />
            <div className="reading pl-6 text-ink">
              <p className="font-hand text-2xl text-wisteria">trang đầu của cuốn sổ</p>
              <h1 className="text-4xl font-semibold sm:text-5xl">Về mình</h1>
              <p className="mt-6">
                Chào bạn, mình là Ngọc. Mình là kiểu người đi chậm: nói chậm, nghĩ chậm, lớn lên cũng chậm. Câu cửa miệng của mình là
                “từ từ rồi sẽ được mà”. Có lúc mình cũng muốn mạnh mẽ, dữ dằn lên một chút, mà thử hoài không được, vì đó đâu phải là mình =))
              </p>
              <p className="mt-4">
                My Forest Blog là cuốn nhật ký đường xa mình tự viết. Ở đây mình kể chuyện những chuyến đi xa, những buổi chiều bình thường,
                những điều mình học được trên hành trình chữa lành và thương lấy chính mình. Không cần hoàn hảo, chỉ cần thật.
              </p>
              <p className="mt-4">
                Mình thích vẽ (tranh vẫn chưa cứng tay lắm), từng mê múa, có kéo đàn một chút (thôi khỏi nói 🤣). Mỗi tuần mình cố
                dành ra một ngày để tự hẹn hò với chính mình: đi xe buýt, ngồi quán quen, nhấm nháp ly trà và nhìn mây.
              </p>
              <p className="mt-4">
                Nếu bạn đang mệt, cứ ngồi lại đây một chút nha. Cuốn nhật ký này không vội, gió vẫn thổi, trăng vẫn lên, và mọi thứ rồi sẽ ổn.
              </p>
              <Signature className="mt-8" />
            </div>
            <Companion name="cat" width={80} className="-right-5 -top-14" />
          </article>
        </div>

        <section className="mx-auto mt-24 max-w-5xl" aria-labelledby="loves-title">
          <SectionTitle kicker="dán vào sổ" className="text-center">
            <span id="loves-title">Những thứ mình thương</span>
          </SectionTitle>
          <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
            {LOVES.map((l) => {
              const Icon = DOODLES[l.doodle];
              return (
                <li key={l.title} className="sheet px-5 pb-6 pt-7 text-center" style={{ ["--tilt" as string]: `${l.tilt}deg` }}>
                  <span className="washi washi-top" style={{ ["--tape" as string]: l.tape, width: "4.5rem" }} aria-hidden="true" />
                  <Icon className="mx-auto size-10 text-wisteria" />
                  <h3 className="mt-2 font-hand text-2xl text-ink">{l.title}</h3>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-[#4a4652]">{l.text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="relative mx-auto mt-20 max-w-xl text-center">
          <Companion name="spirit" width={44} className="-left-2 -top-6" motion="drift" />
          <p className="text-page text-lg">Muốn đọc tiếp chuyện của mình?</p>
          <Link href="/posts" className="btn-forest mt-4">Mở sổ ra đọc nè <span aria-hidden="true">→</span></Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
