import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import type { Category } from "@/lib/categoryData";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";
import { Char, PostCard, SectionTitle, Signature, TitleCat } from "../components/ui";
import { WindyHillScene, WisteriaScene } from "../components/Scenes";
import { swatchFor } from "../components/palette";

/* The homepage below the hero: walking further into the same world.
   Bài mới on the meadow paper → the windy hill with the Lungta flags (categories)
   → under the wisteria tree (about) → the night meadow (footer). */

export function LatestPosts({ posts }: { posts: PostSummary[] }) {
  const [first, ...rest] = posts;
  return (
    <section id="blog" className="relative scroll-mt-20 pb-24 pt-14 sm:pt-16" aria-labelledby="latest-title">
      <div className="container mx-auto px-5 sm:px-6">
        <div className="mb-16 flex flex-wrap items-end justify-between gap-6">
          <div className="relative">
            <SectionTitle kicker="những trang mới nhất trong rừng" id="latest-title">
              Bài mới
            </SectionTitle>
          </div>
          <div className="flex items-end gap-3">
            <span className="fr-say mb-6 hidden sm:inline-block">lối này nè ^^</span>
            <Link href="/posts" className="btn-forest">
              Xem tất cả bài <span aria-hidden="true">→</span>
            </Link>
            <Char name="spirit" width={34} className="fr-extra relative! -ml-1 mb-1" />
          </div>
        </div>

        {!first ? (
          <div className="fr-panel mx-auto max-w-md p-8 text-center">
            <p className="font-hand text-2xl text-wisteria">Khu rừng đang yên ắng ^^</p>
            <p className="mt-2">Ngọc đang viết dở, bạn ghé lại sau chút nha.</p>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            <div className="relative sm:col-span-2 lg:col-span-3">
              {/* the cat naps on top of the newest story */}
              <TitleCat width={92} className="-top-[66px] left-10 z-10 sm:left-[22%]" />
              <PostCard post={first} featured />
            </div>
            {rest.map((p, i) => (
              // two columns on tablets: drop the third so no card sits alone
              <div key={p.id} className={i === 2 ? "sm:max-lg:hidden" : ""}>
                <PostCard post={p} />
              </div>
            ))}
          </div>
        )}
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
    <section className="defer-render relative pb-20" aria-labelledby="cats-title">
      <WindyHillScene />
      <div className="container relative z-10 mx-auto -mt-24 px-5 sm:-mt-32 sm:px-6">
        <div className="fr-panel mx-auto max-w-5xl px-6 pb-9 pt-8 sm:px-12">
          <SectionTitle kicker="gửi lời theo gió" id="cats-title" onPanel>
            Những ngăn chuyện
          </SectionTitle>
          <p className="mt-3 max-w-2xl leading-relaxed text-[#4a4652]">
            Người ta gửi lời nguyện cầu vào cờ Lungta để gió mang đi. Mỗi ngăn ở đây là một sợi dây cờ chuyện nhỏ của mình, chọn một ngăn rồi đi chậm thôi nha.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-2.5 gap-y-3">
            {list.map((c) => {
              const sw = swatchFor(c.slug);
              const n = counts[c.slug];
              return (
                <li key={c.id}>
                  <Link href={`/category/${c.slug}`} className="fr-pill text-[1.08rem]" style={{ ["--c" as string]: sw.paint, ["--ink" as string]: sw.ink }}>
                    {c.name}
                    {n ? <span className="text-[0.9rem]">· {n}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

const LOVES = ["🌙 trăng & sao", "💜 hoa tử đằng", "🎏 gió & cờ Lungta", "🍵 matcha latte", "🌲 Đà Lạt"];

export function AboutScene() {
  return (
    <section id="about" className="defer-render relative scroll-mt-20 pb-24" aria-labelledby="about-title">
      <WisteriaScene />
      <div className="container relative z-10 mx-auto -mt-20 px-5 sm:-mt-28 sm:px-6">
        <div className="fr-panel mx-auto max-w-3xl px-7 pb-9 pt-8 sm:px-12">
          <SectionTitle kicker="dưới gốc tử đằng" id="about-title" onPanel>
            Chào bạn, mình là Ngọc
          </SectionTitle>
          <p className="mt-5 text-[1.06rem] leading-8">
            Một cô gái chậm rãi, hơi ngố và hay cười. Mình thích ngắm trăng sao, mê hoa tử đằng, nhớ những lá cờ Lungta bay trong gió, và hay
            tự thưởng cho mình một ly matcha latte. Khu rừng nhỏ này là nơi mình ngồi tâm tình với chính mình, và với bạn nữa.
          </p>
          <p className="mt-3 text-[1.06rem] leading-8">Câu mình hay nói nhất: “từ từ rồi sẽ được mà” ^^</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Những thứ mình thương">
            {LOVES.map((l) => (
              <li key={l} className="rounded-full bg-[#efe6f7] px-3 py-1 font-hand text-[1.02rem] text-[#4a3a6a]">
                {l}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
            <Signature />
            {SHOW_ABOUT_PAGE && (
              <Link href="/about" className="font-hand text-xl text-grass underline decoration-dashed underline-offset-4 hover:text-wisteria">
                Đọc thêm về mình →
              </Link>
            )}
          </div>
          <Char name="pup" width={84} className="fr-extra -top-[66px] right-10 hidden sm:block" />
        </div>
      </div>
    </section>
  );
}
