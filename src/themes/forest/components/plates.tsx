import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { PostSummary } from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import { dabMask, plateMask } from "./edges";
import { swatchFor, type Swatch } from "./palette";
import { formatDateVi } from "./ui";

/*
 * v3 "sổ tranh": posts are painted plates laid straight on the paper, not cards.
 *  - the cover is a wash with a soft bleeding edge (mask /art/plate-N.svg)
 *  - a bloom of the category's colour runs out from under it
 *  - pencil registration ticks at the corners, a pencilled plate number
 *  - a small handwritten label (the category, with its paint dab) overlaps the plate
 *  - titles are set in the serif, like captions in an art book
 */

type Post = Pick<PostSummary, "id" | "slug" | "title" | "excerpt" | "category" | "categorySlug" | "date" | "readTime" | "image">;

const swVars = (sw: Swatch) => ({ ["--c" as string]: sw.paint, ["--ink" as string]: sw.ink }) as CSSProperties;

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

/** A handwritten margin note with a little pencil arrow (decorative). */
export function Note({
  children,
  arrow = "down-left",
  className = "",
}: {
  children: ReactNode;
  arrow?: "down-left" | "down-right" | "left" | "right" | "none";
  className?: string;
}) {
  const paths: Record<string, string> = {
    "down-left": "M54 4 C 50 22, 34 34, 10 38 M10 38 l 9 -7 M10 38 l 10 4",
    "down-right": "M6 4 C 10 22, 26 34, 50 38 M50 38 l -9 -7 M50 38 l -10 4",
    left: "M56 14 C 40 6, 22 8, 6 20 M6 20 l 4 -10 M6 20 l 11 0",
    right: "M4 14 C 20 6, 38 8, 54 20 M54 20 l -4 -10 M54 20 l -11 0",
  };
  return (
    <span aria-hidden="true" className={`pl-note ${className}`}>
      {children}
      {arrow !== "none" && (
        <svg viewBox="0 0 60 44" className={`pl-note-arrow pl-note-${arrow}`} fill="none">
          <path d={paths[arrow]} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

/** Small category label in Ngọc's handwriting with the category's paint dab. */
export function CatTag({ slug, name, seed = 1, className = "" }: { slug?: string | null; name: string; seed?: number; className?: string }) {
  const sw = swatchFor(slug);
  return (
    <Link href={slug ? `/category/${slug}` : "/posts"} className={`pl-tag ${className}`} style={swVars(sw)}>
      <Dab color={sw.paint} seed={seed} className="size-4" />
      {name}
    </Link>
  );
}

/** Just the painted picture (also used for the post cover). */
export function Wash({
  src,
  width,
  aspect,
  seed,
  color,
  priority = false,
  alt = "",
  className = "",
  children,
}: {
  src?: string | null;
  width: number;
  aspect: string;
  seed: number;
  color: string;
  priority?: boolean;
  alt?: string;
  className?: string;
  children?: ReactNode;
}) {
  const m = plateMask(seed);
  const b = dabMask(seed + 2);
  return (
    <div className={`pl-plate ${className}`} style={{ ["--c" as string]: color }}>
      <span className="pl-bloom" aria-hidden="true" style={{ maskImage: b, WebkitMaskImage: b }} />
      <span className="pl-ticks" aria-hidden="true" />
      <div className="pl-wash" style={{ aspectRatio: aspect, maskImage: m, WebkitMaskImage: m }}>
        {src ? (
          <img
            src={contentfulImageUrl(src, width)}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "low"}
            decoding="async"
            data-fit={/(png|logo|quote|screenshot)/i.test(src.split("?")[0].split("/").pop() ?? "") ? "contain" : undefined}
          />
        ) : (
          <span className="pl-empty" />
        )}
      </div>
      {children}
    </div>
  );
}

export type PlateSize = "xl" | "lg" | "md" | "sm";

export function Plate({
  post,
  index,
  size = "md",
  aspect = "4/3",
  excerpt = false,
  priority = false,
  headingLevel = 3,
  note,
  tagSide = "left",
  extra,
  className = "",
}: {
  post: Post;
  index: number;
  size?: PlateSize;
  aspect?: string;
  excerpt?: boolean;
  priority?: boolean;
  headingLevel?: 2 | 3;
  note?: ReactNode;
  tagSide?: "left" | "right";
  /** a character or note placed on the plate */
  extra?: ReactNode;
  className?: string;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const sw = swatchFor(post.categorySlug);
  const px = size === "xl" ? 1100 : size === "lg" ? 860 : size === "md" ? 640 : 480;
  const num = String(index + 1).padStart(2, "0");
  return (
    <article className={`pl group relative pl-${size} ${className}`} style={swVars(sw)}>
      <div className="relative">
        <Link href={`/post/${post.slug}`} tabIndex={-1} aria-hidden="true" className="block">
          <Wash src={post.image} width={px} aspect={aspect} seed={index} color={sw.paint} priority={priority} />
        </Link>
        {post.category && <CatTag slug={post.categorySlug} name={post.category} seed={index + 1} className={`pl-tag-on ${tagSide === "right" ? "pl-tag-r" : ""}`} />}
        <span className="pl-num" aria-hidden="true">
          tr. {num}
        </span>
        {extra}
      </div>
      <div className="pl-cap">
        <H className="pl-title">
          <Link href={`/post/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </H>
        {excerpt && post.excerpt && <p className="pl-excerpt">{post.excerpt}</p>}
        <p className="pl-meta">
          <time dateTime={post.date}>{formatDateVi(post.date)}</time>
          {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
        </p>
        {note}
      </div>
    </article>
  );
}

/* ---------- editorial spread ---------- */
// One repeating "page" of six placements on a 12-column grid (lg). Sizes, aspects and
// offsets vary so the page reads like a laid-out art book, never a uniform grid.
const SPREAD: { cls: string; size: PlateSize; aspect: string; excerpt?: boolean; tag?: "right" }[] = [
  { cls: "lg:col-start-1 lg:col-span-7", size: "xl", aspect: "4/3", excerpt: true },
  { cls: "lg:col-start-9 lg:col-span-4 lg:mt-36", size: "md", aspect: "4/5", tag: "right" },
  { cls: "lg:col-start-2 lg:col-span-4 lg:-mt-6", size: "md", aspect: "1/1" },
  { cls: "lg:col-start-7 lg:col-span-6 lg:mt-24", size: "lg", aspect: "3/2", excerpt: true, tag: "right" },
  { cls: "lg:col-start-1 lg:col-span-5 lg:-mt-2", size: "lg", aspect: "5/4", excerpt: true },
  { cls: "lg:col-start-8 lg:col-span-4 lg:mt-20", size: "md", aspect: "4/5", tag: "right" },
];

// Gentle notes in the margin, chosen from the post itself (never its private content).
function noteFor(p: Post, i: number): ReactNode {
  if (i === 0) return <Note className="pl-note-0">mới viết xong nè ~</Note>;
  if (i % 6 === 3 && p.readTime && parseInt(String(p.readTime), 10) >= 8) return <Note arrow="left" className="pl-note-3">pha ly trà rồi đọc nha</Note>;
  return null;
}

export function PlateSpread({
  posts,
  headingLevel = 3,
  eager = 0,
  first,
  notes = true,
}: {
  posts: Post[];
  headingLevel?: 2 | 3;
  /** how many plates load their picture eagerly (above the fold) */
  eager?: number;
  /** extra decoration on the first plate (e.g. the sleeping cat) */
  first?: ReactNode;
  notes?: boolean;
}) {
  return (
    <div className="pl-spread grid grid-cols-1 gap-x-8 gap-y-16 sm:grid-cols-2 sm:gap-y-20 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-16">
      {posts.map((p, i) => {
        const s = SPREAD[i % SPREAD.length];
        return (
          <Plate
            key={p.id}
            post={p}
            index={i}
            size={s.size}
            aspect={s.aspect}
            excerpt={s.excerpt}
            priority={i < eager}
            headingLevel={headingLevel}
            tagSide={s.tag}
            note={notes ? noteFor(p, i) : null}
            extra={i === 0 ? first : undefined}
            className={`${s.cls} ${i === 0 ? "sm:col-span-2" : ""}`}
          />
        );
      })}
    </div>
  );
}

/** Category swatches laid out like a painter's test sheet. */
export function SwatchSheet({
  items,
  className = "",
}: {
  items: { id: string; slug: string; name: string; count?: number }[];
  className?: string;
}) {
  return (
    <ul className={`sw-sheet ${className}`}>
      {items.map((c, i) => {
        const sw = swatchFor(c.slug);
        return (
          <li key={c.id}>
            <Link href={`/category/${c.slug}`} className="sw-item group" style={swVars(sw)}>
              <Dab color={sw.paint} seed={i} className="sw-dab" />
              <span className="sw-name">{c.name}</span>
              <span className="sw-note">
                {sw.note}
                {c.count ? ` · ${c.count} bài` : ""}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Section head: a pencilled kicker, serif title and a pencil rule running to the margin. */
export function SpreadHead({ kicker, title, id, aside, as: Tag = "h2" }: { kicker: string; title: string; id?: string; aside?: ReactNode; as?: "h1" | "h2" }) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div>
        <p className="font-hand text-xl text-page-accent">{kicker}</p>
        <Tag id={id} className={`text-page font-medium tracking-tight ${Tag === "h1" ? "text-4xl sm:text-[3.4rem]" : "text-[2.3rem] sm:text-5xl"} leading-[1.05]`}>
          {title}
        </Tag>
      </div>
      <svg className="pencil-rule mb-3 hidden min-w-16 flex-1 sm:block" viewBox="0 0 400 6" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 3.4 C 80 2.2, 160 4.4, 240 3 S 360 2.6, 400 3.6" stroke="currentColor" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
      {aside}
    </div>
  );
}

