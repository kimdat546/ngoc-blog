import Link from "next/link";
import type { Category } from "@/lib/categoryData";
import { Note, PageTitle } from "./artbook/Pencil";
import { swatchFor } from "./artbook/palette";
import { swatchBg } from "./artbook/edges";

// Categories as the painter's colour chart: one test swatch per drawer of stories,
// each colour picked for what the drawer is about.
export default function CategoryFlags({ categories, counts }: { categories: Category[]; counts?: Record<string, number> }) {
  const list = categories
    .filter((c) => c.slug)
    .sort((a, b) => (a.parentId ? 1 : 0) - (b.parentId ? 1 : 0) || (a.menuOrder ?? 99) - (b.menuOrder ?? 99));
  if (list.length === 0) return null;
  return (
    <section className="defer-render py-20 sm:py-28" aria-labelledby="palette-title">
      <div className="container mx-auto px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-16">
          <div>
            <PageTitle kicker="mỗi ngăn chuyện một màu" id="palette-title">
              Bảng màu
            </PageTitle>
            <p className="mt-5 max-w-sm text-[1.05rem] leading-relaxed text-page-muted">
              Hoạ sĩ hay quệt thử màu ra lề giấy trước khi vẽ. Đây là bảng màu của khu rừng: tím trăng cho Reiki, xanh matcha cho những ngày chầm chậm…
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((c, i) => {
              const sw = swatchFor(c.slug);
              const n = counts?.[c.slug];
              return (
                <li key={c.id}>
                  <Link href={`/category/${c.slug}`} className="group block">
                    <span className="swatch block aspect-[16/11] w-full max-w-[11rem] transition-transform duration-[1.2s] ease-out group-hover:-rotate-2 group-hover:scale-[1.03]" style={{ backgroundImage: swatchBg(sw.paint, i + 4) }} aria-hidden="true" />
                    <span className="display mt-2 block text-[1.35rem] leading-tight group-hover:underline decoration-1 underline-offset-4">{c.name}</span>
                    <Note as="span" className="block text-[1rem]">
                      <span className="cat-ink" style={{ ["--ink" as string]: sw.ink }}>{sw.note}</span>
                      {n ? ` · ${n} bài` : ""}
                    </Note>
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
