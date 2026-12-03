import Link from "next/link";
import CharacterSheet from "./artbook/CharacterSheet";
import { Note, PageTitle, Signature } from "./artbook/Pencil";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";

// About — version A: the character-sheet page inside the homepage. (Version B is /about.)
export default function About() {
  return (
    <section id="about" className="defer-render relative scroll-mt-20 py-20 sm:py-28" aria-labelledby="about-title">
      <div className="container mx-auto px-5 sm:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <CharacterSheet />
          <div className="max-w-xl">
            <PageTitle kicker="trang ký hoạ nhân vật" id="about-title">
              Về mình
            </PageTitle>
            <p className="mt-6 text-[1.1rem] leading-8 text-page">
              Chào bạn, mình là Ngọc. Một cô gái chậm rãi, hơi ngố và hay cười. Mình thích ngắm trăng sao, mê hoa tử đằng, nhớ những lá
              cờ Lungta bay trong gió, và hay tự thưởng cho mình một ly matcha latte.
            </p>
            <p className="mt-4 text-[1.1rem] leading-8 text-page">
              Khu rừng nhỏ này là nơi mình ngồi tâm tình với chính mình, và với bạn nữa. Câu mình hay nói nhất: “từ từ rồi sẽ được mà” ^^
            </p>
            <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
              <Signature />
              {SHOW_ABOUT_PAGE && (
                <Link href="/about" className="group">
                  <Note className="text-xl text-page-accent">
                    xem cả trang ký hoạ <span className="inline-block transition-transform duration-700 group-hover:translate-x-1">→</span>
                  </Note>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
