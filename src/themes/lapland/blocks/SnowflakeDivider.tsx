function Flake({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M4 10.5l3.3.5-1.2 3M20 13.5l-3.3-.5 1.2-3M4 13.5l3.3-.5-1.2-3M20 10.5l-3.3.5 1.2 3" />
    </svg>
  );
}

/** Christmas theme: every divider / hr becomes this (two thin glacier lines, three snowflakes, the middle one bigger). */
export default function SnowflakeDivider() {
  return (
    <div role="separator" className="my-12 flex items-center justify-center gap-3 text-glacier">
      <span className="h-px w-24 bg-gradient-to-r from-transparent to-glacier" />
      <Flake size={14} />
      <Flake size={22} />
      <Flake size={14} />
      <span className="h-px w-24 bg-gradient-to-l from-transparent to-glacier" />
    </div>
  );
}
