import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import { contentfulImageUrl } from "@/lib/gallery";
import CategoryBadge from "./CategoryBadge";
import PostMeta from "@/components/PostMeta";
import { tiltFor } from "./categoryTheme";

// Post card: cover, title, excerpt, then a quiet date line. The whole card opens the
// post (the title link is stretched over it); the category badge has its own link.
export default function PostCard({
  post,
  index = 0,
  taped = false,
  priority = false,
}: {
  post: Pick<PostSummary, "slug" | "title" | "excerpt" | "category" | "categorySlug" | "date" | "readTime" | "image">;
  index?: number;
  /** homepage: taped onto the page with a small tilt */
  taped?: boolean;
  priority?: boolean;
}) {
  return (
    <article
      className="lk-card sheet sheet-hover group h-full p-3 pb-5 sm:p-4 sm:pb-6"
      style={{ ["--tilt" as string]: `${taped ? tiltFor(index) : 0}deg` }}
    >
      {taped && <span className="washi washi-top lk-tape" aria-hidden="true" />}
      <div className="relative">
        <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#e7e0cf]">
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
        {post.category && <CategoryBadge name={post.category} slug={post.categorySlug} className="absolute left-2.5 top-2.5 z-10 max-w-[calc(100%-1.25rem)]" />}
      </div>
      <div className="px-1 pt-4">
        <h3 className="text-lg font-semibold leading-snug text-ink line-clamp-2 sm:text-xl">
          <Link href={`/post/${post.slug}`} className="lk-card-link">{post.title}</Link>
        </h3>
        {post.excerpt && <p className="mt-2 text-[0.95rem] leading-relaxed text-[#4a4652] line-clamp-3">{post.excerpt}</p>}
        <PostMeta date={post.date} readTime={post.readTime} className="mt-3 text-sm text-[#5a5562]" />
      </div>
    </article>
  );
}
