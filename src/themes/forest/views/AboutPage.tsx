import Link from "next/link";
import { WisteriaScene } from "../components/Scenes";
import { Char, type CharName, SectionTitle, Signature } from "../components/ui";

// /about — version B: the full page, opening under the wisteria tree.
const FRIENDS: { char: CharName; w: number; name: string; text: string; bg: string }[] = [
  { char: "pup", w: 120, name: "Bé cún mây", text: "Bông xù như mây, đeo nơ cỏ ba lá, mình đi đâu là theo đó.", bg: "linear-gradient(170deg,#dbe9f3,#f3efe2)" },
  { char: "cat", w: 130, name: "Bé mèo mực", text: "Ngủ trên cành tử đằng cả ngày, tối mới chịu mở mắt ra canh trăng.", bg: "linear-gradient(170deg,#e6dcf3,#f3efe2)" },
  { char: "spirit", w: 52, name: "Lặng", text: "Linh hồn nhỏ của rừng. Hông nói gì, chỉ ngồi đó… hiện diện.", bg: "linear-gradient(170deg,#e3ecd6,#f3efe2)" },
  { char: "dragon", w: 190, name: "Rồng ngố", text: "Bay ngang trời cho vui thôi, hông có hù ai đâu nha =))", bg: "linear-gradient(170deg,#d7ece6,#f3efe2)" },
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
        <SectionTitle kicker="những người bạn trong rừng" id="friends-title">
          Bạn đồng hành
        </SectionTitle>
        <ul className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-4" data-motion>
          {FRIENDS.map((f) => (
            <li key={f.name} className="fr-card">
              <div className="fr-frame">
                <div className="fr-art flex aspect-[4/3] items-center justify-center" style={{ background: f.bg }}>
                  <Char name={f.char} width={f.w} className="fr-breathe relative!" />
                </div>
              </div>
              <h3 className="mt-4 px-2 text-xl font-semibold text-ink">{f.name}</h3>
              <p className="mt-1 px-2 leading-relaxed text-[#4a4652]">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container mx-auto mt-24 max-w-6xl px-5 sm:px-6" aria-labelledby="loves-title">
        <SectionTitle kicker="nhặt dọc đường" id="loves-title">
          Những thứ mình thương
        </SectionTitle>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {LOVES.map((l) => (
            <li key={l.title} className="fr-card px-5! pt-6! text-center">
              <span className="text-4xl" aria-hidden="true">{l.e}</span>
              <h3 className="mt-2 font-hand text-2xl text-ink">{l.title}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-[#4a4652]">{l.text}</p>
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
