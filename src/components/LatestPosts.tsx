import Link from "next/link";
import type { PostSummary } from "@/lib/blogData";
import PostCard from "./notebook/PostCard";
import SectionTitle from "./notebook/SectionTitle";
import Companion from "./notebook/Companion";
import { ScribbleArrow } from "./notebook/Doodles";

// Homepage "bài mới": recent posts pinned and taped onto the sketchbook page.
export default function LatestPosts({ posts }: { posts: PostSummary[] }) {
  const latest = posts.slice(0, 6);
  return (
    <section id="blog" className="defer-render relative scroll-mt-20 py-16 sm:py-20">
      <div className="container mx-auto px-5 sm:px-6">
        <div className="relative mb-12 flex flex-wrap items-end justify-between gap-4">
          <SectionTitle kicker="trang mới nhất trong sổ">Bài mới</SectionTitle>
          <Link href="/posts" className="text-page group inline-flex items-center gap-2 font-hand text-xl">
            Lật xem tất cả
            <ScribbleArrow className="h-5 w-10 transition-transform duration-700 group-hover:translate-x-1" />
          </Link>
          <Companion name="dragon" width={150} motion="drift" className="-top-8 right-[22%] hidden md:block" />
        </div>

        {latest.length === 0 ? (
          <div className="sheet mx-auto max-w-md p-8 text-center">
            <p className="font-hand text-2xl text-wisteria">Trang này còn trống ^^</p>
            <p className="mt-2 text-ink">Ngọc đang viết dở, bạn ghé lại sau chút nha.</p>
          </div>
        ) : (
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((post, i) => (
              <PostCard key={post.id} post={post} index={i} attach={i % 3 === 1 ? "pin" : "tape"} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
