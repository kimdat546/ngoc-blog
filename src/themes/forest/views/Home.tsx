import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";
import { Char, Signature, TitleCat } from "../components/ui";
import { Dab, Note, PlateSpread, SpreadHead, SwatchSheet } from "../components/plates";
import { WindyHillScene, WisteriaScene } from "../components/Scenes";
import { SCENE_COLOURS } from "../components/palette";

/* The homepage below the hero, as pages of Ngọc's sketchbook:
   new plates laid out on the paper → the windy hill and the colour test sheet
   (categories) → the character sheet under the wisteria (about) → night meadow. */

export function LatestPosts({ posts }: { posts: PostSummary[] }) {
  return (
    <section id="blog" className="relative scroll-mt-20 pb-28 pt-14 sm:pt-20" aria-labelledby="latest-title">
      <div className="container mx-auto max-w-6xl px-5 sm:px-6">
        <SpreadHead
          kicker="sổ tranh · những trang mới vẽ"
          title="Bài mới"
          id="latest-title"
          aside={<p className="font-hand mb-3 text-lg text-page-muted">tr. 01 – {String(posts.length).padStart(2, "0")}</p>}
        />

        {posts.length === 0 ? (
          <p className="mt-16 text-center font-hand text-2xl text-page-accent">Khu rừng đang yên ắng ^^ Ngọc đang vẽ dở, bạn ghé lại sau nha.</p>
        ) : (
          <div className="mt-16 sm:mt-20">
            <PlateSpread posts={posts} first={<TitleCat width={92} className="-top-[62px] left-[12%] z-10" />} />
          </div>
        )}

        <div className="relative mt-20 flex items-end justify-end gap-3 sm:mt-24">
          <Note arrow="right" className="relative! mb-3 hidden sm:inline-flex">
            còn nhiều trang nữa
          </Note>
          <Link href="/posts" className="btn-forest">
            Lật xem cả cuốn <span aria-hidden="true">→</span>
          </Link>
          <Char name="spirit" width={34} className="fr-extra relative! mb-1" />
        </div>
      </div>
    </section>
  );
}

export function CategoriesScene({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const list = categories
    .filter((c) => c.slug)
    .sort((a, b) => (a.parentId ? 1 : 0) - (b.parentId ? 1 : 0) || (a.menuOrder ?? 99) - (b.menuOrder ?? 99));
  if (list.length === 0) return null;
  return (
    <section className="defer-render relative pb-28" aria-labelledby="cats-title">
      <WindyHillScene />
      <div className="container mx-auto mt-16 grid max-w-6xl gap-12 px-5 sm:px-6 lg:mt-20 lg:grid-cols-[19rem_1fr] lg:gap-16">
        <div>
          <p className="font-hand text-xl text-page-accent">bảng thử màu</p>
          <h2 id="cats-title" className="text-page text-[2.3rem] font-medium leading-[1.05] tracking-tight sm:text-5xl">
            Những ngăn chuyện
          </h2>
          <span className="vine-rule mt-2 block w-56" aria-hidden="true" />
          <p className="text-page-muted mt-5 text-[1.05rem] leading-relaxed">
            Mỗi ngăn chuyện mình pha một màu, nhặt từ chính bức tranh khu rừng: xanh matcha, tím trăng, hồng đào… Như những lá cờ gửi lời theo gió,
            chọn một màu rồi đi chậm thôi nha.
          </p>
          <p className="mt-5 font-hand text-lg text-page-muted" aria-hidden="true">
            — giấy Arches 300gsm, cọ số 6 ^^
          </p>
        </div>
        <SwatchSheet items={list.map((c) => ({ id: c.id, slug: c.slug, name: c.name, count: counts[c.slug] }))} />
      </div>
    </section>
  );
}

const LOVES = ["trăng & sao", "hoa tử đằng", "gió & cờ Lungta", "matcha latte", "Đà Lạt"];

/** Ngọc drawn as a character study, with pencilled notes and her colours. */
export function CharacterSheet({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-[25rem] ${className}`} aria-hidden="true">
      <Dab color="#e9d5f3" seed={4} className="absolute inset-[8%_4%_14%_6%] opacity-80" />
      <div className="relative px-[16%] pt-6">
        <Char name="girl" width={260} className="fr-breathe relative! mx-auto w-full! max-w-[260px]" />
      </div>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 420" preserveAspectRatio="none" fill="none">
        <path className="cs-line" d="M120 86 C 90 80, 60 70, 34 58" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path className="cs-line" d="M268 232 C 300 230, 330 222, 362 206" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path className="cs-line" d="M150 300 C 110 314, 70 322, 36 330" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="cs-label absolute left-0 top-[6%]">tóc nâu đỏ, cài hoa</span>
      <span className="cs-label absolute right-0 top-[44%]">sổ vẽ không rời tay</span>
      <span className="cs-label absolute bottom-[16%] left-0">váy hoa đào</span>
      <ul className="mt-2 flex justify-center gap-3">
        {SCENE_COLOURS.map((c, i) => (
          <li key={c.name} className="flex flex-col items-center">
            <Dab color={c.paint} seed={i + 1} className="h-6 w-8" />
          </li>
        ))}
      </ul>
      <p className="cs-label mt-1 text-center">bảng màu nhân vật</p>
    </div>
  );
}

export function AboutScene() {
  return (
    <section id="about" className="defer-render relative scroll-mt-20 pb-24" aria-labelledby="about-title">
      <WisteriaScene />
      <div className="container mx-auto mt-16 grid max-w-6xl items-center gap-12 px-5 sm:px-6 lg:mt-20 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <CharacterSheet />
        <div className="relative">
          <p className="font-hand text-xl text-page-accent">trang ký họa nhân vật</p>
          <h2 id="about-title" className="text-page text-[2.3rem] font-medium leading-[1.05] tracking-tight sm:text-5xl">
            Chào bạn, mình là Ngọc
          </h2>
          <span className="vine-rule mt-2 block w-56" aria-hidden="true" />
          <p className="font-hand mt-6 text-[1.3rem] leading-snug text-page-accent">
            Nơi mình ghi lại gió, trăng, hoa tử đằng, những chuyến đi và những ngày học cách thương lấy chính mình. Cứ từ từ thôi, rồi sẽ tới mà.
          </p>
          <p className="text-page mt-4 text-[1.08rem] leading-8">
            Một cô gái chậm rãi, hơi ngố và hay cười. Mình thích ngắm trăng sao, mê hoa tử đằng, nhớ những lá cờ Lungta bay trong gió, và hay tự
            thưởng cho mình một ly matcha latte. Khu rừng nhỏ này là nơi mình ngồi tâm tình với chính mình, và với bạn nữa.
          </p>
          <p className="text-page mt-3 text-[1.08rem] leading-8">Câu mình hay nói nhất: “từ từ rồi sẽ được mà” ^^</p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2" aria-label="Những thứ mình thương">
            {LOVES.map((l, i) => (
              <li key={l} className="text-page flex items-center gap-2 font-hand text-[1.15rem]">
                <Dab color={SCENE_COLOURS[(i + 3) % SCENE_COLOURS.length].paint} seed={i} className="h-3.5 w-4.5" />
                {l}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
            <Signature />
            {SHOW_ABOUT_PAGE && (
              <Link href="/about" className="font-hand text-xl text-page-accent underline decoration-dashed underline-offset-4 hover:opacity-80">
                Đọc thêm về mình →
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
