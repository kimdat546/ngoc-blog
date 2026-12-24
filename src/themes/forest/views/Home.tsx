import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";
import { Char } from "../components/ui";
import { CategoryList, Dab, Note, PostSpread, SpreadHead } from "../components/plates";
import { MeadowScene, WisteriaScene } from "../components/Scenes";

/* The homepage below the hero, one clear block per section on alternating light grounds:
   newest posts, the flower meadow and the categories, the wisteria and the short about. */

export function LatestPosts({ posts }: { posts: PostSummary[] }) {
  return (
    <section id="blog" className="fr-sec-cream relative scroll-mt-20 pb-24 pt-14 sm:pt-20" aria-labelledby="latest-title">
      <div className="container mx-auto max-w-6xl px-5 sm:px-6">
        <SpreadHead title="Bài mới" id="latest-title" />

        {posts.length === 0 ? (
          <p className="mt-16 text-center text-xl text-page-accent">Khu rừng đang yên ắng ^^ Ngọc đang vẽ dở, bạn ghé lại sau nha.</p>
        ) : (
          <div className="mt-10 sm:mt-12">
            <PostSpread posts={posts} />
          </div>
        )}

        <div className="relative mt-14 flex items-end justify-end gap-3 sm:mt-16">
          <Note arrow="right" className="relative! mb-3 max-sm:hidden!">
            còn nhiều trang nữa
          </Note>
          <Link href="/posts" className="btn-forest">
            Lật xem cả cuốn <span aria-hidden="true">→</span>
          </Link>
          <Char name="spirit" width={34} className="relative! mb-1" />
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
    <section className="fr-sec-warm defer-render relative pb-24" aria-labelledby="cats-title">
      <MeadowScene />
      <div className="container mx-auto mt-16 grid max-w-6xl gap-12 px-5 sm:px-6 lg:mt-20 lg:grid-cols-[19rem_1fr] lg:gap-16">
        <div>
          <h2 id="cats-title" className="text-page text-[2.3rem] font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            Những ngăn chuyện
          </h2>
          <span className="vine-rule mt-2 block w-56" aria-hidden="true" />
          <p className="text-page-muted mt-5 text-[1.05rem] leading-relaxed">
            Mỗi ngăn chuyện là một góc nhỏ trong khu rừng: bụi dương xỉ, chùm tử đằng, bầu trời sao… Chọn một góc rồi đi chậm thôi nha.
          </p>
        </div>
        <CategoryList items={list.map((c) => ({ id: c.id, slug: c.slug, name: c.name, count: counts[c.slug] }))} />
      </div>
    </section>
  );
}

const LOVES = [
  { name: "trăng & sao", paint: "#e9c46a" },
  { name: "hoa tử đằng", paint: "#a98bd0" },
  { name: "gió & cờ Lungta", paint: "#7fb0cf" },
  { name: "matcha latte", paint: "#87a96b" },
  { name: "Đà Lạt", paint: "#eba08a" },
];

/** Ngọc drawn as a character study, with pencilled notes. */
export function CharacterSheet({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-[25rem] ${className}`} aria-hidden="true">
      <Dab color="#e9d5f3" seed={4} className="absolute inset-[8%_4%_14%_6%] opacity-80" />
      <div className="relative px-[16%] pt-6">
        <Char name="girl" width={260} className="fr-breathe relative! mx-auto w-full! max-w-[260px]" />
      </div>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 420" preserveAspectRatio="none" fill="none">
        <path className="cs-line" d="M120 86 C 90 80, 60 70, 34 58" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path className="cs-line" d="M44 158 C 62 178, 90 190, 128 194" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path className="cs-line" d="M150 300 C 110 314, 70 322, 36 330" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="cs-label absolute left-0 top-[6%]">tóc nâu đỏ, cài hoa</span>
      <span className="cs-label absolute left-0 top-[31%]">sổ vẽ không rời tay</span>
      <span className="cs-label absolute bottom-[16%] left-0">váy hoa đào</span>
    </div>
  );
}

export function AboutScene() {
  return (
    <section id="about" className="fr-sec-cream-top defer-render relative scroll-mt-20 pb-24" aria-labelledby="about-title">
      <WisteriaScene />
      <div className="container mx-auto mt-16 grid max-w-6xl items-center gap-12 px-5 sm:px-6 lg:mt-20 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <CharacterSheet />
        <div className="relative">
          <h2 id="about-title" className="text-page text-[2.3rem] font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            Chào bạn, mình là Ngọc
          </h2>
          <span className="vine-rule mt-2 block w-56" aria-hidden="true" />
          <p className="text-page mt-6 text-[1.2rem] italic leading-relaxed">
            Nơi mình ghi lại gió, trăng, hoa tử đằng, những chuyến đi và những ngày học cách thương lấy chính mình. Cứ từ từ thôi, rồi sẽ tới mà.
          </p>
          <p className="text-page mt-4 text-[1.08rem] leading-8">
            Một cô gái chậm rãi, hơi ngố và hay cười. Mình thích ngắm trăng sao, mê hoa tử đằng, nhớ những lá cờ Lungta bay trong gió, và hay tự
            thưởng cho mình một ly matcha latte. Khu rừng nhỏ này là nơi mình ngồi tâm tình với chính mình, và với bạn nữa.
          </p>
          <p className="text-page mt-3 text-[1.08rem] leading-8">Câu mình hay nói nhất: “từ từ rồi sẽ được mà” ^^</p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2" aria-label="Những thứ mình thương">
            {LOVES.map((l, i) => (
              <li key={l.name} className="text-page flex items-center gap-2 text-[1.05rem]">
                <Dab color={l.paint} seed={i} className="h-3.5 w-4.5" />
                {l.name}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
            {SHOW_ABOUT_PAGE && (
              <Link href="/about" className="fr-more text-lg">
                Đọc thêm về mình →
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
