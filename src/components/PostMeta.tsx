import { FiClock } from "react-icons/fi";
import { formatDateVN, readMinutes } from "@/lib/format";

/**
 * "12/12/2026 · 🕐 15 phút": publish date (dd/mm/yyyy) + clock icon and reading time.
 * The one date line of every theme; colour and size come from `className`.
 */
export default function PostMeta({ date, readTime, className = "", as: Tag = "p" }: { date?: string | null; readTime?: string | number | null; className?: string; as?: "p" | "div" | "span" }) {
  const day = date ? formatDateVN(date) : "";
  const minutes = readMinutes(readTime);
  if (!day && !minutes) return null;
  return (
    <Tag className={`post-meta ${className}`}>
      {day && <time dateTime={date!}>{day}</time>}
      {minutes && (
        <span className="post-meta-read">
          <FiClock aria-hidden="true" />
          <span className="sr-only">Thời gian đọc: </span>
          {minutes}
        </span>
      )}
    </Tag>
  );
}
