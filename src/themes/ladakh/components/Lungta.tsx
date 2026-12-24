import Link from "next/link";
import { categoryTheme, LUNGTA } from "./categoryTheme";

// A string of Lungta prayer flags; each flag is a category link that sways in the wind.
export default function Lungta({
  items,
  activeSlug,
  onSelect,
  align = "center",
}: {
  items: { name: string; slug: string; href?: string }[];
  activeSlug?: string | null;
  onSelect?: (slug: string | null) => void;
  align?: "center" | "start";
}) {
  return (
    <div className="relative">
      <svg className="pointer-events-none absolute inset-x-0 top-1 h-6 w-full text-[#8a7a5c]" viewBox="0 0 1000 24" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 4 Q 250 22 500 10 T 1000 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <ul className={`relative flex flex-wrap ${align === "start" ? "justify-start pr-4" : "justify-center"} gap-x-2 gap-y-4 pt-2 sm:gap-x-3`}>
        {items.map((c, i) => {
          const t = c.slug ? LUNGTA[i % LUNGTA.length] : categoryTheme(undefined);
          const active = activeSlug === undefined ? false : (activeSlug ?? "") === c.slug;
          const style = {
            background: t.flag.bg,
            color: t.flag.fg,
            animationDelay: `${-((i * 1.7) % 6)}s`,
            animationDuration: `${5.5 + (i % 3)}s`,
          };
          const cls = `lungta-flag sway block min-w-[5.5rem] px-3 pt-2 pb-5 text-center text-base leading-tight shadow-[1px_2px_0_rgba(0,0,0,0.12)] outline-offset-4 ${
            active ? "ring-2 ring-offset-2 ring-[#2b2b36] ring-offset-[#ece8de] -translate-y-1" : ""
          }`;
          return (
            <li key={c.slug || "all"}>
              {onSelect ? (
                <button type="button" aria-pressed={active} onClick={() => onSelect(c.slug || null)} className={cls} style={style}>
                  {c.name}
                </button>
              ) : (
                <Link href={c.href ?? `/category/${c.slug}`} className={cls} style={style}>
                  {c.name}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
