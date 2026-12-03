import Link from "next/link";
import { WisteriaScene } from "../components/Scenes";
import { Char, type CharName, SectionTitle, Signature } from "../components/ui";
import { Dab, SpreadHead } from "../components/plates";
import { CharacterSheet } from "./Home";

// /about — version B: the full page, opening under the wisteria tree.
const FRIENDS: { char: CharName; w: number; name: string; text: string; bg: string }[] = [
  { char: "pup", w: 120, name: "Bé cún mây", text: "Bông xù như mây, đeo nơ cỏ ba lá, mình đi đâu là theo đó.", bg: "#bcd6ea" },
  { char: "cat", w: 130, name: "Bé mèo mực", text: "Ngủ trên cành tử đằng cả ngày, tối mới chịu mở mắt ra canh trăng.", bg: "#d6c6ee" },
  { char: "spirit", w: 52, name: "Lặng", text: "Linh hồn nhỏ của rừng. Hông nói gì, chỉ ngồi đó… hiện diện.", bg: "#cfe0b8" },
  { char: "dragon", w: 190, name: "Rồng ngố", text: "Bay ngang trời cho vui thôi, hông có hù ai đâu nha =))", bg: "#bfe0d6" },
];

const LOVES = [
  { e: "🌙", title: "Trăng & sao", text: "Mình mê ánh trăng, thích ngồi đếm sao. Bầu trời đêm là nơi lòng mình nhẹ nhất." },
  { e: "💜", title: "Hoa tử đằng", text: "Loài hoa của tình yêu bền bỉ. Mình tập vẽ nó mãi, rồi một ngày cũng vẽ được ^^" },
  { e: "🎏", title: "Gió & cờ Lungta", text: "Những lá cờ năm màu gửi lời nguyện cầu theo gió. Gió thổi là mình lại nhớ." },
  { e: "🍵", title: "Ly matcha", text: "Một ly matcha (hoặc Thiết Quan Âm latte) cho buổi chiều tự hẹn hò với chính mình." },
  { e: "🌲", title: "Đà Lạt", text: "Thông, sương, gió lạnh. Ước mơ nhỏ: một căn nhà ở đó, trồng tử đằng leo từ từ." },
];

export default function AboutPage() {
  return (
    <main className="pb-10 pt-[4.25rem]">
      <WisteriaScene />
      <div className="container relative z-10 mx-auto -mt-20 px-5 sm:-mt-28 sm:px-6">
        <article className="fr-panel mx-auto max-w-3xl px-7 pb-10 pt-9 sm:px-14">
          <div className="fr-reading text-ink">
            <SectionTitle as="h1" kicker="dưới gốc tử đằng" onPanel>
              Về mình
            </SectionTitle>
            <p className="mt-6">
              Chào bạn, mình là Ngọc. Mình là kiểu người đi chậm: nói chậm, nghĩ chậm, lớn lên cũng chậm. Câu cửa miệng của mình là “từ từ rồi sẽ
              được mà”. Có lúc mình cũng muốn mạnh mẽ, dữ dằn lên một chút, mà thử hoài không được, vì đó đâu phải là mình =))
            </p>
            <p className="mt-4">
              My Forest Blog là khu rừng nhỏ mình tự trồng. Ở đây mình kể chuyện những chuyến đi xa, những buổi chiều bình thường, những điều mình
              học được trên hành trình chữa lành và thương lấy chính mình. Không cần hoàn hảo, chỉ cần thật.
            </p>
            <p className="mt-4">
              Mình thích vẽ (tranh vẫn chưa cứng tay lắm), từng mê múa, có kéo đàn một chút (thôi khỏi nói 🤣). Mỗi tuần mình cố dành ra một ngày để
              tự hẹn hò với chính mình: đi xe buýt, ngồi quán quen, nhấm nháp ly trà và nhìn mây.
            </p>
            <p className="mt-4">Nếu bạn đang mệt, cứ ngồi lại đây một chút nha. Khu rừng này không vội, gió vẫn thổi, trăng vẫn lên, và mọi thứ rồi sẽ ổn.</p>
            <Signature className="mt-8" />
          </div>
        </article>
      </div>

      <section className="container mx-auto mt-24 max-w-6xl px-5 sm:px-6" aria-labelledby="friends-title">
        <SpreadHead kicker="trang ký họa · những người bạn trong rừng" title="Bạn đồng hành" id="friends-title" />
        <div className="mt-14 grid items-center gap-14 lg:grid-cols-[22rem_1fr]">
          <CharacterSheet />
          <ul className="grid gap-x-10 gap-y-12 sm:grid-cols-2" data-motion>
            {FRIENDS.map((f, i) => (
              <li key={f.name} className={i % 2 ? "sm:mt-10" : ""}>
                <div className="relative flex h-40 items-end justify-center" aria-hidden="true">
                  <Dab color={f.bg} seed={i + 2} className="absolute inset-x-[6%] bottom-0 top-[18%]" />
                  <Char name={f.char} width={f.w} className="fr-breathe relative! mb-3" />
                </div>
                <h3 className="text-page mt-4 text-[1.4rem] font-medium">{f.name}</h3>
                <p className="text-page-muted mt-1 leading-relaxed">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container mx-auto mt-24 max-w-6xl px-5 sm:px-6" aria-labelledby="loves-title">
        <SpreadHead kicker="nhặt dọc đường" title="Những thứ mình thương" id="loves-title" />
        <ul className="mt-12 grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {LOVES.map((l, i) => (
            <li key={l.title} className="flex gap-4">
              <span className="relative grid size-14 flex-none place-items-center" aria-hidden="true">
                <Dab color={["#f1e3b8", "#d6c6ee", "#bcd6ea", "#cfe0b8", "#bfd8c4"][i]} seed={i} className="absolute inset-0" />
                <span className="relative text-2xl">{l.e}</span>
              </span>
              <div>
                <h3 className="text-page font-hand text-2xl">{l.title}</h3>
                <p className="text-page-muted mt-1 leading-relaxed">{l.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-16 text-center">
          <p className="text-page text-lg">Muốn đọc tiếp chuyện của mình?</p>
          <Link href="/posts" className="btn-forest mt-4">
            Vào rừng đọc nè <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
