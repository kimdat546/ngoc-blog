import Link from 'next/link';

/** Category as a small pill that opens the category page. Inside a card it stays clickable above the card's cover link. */
export default function CategoryBadge({ name, slug, className = '' }: { name: string; slug?: string; className?: string }) {
  if (!name) return null;
  const cls = `lp-cat ${className}`;
  return slug ? <Link href={`/category/${slug}`} className={cls}>{name}</Link> : <span className={cls}>{name}</span>;
}
