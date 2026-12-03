import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import Wash from "./Wash";
import { Construction, PencilRule } from "./Pencil";
import { swatchFor } from "./palette";
import { swatchBg } from "./edges";

export function formatDateVi(iso: string) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
}

type Post = Pick<PostSummary, "slug" | "title" | "excerpt" | "category" | "categorySlug" | "date" | "readTime" | "image">;

/**
 * One plate of the artbook: the cover photo as a watercolour wash dabbed on the
 * paper, a pencil rule, serif title and a small handwritten caption.
 */
export default function ArtTile({
  post,
  shape = "wide",
  seed = 1,
  size = "md",
  excerpt = false,
  priority = false,
  className = "",
}: {
  post: Post;
  shape?: "wide" | "tall" | "square";
  seed?: number;
  size?: "lg" | "md" | "sm";
  excerpt?: boolean;
  priority?: boolean;
  className?: string;
}) {
  const sw = swatchFor(post.categorySlug);
  const aspect = shape === "wide" ? "aspect-[4/3]" : shape === "tall" ? "aspect-[30/38]" : "aspect-square";
  const px = size === "lg" ? 960 : size === "md" ? 720 : 560;
  return (
    <article className={`plate group relative ${className}`}>
      <Link href={`/post/${post.slug}`} className="block focus-visible:outline-offset-8">
        <div className="relative">
          <Construction seed={seed} />
          <Wash shape={shape} seed={seed} className={aspect}>
            {post.image ? (
              <img
                src={contentfulImageUrl(post.image, px)}
                alt=""
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "auto" : "low"}
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="block h-full w-full" style={{ background: sw.paint }} />
            )}
          </Wash>
        </div>
        <PencilRule className="mt-3 h-1.5 w-[86%]" />
        <h3 className={`display mt-2 leading-[1.15] ${size === "lg" ? "text-[1.75rem] sm:text-[2.1rem]" : size === "md" ? "text-[1.5rem] sm:text-[1.7rem]" : "text-[1.35rem]"} line-clamp-3 transition-colors duration-700 group-hover:text-[var(--hover-ink)]`} style={{ ["--hover-ink" as string]: sw.ink }}>
          {post.title}
        </h3>
      </Link>
      {excerpt && post.excerpt && <p className="mt-2 text-[0.98rem] leading-relaxed text-page-muted line-clamp-3">{post.excerpt}</p>}
      <p className="note mt-2 flex flex-wrap items-center gap-x-2 text-[1.02rem]">
        {post.category && (
          <Link href={post.categorySlug ? `/category/${post.categorySlug}` : "/posts"} className="inline-flex items-center gap-1.5 hover:underline cat-ink" style={{ ["--ink" as string]: sw.ink }}>
            <span className="swatch-dot" style={{ backgroundImage: swatchBg(sw.paint, 3) }} aria-hidden="true" />
            {post.category}
          </Link>
        )}
        <span>
          {formatDateVi(post.date)}
          {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
        </span>
      </p>
    </article>
  );
}
