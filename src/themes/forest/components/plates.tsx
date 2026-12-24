import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import PostMeta from "@/components/PostMeta";
import type { PostSummary } from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import { dabMask } from "./edges";
import { categoryArt } from "./palette";

/*
 * Post cards and section pieces of the forest theme (12/2026 feedback): a white rounded
 * card with the cover on top, the category as a small moss badge on the picture, then
 * title, excerpt and one light date line. The whole card is a link.
 *  - PostSpread: the homepage's asymmetric layout
 *  - PostGrid:   equal cards (/posts, categories, related posts)
 */

type Post = Pick<PostSummary, "id" | "slug" | "title" | "excerpt" | "category" | "categorySlug" | "date" | "readTime" | "image">;

/** A puddle of paint (decorative). */
export function Dab({ color, seed = 1, className = "", style }: { color: string; seed?: number; className?: string; style?: CSSProperties }) {
  const m = dabMask(seed);
  return (
    <span
      aria-hidden="true"
      className={`pl-dab ${className}`}
      style={{ ["--c" as string]: color, maskImage: m, WebkitMaskImage: m, ...style }}
    />
  );
}

/** A margin note with a little pencil arrow (decorative). */
export function Note({ children, arrow = "right", className = "" }: { children: ReactNode; arrow?: "down-left" | "right"; className?: string }) {
  const paths = {
    "down-left": "M54 4 C 50 22, 34 34, 10 38 M10 38 l 9 -7 M10 38 l 10 4",
    right: "M4 14 C 20 6, 38 8, 54 20 M54 20 l -4 -10 M54 20 l -11 0",
  };
  return (
    <span aria-hidden="true" className={`pl-note ${className}`}>
      {children}
      <svg viewBox="0 0 60 44" className="pl-note-arrow" fill="none">
        <path d={paths[arrow]} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** Category as a small clickable badge. */
export function CategoryBadge({ slug, name, className = "" }: { slug?: string | null; name: string; className?: string }) {
  return (
    <Link href={slug ? `/category/${slug}` : "/posts"} className={`fr-badge ${className}`}>
      {name}
    </Link>
  );
}

// Covers that are mostly artwork (quotes, posters) are shown whole instead of cropped.
// Contentful gives no hint, so we look at the file name.
const LOOKS_LIKE_ARTWORK = /(png|logo|quote|screenshot)/i;

export type CardSize = "xl" | "md";

export function PostCard({
  post,
  size = "md",
  aspect = "4/3",
  priority = false,
  headingLevel = 3,
  className = "",
}: {
  post: Post;
  size?: CardSize;
  aspect?: string;
  priority?: boolean;
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const art = !!post.image && LOOKS_LIKE_ARTWORK.test(post.image.split("?")[0].split("/").pop() ?? "");
  return (
    <article className={`fr-post fr-post-${size} ${className}`}>
      <div className="fr-post-pic" style={{ ["--ar" as string]: aspect }} data-fit={art ? "contain" : undefined}>
        {art && <img src={contentfulImageUrl(post.image, 80)} alt="" className="fr-post-blur" loading="lazy" decoding="async" />}
        {post.image && (
          <img
            src={contentfulImageUrl(post.image, size === "xl" ? 1100 : 640)}
            alt=""
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "low"}
            decoding="async"
          />
        )}
        {post.category && <CategoryBadge slug={post.categorySlug} name={post.category} className="fr-badge-on" />}
      </div>
      <div className="fr-post-text">
        <H className="fr-post-title">
          <Link href={`/post/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </H>
        {post.excerpt && <p className="fr-post-excerpt">{post.excerpt}</p>}
        <PostMeta date={post.date} readTime={post.readTime} className="fr-post-meta" />
      </div>
    </article>
  );
}

/* ---------- homepage: asymmetric spread ---------- */
// [big + two stacked], [three across, staggered], then mirrored.
const SPREAD: { cls: string; size: CardSize; aspect: string }[] = [
  { cls: "lg:col-start-1 lg:col-span-8 lg:row-span-2", size: "xl", aspect: "4/3" },
  { cls: "lg:col-start-9 lg:col-span-4", size: "md", aspect: "16/10" },
  { cls: "lg:col-start-9 lg:col-span-4", size: "md", aspect: "16/10" },
  { cls: "lg:col-span-4 lg:self-start", size: "md", aspect: "4/5" },
  { cls: "lg:col-span-4 lg:self-start lg:mt-12", size: "md", aspect: "1/1" },
  { cls: "lg:col-span-4 lg:self-start lg:mt-4", size: "md", aspect: "4/5" },
  { cls: "lg:col-start-5 lg:col-span-8 lg:row-span-2", size: "xl", aspect: "4/3" },
  { cls: "lg:col-start-1 lg:col-span-4", size: "md", aspect: "16/10" },
  { cls: "lg:col-start-1 lg:col-span-4", size: "md", aspect: "16/10" },
];

export function PostSpread({ posts }: { posts: Post[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-flow-row-dense lg:grid-cols-12 lg:gap-7">
      {posts.map((p, i) => {
        const s = SPREAD[i % SPREAD.length];
        const cls = posts.length < 3 ? "lg:col-span-6" : s.cls; // a lone big card doesn't need two rows
        return <PostCard key={p.id} post={p} size={s.size} aspect={s.aspect} className={`${cls} ${s.size === "xl" ? "sm:col-span-2" : ""}`} />;
      })}
    </div>
  );
}

/* ---------- everywhere else: equal cards ---------- */
export function PostGrid({ posts, headingLevel = 3, eager = 0 }: { posts: Post[]; headingLevel?: 2 | 3; /** covers loaded eagerly (above the fold) */ eager?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
      {posts.map((p, i) => (
        <PostCard key={p.id} post={p} headingLevel={headingLevel} priority={i < eager} />
      ))}
    </div>
  );
}

/** Categories, each with its own painted detail of the forest. */
export function CategoryList({ items, className = "" }: { items: { id: string; slug: string; name: string; count?: number }[]; className?: string }) {
  return (
    <ul className={`fr-cats ${className}`}>
      {items.map((c, i) => (
        <li key={c.id}>
          <Link href={`/category/${c.slug}`} className="fr-cat">
            <span className="fr-cat-pic" data-k={i % 3} aria-hidden="true">
              <img src={categoryArt(c.slug)} alt="" width={360} height={360} loading="lazy" decoding="async" />
            </span>
            <span className="fr-cat-name">{c.name}</span>
            {c.count ? <span className="fr-cat-count">{c.count} bài</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Section head: serif title, optional kicker and vine rule running to the margin. */
export function SpreadHead({ kicker, title, id, vine = true, as: Tag = "h2" }: { kicker?: string; title: string; id?: string; vine?: boolean; as?: "h1" | "h2" }) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div>
        {kicker && <p className="text-page-muted text-lg">{kicker}</p>}
        <Tag id={id} className={`text-page font-semibold tracking-tight ${Tag === "h1" ? "text-4xl sm:text-[3.2rem]" : "text-[2.2rem] sm:text-5xl"} leading-[1.1]`}>
          {title}
        </Tag>
      </div>
      {vine && <span className="vine-rule mb-2 hidden min-w-16 flex-1 sm:block" aria-hidden="true" />}
    </div>
  );
}
