import Link from "next/link";
import Companion from "./notebook/Companion";
import Signature from "./notebook/Signature";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";

// About — version A: short, inside the homepage. (Version B is the /about page.)
export default function About() {
  return (
    <section id="about" className="defer-render relative scroll-mt-20 py-16 sm:py-20" aria-labelledby="about-title">
      <div className="container mx-auto px-5 sm:px-6">
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <figure className="sheet mx-auto w-full max-w-xs p-4 pb-3" style={{ ["--tilt" as string]: "-2deg" }}>
            <span className="washi washi-top" aria-hidden="true" />
            <div className="photo-frame">
              <div className="flex aspect-[4/5] items-end justify-center overflow-hidden bg-gradient-to-b from-[#cfe0ee] via-[#e9eadb] to-[#cfe0b9]">
                <img src="/images/hero/girl-440.webp" alt="Ngọc — cô gái ngồi dưới gốc tử đằng (tranh vẽ)" width={300} height={352} loading="lazy" decoding="async" className="w-[82%] translate-y-[6%]" />
              </div>
            </div>
            <figcaption className="pt-2 text-center font-hand text-lg text-[#4a4652]">Ngọc, dưới gốc tử đằng</figcaption>
          </figure>

          <div className="sheet sheet-ruled relative px-8 pb-8 pt-9 sm:px-12" style={{ ["--tilt" as string]: "0.6deg" }}>
            <span className="pin" aria-hidden="true" />
            <div className="pl-6">
              <p className="font-hand text-xl text-wisteria">về mình một chút</p>
              <h2 id="about-title" className="text-3xl font-semibold text-ink">Chào bạn, mình là Ngọc</h2>
              <p className="mt-4 text-[1.05rem] leading-8 text-ink">
                Một cô gái chậm rãi, hơi ngố và hay cười. Mình thích ngắm trăng sao, mê hoa tử đằng, nhớ những lá cờ Lungta bay trong gió,
                và hay tự thưởng cho mình một ly matcha latte. Cuốn nhật ký nhỏ này là nơi mình ngồi tâm tình với chính mình, và với bạn nữa.
              </p>
              <p className="mt-3 text-[1.05rem] leading-8 text-ink">Câu mình hay nói nhất: “từ từ rồi sẽ được mà” ^^</p>
              <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                <Signature />
                {SHOW_ABOUT_PAGE && (
                  <Link href="/about" className="font-hand text-xl text-grass underline decoration-dashed underline-offset-4 hover:text-wisteria">
                    Đọc thêm về mình →
                  </Link>
                )}
              </div>
            </div>
            <Companion name="cat" width={84} className="-right-4 -top-14 hidden sm:block" />
          </div>
        </div>
      </div>
    </section>
  );
}
