import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import { categoryTheme, tiltFor } from "./categoryTheme";

export function formatDateVi(iso: string) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
}

// A page pinned/taped into the sketchbook: photo with a white border, handwritten
// category label, title, short excerpt.
export default function PostCard({
  post,
  index = 0,
  attach = "tape",
  priority = false,
}: {
  post: Pick<PostSummary, "slug" | "title" | "excerpt" | "category" | "categorySlug" | "date" | "readTime" | "image">;
  index?: number;
  attach?: "tape" | "pin";
  priority?: boolean;
}) {
  const theme = categoryTheme(post.categorySlug);
  return (
    <Link
      href={`/post/${post.slug}`}
      className="sheet group block p-3 pb-5 sm:p-4 sm:pb-6"
      style={{ ["--tilt" as string]: `${tiltFor(index)}deg` }}
    >
      {attach === "pin" ? (
        <span className="pin" aria-hidden="true" />
      ) : (
        <span className="washi washi-top" style={{ ["--tape" as string]: theme.tape }} aria-hidden="true" />
      )}
      <div className="photo-frame">
        <div className="aspect-[4/3] overflow-hidden bg-[#e7e0cf]">
          {post.image && (
            <img
              src={contentfulImageUrl(post.image, 640)}
              alt=""
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "auto" : "low"}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]"
            />
          )}
        </div>
        <div className="h-3" />
      </div>
      <div className="px-1 pt-3">
        {post.category && (
          <span className="font-hand text-lg leading-none" style={{ color: theme.ink }}>
            {post.category}
          </span>
        )}
        <h3 className="mt-1 text-lg sm:text-xl font-semibold leading-snug text-ink line-clamp-2">{post.title}</h3>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-[#4a4652] line-clamp-3">{post.excerpt}</p>
        <p className="mt-3 text-sm text-[#5a5562]">
          {formatDateVi(post.date)}
          {post.readTime ? ` · ${post.readTime} phút đọc` : ""}
        </p>
      </div>
    </Link>
  );
}
