"use client";

import { useEffect, useState } from "react";

// "Chế độ chỉ đọc": stops every animation and hides extras (.quiet-hide)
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
      className="note inline-flex items-center gap-2 rounded-full border border-[#463e34]/30 px-3 py-1 text-[1.02rem] transition-colors duration-500 hover:bg-[#a98ad8]/15"
    >
      <span aria-hidden="true" className={`inline-block size-2.5 rounded-full ${quiet ? "bg-[#5d7d4b]" : "bg-[#9a9080]"}`} />
      {quiet ? "Đang ở chế độ chỉ đọc" : "Chế độ chỉ đọc"}
    </button>
  );
}
