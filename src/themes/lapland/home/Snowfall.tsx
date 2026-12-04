/** Cheap CSS snow for a section (n flakes, deterministic so SSR == client). Hidden in quiet / reduced-motion mode. */
export default function Snowfall({ n = 18, className = '' }: { n?: number; className?: string }) {
  return (
    <div className={`lp-snowfall ${className}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37 + 11) % 100}%`,
            width: `${2 + (i % 3)}px`,
            height: `${2 + (i % 3)}px`,
            animationDelay: `${-((i * 1.7) % 12)}s`,
            animationDuration: `${9 + (i % 5) * 1.6}s`,
            opacity: 0.45 + (i % 4) * 0.12,
          }}
        />
      ))}
    </div>
  );
}
