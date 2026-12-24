import type { Category } from "@/lib/categoryData";
import Lungta from "./Lungta";
import SectionTitle from "./SectionTitle";

// Categories as a string of Lungta flags fluttering in the wind.
export default function CategoryFlags({ categories }: { categories: Category[] }) {
  const top = categories.filter((c) => c.slug && !c.parentId);
  const list = (top.length ? top : categories.filter((c) => c.slug)).sort(
    (a, b) => (a.menuOrder ?? 99) - (b.menuOrder ?? 99)
  );
  if (list.length === 0) return null;
  return (
    <section className="defer-render py-12 sm:py-16" aria-labelledby="flags-title">
      <div className="container mx-auto px-5 sm:px-6 text-center">
        <SectionTitle kicker="gửi lời theo gió">
          <span id="flags-title">Để gió đọc lời cầu nguyện</span>
        </SectionTitle>
        <p className="text-page-muted mx-auto mt-4 max-w-xl">
          Người ta gửi lời cầu nguyện vào cờ Lungta để gió mang đi. Mỗi lá cờ ở đây là một ngăn chuyện nhỏ của mình.
        </p>
        <div className="mt-10">
          <Lungta items={list.map((c) => ({ name: c.name, slug: c.slug }))} />
        </div>
      </div>
    </section>
  );
}
