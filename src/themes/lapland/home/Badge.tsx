/** Small round "embroidered" category badge; the motif is picked from the slug. */
const MOTIFS = [
  // reindeer head
  'M12 19c-2.5 0-4-2-4-4.5S9.5 9 12 9s4 3 4 5.5S14.5 19 12 19zM9 9L6 5M6 5L4 6M6 5V3M15 9l3-4M18 5l2 1M18 5V3',
  // aurora over spruces
  'M3 11c3-5 15-5 18 0M5 8c3-3 11-3 14 0M7 20l2-5 2 5zM13 20l2-6 2 6z',
  // cabin
  'M5 20v-8l7-6 7 6v8zM10 20v-4h4v4M3 13l9-8 9 8',
  // spruce
  'M12 3l5 7h-3l4 6H6l4-6H7zM12 16v4',
  // star
  'M12 3l2.4 5 5.6.8-4 3.9 1 5.5L12 15.6 7 18.2l1-5.5-4-3.9 5.6-.8z',
];

export function motifFor(slug: string) {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return MOTIFS[h % MOTIFS.length];
}

export default function Badge({ slug, className = '' }: { slug: string; className?: string }) {
  return (
    <span className={`lp-badge ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2.2 1.2">
        <path d={motifFor(slug)} />
      </svg>
    </span>
  );
}
