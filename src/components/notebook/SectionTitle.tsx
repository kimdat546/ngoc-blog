import type { ReactNode } from "react";

// Section heading written on the page: small handwritten kicker + serif title.
export default function SectionTitle({ kicker, children, as: Tag = "h2", className = "" }: { kicker?: string; children: ReactNode; as?: "h1" | "h2"; className?: string }) {
  return (
    <div className={className}>
      {kicker && <p className="font-hand text-xl text-page-accent">{kicker}</p>}
      <Tag className={`text-page ${Tag === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl"} font-semibold tracking-tight`}>
        <span className="scribble-underline">{children}</span>
      </Tag>
    </div>
  );
}
