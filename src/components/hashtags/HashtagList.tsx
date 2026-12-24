import Link from "next/link";
import { hashtagHref, type Hashtag } from "@/lib/hashtags";
import "./hashtags.css";

/** Hashtags right after the post body. Renders nothing for posts without any. */
export default function HashtagList({ tags }: { tags: Hashtag[] }) {
  if (tags.length === 0) return null;
  return (
    <ul className="ht-list not-prose" aria-label="Hashtag của bài viết">
      {tags.map((tag) => (
        <li key={tag.key}>
          <Link href={hashtagHref(tag)} className="ht-tag">#{tag.label}</Link>
        </li>
      ))}
    </ul>
  );
}
