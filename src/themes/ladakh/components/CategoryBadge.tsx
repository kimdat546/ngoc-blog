import Link from "next/link";
import { categoryTheme } from "./categoryTheme";

// Category as a small clickable tag in its Lungta flag colour.
export default function CategoryBadge({ name, slug, className = "" }: { name: string; slug?: string; className?: string }) {
  const { flag } = categoryTheme(slug);
  const cls = `lk-badge ${className}`;
  const style = { background: flag.bg, color: flag.fg };
  return slug ? (
    <Link href={`/category/${slug}`} className={cls} style={style}>{name}</Link>
  ) : (
    <span className={cls} style={style}>{name}</span>
  );
}
