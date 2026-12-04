import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { PostSummary } from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import { swatchFor } from "./palette";

/* ---------- hero characters ---------- */
const CHARS = {
  cat: { file: "cat-closed", w: 1183, h: 1037, widths: [120, 200, 300] },
  catAwake: { file: "cat-open", w: 1183, h: 1037, widths: [120, 200, 300] },
  pup: { file: "pup", w: 1258, h: 1076, widths: [120, 200, 300] },
  spirit: { file: "spirit", w: 600, h: 1091, widths: [60, 100, 150] },
  dragon: { file: "dragon", w: 2590, h: 674, widths: [320, 480, 720] },
  girl: { file: "girl", w: 1105, h: 1295, widths: [180, 300, 440] },
} as const;
export type CharName = keyof typeof CHARS;

/** One of the hero's characters as a small decorative picture (lazy, alt="" unless given). */
export function Char({
  name,
  width,
  className = "",
  style,
  alt = "",
  flip = false,
  eager = false,
}: {
  name: CharName;
  width: number;
  className?: string;
  style?: CSSProperties;
  alt?: string;
  flip?: boolean;
  eager?: boolean;
}) {
  const c = CHARS[name];
  const set = (ext: string) => c.widths.map((w) => `/images/hero/${c.file}-${w}.${ext} ${w}w`).join(", ");
  const sizes = `${width}px`;
  return (
    <picture className={`fr-char ${className}`} style={{ width, ...style }} aria-hidden={alt ? undefined : true}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        src={`/images/hero/${c.file}-${c.widths[0]}.webp`}
        srcSet={set("webp")}
        sizes={sizes}
        width={width}
        height={Math.round((width * c.h) / c.w)}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        fetchPriority="low"
        decoding="async"
        style={flip ? { transform: "scaleX(-1)" } : undefined}
      />
    </picture>
  );
}

/** The black cat lying on top of a title: asleep by day, awake at night. */
export function TitleCat({ width = 92, className = "" }: { width?: number; className?: string }) {
  return (
    <>
      <Char name="cat" width={width} className={`fr-cat-day fr-extra ${className}`} />
      <Char name="catAwake" width={width} className={`fr-cat-night fr-extra ${className}`} />
    </>
  );
}

/* ---------- text pieces ---------- */
export function SectionTitle({
  kicker,
  children,
  as: Tag = "h2",
  id,
  className = "",
  onPanel = false,
}: {
  kicker?: ReactNode;
  children: ReactNode;
  as?: "h1" | "h2";
  id?: string;
  className?: string;
  /** true when the title sits on a cream panel (fixed dark ink) instead of the page */
  onPanel?: boolean;
}) {
  return (
    <div className={className}>
      {kicker && <p className={`font-hand text-xl ${onPanel ? "text-wisteria" : "text-page-accent"}`}>{kicker}</p>}
      <Tag id={id} className={`${onPanel ? "text-ink" : "text-page"} ${Tag === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl"} font-semibold tracking-tight`}>
        <span className="scribble-underline">{children}</span>
      </Tag>
    </div>
  );
}

export function Signature({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <p className={`font-hand text-2xl leading-snug ${light ? "text-[#e4d6ff]" : "text-page-accent"} ${className}`}>
      Từ trái tim tới trái tim,
      <span className={`mt-1 block text-3xl ${light ? "text-[#cfe6b8]" : "sig-name"}`}>
        Ngọc <span aria-hidden="true">🍀</span>
      </span>
    </p>
  );
}

export function formatDateVi(iso: string) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
}

/** Category as a small painted pill (link). */
export function CategoryPill({ slug, name, className = "" }: { slug?: string | null; name: string; className?: string }) {
  const sw = swatchFor(slug);
  return (
    <Link href={slug ? `/category/${slug}` : "/posts"} className={`fr-pill ${className}`} style={{ ["--c" as string]: sw.paint, ["--ink" as string]: sw.ink }}>
      {name}
    </Link>
  );
}

/* ---------- framed picture ---------- */
// Covers that are mostly white artwork (quotes, logos) sit inside the mat instead of
// being cropped edge to edge. Contentful gives no hint, so we look at the file name.
const LOOKS_LIKE_ARTWORK = /(png|logo|quote|screenshot)/i;

export function Framed({
  src,
  width,
  aspect = "4/3",
  alt = "",
  priority = false,
  className = "",
}: {
  src?: string | null;
  width: number;
  aspect?: string;
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`fr-frame ${className}`}>
      <div className="fr-art" style={{ aspectRatio: aspect }} data-fit={src && LOOKS_LIKE_ARTWORK.test(src.split("?")[0].split("/").pop() ?? "") ? "contain" : undefined}>
        {src && (
          <img
            src={contentfulImageUrl(src, width)}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "low"}
            decoding="async"
          />
        )}
      </div>
    </div>
  );
}

/* ---------- post card ---------- */
type Post = Pick<PostSummary, "slug" | "title" | "excerpt" | "category" | "categorySlug" | "date" | "readTime" | "image">;

export function PostCard({ post, featured = false, priority = false, headingLevel = 3 }: { post: Post; featured?: boolean; priority?: boolean; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className={`fr-card group relative ${featured ? "fr-featured" : ""}`}>
      <Link href={`/post/${post.slug}`} className="block" tabIndex={-1} aria-hidden="true">
        <Framed src={post.image} width={featured ? 960 : 640} aspect={featured ? "16/10" : "4/3"} priority={priority} />
      </Link>
      <div className={`flex flex-1 flex-col px-2 ${featured ? "pt-5 lg:pt-0 lg:pr-4" : "pt-4"}`}>
        {post.category && <CategoryPill slug={post.categorySlug} name={post.category} className="self-start" />}
        <H className={`mt-3 font-semibold leading-snug text-ink ${featured ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl"}`}>
          <Link href={`/post/${post.slug}`} className="after:absolute after:inset-0 after:content-[''] hover:text-wisteria transition-colors duration-500">
            {post.title}
          </Link>
        </H>
        {post.excerpt && <p className={`mt-2 leading-relaxed text-[#4a4652] ${featured ? "line-clamp-4 text-[1.02rem]" : "line-clamp-3 text-[0.95rem]"}`}>{post.excerpt}</p>}
        <p className="mt-auto pt-4 text-sm text-[#5a5562]">
          {formatDateVi(post.date)}
          {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
        </p>
        {featured && (
          <p className="mt-5 font-hand text-xl text-grass" aria-hidden="true">
            Đọc tiếp <span className="inline-block transition-transform duration-700 group-hover:translate-x-1">→</span>
          </p>
        )}
      </div>
    </article>
  );
}
