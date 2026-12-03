import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { PostSummary } from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import { dabMask } from "./edges";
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

/** Category in Ngọc's handwriting, underlined with a stroke of its own paint. */
export function CatTag({ slug, name, seed = 1, className = "" }: { slug?: string | null; name: string; seed?: number; className?: string }) {
  const sw = swatchFor(slug);
  return (
    <Link href={slug ? `/category/${slug}` : "/posts"} className={`pl-tag ${className}`} style={swVars(sw)} data-stroke={seed % 3}>
      {name}
    </Link>
  );
}

/* ---------- deckled mount ---------- */
// A crisp, slightly irregular paper edge (clip-path, no blur): small random steps
// along each side like hand-torn deckle, computed once per seed.
const deckleCache = new Map<number, string>();
function deckle(seed: number) {
  const hit = deckleCache.get(seed);
  if (hit) return hit;
  const r = (k: number) => {
    const x = Math.sin(seed * 97.13 + k * 12.77) * 43758.5453;
    return x - Math.floor(x);
  };
  const pts: string[] = [];
  const N = 26;
  let k = 0;
  const j = () => (r(k++) * 2.6).toFixed(2);
  for (let i = 0; i < N; i++) pts.push(`${((i / N) * 100).toFixed(2)}% ${j()}px`);
  for (let i = 0; i < N; i++) pts.push(`calc(100% - ${j()}px) ${((i / N) * 100).toFixed(2)}%`);
  for (let i = 0; i < N; i++) pts.push(`${(100 - (i / N) * 100).toFixed(2)}% calc(100% - ${j()}px)`);
  for (let i = 0; i < N; i++) pts.push(`${j()}px ${(100 - (i / N) * 100).toFixed(2)}%`);
  const s = `polygon(${pts.join(",")})`;
  deckleCache.set(seed, s);
  return s;
}

const LOOKS_LIKE_ARTWORK = /(png|logo|quote|screenshot)/i;

/** The picture in a cream deckled mount, a stroke of paint peeking from behind it. */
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
  foot,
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
  /** written on the mount's bottom margin */
  foot?: ReactNode;
}) {
  const m = dabMask(seed + 2);
  const art = !!src && LOOKS_LIKE_ARTWORK.test(src.split("?")[0].split("/").pop() ?? "");
  // artwork (quotes, posters) is landscape; in a portrait frame it would float in empty paper
  const [aw, ah] = aspect.split("/").map(Number);
  const ratio = art && aw < ah ? "4/3" : aspect;
  return (
    <div className={`pl-plate ${className}`} style={{ ["--c" as string]: color }} data-side={seed % 2 ? "r" : "l"}>
      <span className="pl-paint" aria-hidden="true" style={{ maskImage: m, WebkitMaskImage: m }} />
      <div className="pl-shadow">
        <div className="pl-mount" style={{ clipPath: deckle(seed % 5) }}>
          <div className="pl-wash" style={{ aspectRatio: ratio }} data-fit={art ? "contain" : undefined}>
            {src ? (
              <img src={contentfulImageUrl(src, width)} alt={alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "low"} decoding="async" />
            ) : (
              <span className="pl-empty" />
            )}
          </div>
          {foot && <div className="pl-foot">{foot}</div>}
        </div>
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
  /** a character placed on the plate */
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
        <Wash
          src={post.image}
          width={px}
          aspect={aspect}
          seed={index}
          color={sw.paint}
          priority={priority}
          foot={
            <>
              {post.category ? <CatTag slug={post.categorySlug} name={post.category} seed={index} className="relative z-[2]" /> : <span />}
              <span className="pl-num" aria-hidden="true">
                tr. {num}
              </span>
            </>
          }
        />
        {extra}
        {note}
      </div>
      <div className="pl-cap">
        <H className="pl-title">
          <Link href={`/post/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </H>
        {excerpt && post.excerpt && <p className="pl-excerpt">{post.excerpt}</p>}
        {excerpt && !post.excerpt && (
          <p className="pl-aside" aria-hidden="true">
            mở trang ra đọc chậm thôi nha ~
          </p>
        )}
        <p className="pl-meta">
          <time dateTime={post.date}>{formatDateVi(post.date)}</time>
          {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
        </p>
      </div>
    </article>
  );
}

/* ---------- editorial spread ---------- */
// Blocks of three, repeating: [big + two stacked], [three across, staggered],
// [two stacked + big, mirrored], [three across]. Dense flow fills the holes, so
// the page stays balanced with any number of posts.
const SPREAD: { cls: string; size: PlateSize; aspect: string; excerpt?: boolean }[] = [
  { cls: "lg:col-start-1 lg:col-span-8 lg:row-span-2", size: "xl", aspect: "4/3", excerpt: true },
  { cls: "lg:col-start-9 lg:col-span-4", size: "md", aspect: "16/10" },
  { cls: "lg:col-start-9 lg:col-span-4", size: "md", aspect: "16/10" },
  { cls: "lg:col-span-4", size: "md", aspect: "4/5" },
  { cls: "lg:col-span-4 lg:mt-14", size: "md", aspect: "1/1" },
  { cls: "lg:col-span-4 lg:mt-6", size: "md", aspect: "4/5" },
  { cls: "lg:col-start-5 lg:col-span-8 lg:row-span-2", size: "xl", aspect: "4/3", excerpt: true },
  { cls: "lg:col-start-1 lg:col-span-4", size: "md", aspect: "16/10" },
  { cls: "lg:col-start-1 lg:col-span-4", size: "md", aspect: "16/10" },
  { cls: "lg:col-span-4 lg:mt-8", size: "md", aspect: "1/1" },
  { cls: "lg:col-span-4", size: "md", aspect: "4/5" },
  { cls: "lg:col-span-4 lg:mt-14", size: "md", aspect: "1/1" },
];

// Gentle margin notes, picked from the post's metadata (never its private content).
function noteFor(p: Post, i: number): ReactNode {
  if (i === 0) return <Note arrow="down-left" className="pl-note-0">mới viết xong nè ~</Note>;
  if (i === 4 && p.readTime && parseInt(String(p.readTime), 10) >= 8) return <Note arrow="down-left" className="pl-note-4">bài dài, pha ly trà rồi đọc nha</Note>;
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
    <div className="pl-spread grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 sm:gap-y-16 lg:grid-flow-row-dense lg:grid-cols-12 lg:gap-x-10 lg:gap-y-12">
      {posts.map((p, i) => {
        const s = SPREAD[i % SPREAD.length];
        // a lone big plate (e.g. only 1–2 posts) doesn't need two rows
        const cls = posts.length < 3 ? "lg:col-span-6" : s.cls;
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
            note={notes ? noteFor(p, i) : null}
            extra={i === 0 ? first : undefined}
            className={`${cls} ${s.size === "xl" ? "sm:col-span-2" : ""}`}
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

