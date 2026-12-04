"use client";

import { useEffect, useState } from "react";

// "Chế độ chỉ đọc": pauses every loop and hides the little characters
// (CSS keys off html[data-quiet="1"]). Remembered in localStorage.
export default function ReadingModeToggle() {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => setQuiet(document.documentElement.dataset.quiet === "1"), []);
  const toggle = () => {
    const next = !quiet;
    setQuiet(next);
    if (next) document.documentElement.dataset.quiet = "1";
    else delete document.documentElement.dataset.quiet;
    try {
      localStorage.setItem("quiet", next ? "1" : "0");
    } catch {}
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={quiet}
      className="inline-flex items-center gap-2 rounded-full border border-[#2b2b36]/20 bg-[#fffaf0] px-3 py-1.5 text-sm text-ink transition-colors duration-500 hover:bg-[#efe6f7]"
    >
      <span aria-hidden="true" className={`inline-block size-2.5 rounded-full ${quiet ? "bg-grass" : "bg-[#b9b2a3]"}`} />
      {quiet ? "Đang ở chế độ chỉ đọc" : "Chế độ chỉ đọc"}
    </button>
  );
}
