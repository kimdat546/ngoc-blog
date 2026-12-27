"use client";

import { useEffect, useState } from "react";
import { isTheme } from "@/themes/registry";
import Link from "next/link";
import { hashtagHref, type Hashtag } from "@/lib/hashtags";
import "./hashtags.css";

/** Hashtags right after the post body. Renders nothing for posts without any. */
export default function HashtagList({ tags }: { tags: Hashtag[] }) {
  // Preserve a temporary theme preview on the filter link without setting a cookie.
  const [preview, setPreview] = useState("");
  useEffect(() => {
    const theme = new URLSearchParams(window.location.search).get("theme");
    if (isTheme(theme)) setPreview(`?theme=${theme}`);
  }, []);
  if (tags.length === 0) return null;
  return (
    <ul className="ht-list not-prose" aria-label="Hashtag của bài viết">
      {tags.map((tag) => (
        <li key={tag.key}>
          <Link href={hashtagHref(tag) + preview} className="ht-tag">#{tag.label}</Link>
        </li>
      ))}
    </ul>
  );
}
