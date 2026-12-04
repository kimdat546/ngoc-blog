/** Nordic knit pattern band (snowflakes, little reindeer, spruces), one colour, repeats horizontally. */
export default function KnitBand({ className = '', color = 'currentColor' }: { className?: string; color?: string }) {
  const id = `lp-knit-${className.replace(/[^a-z0-9]+/gi, '-')}`;
  return (
    <svg className={`lp-knit ${className}`} width="100%" height="28" aria-hidden="true">
      <defs>
        <pattern id={id} width="84" height="28" patternUnits="userSpaceOnUse">
          {/* stitch rows */}
          <path d="M0 2h84M0 26h84" stroke={color} strokeWidth="2" strokeDasharray="3 3" />
          {/* snowflake */}
          <g transform="translate(14 14)" stroke={color} strokeWidth="1.8" strokeLinecap="square">
            <path d="M0-8V8M-7-4L7 4M-7 4L7-4" />
          </g>
          {/* spruce */}
          <path d="M42 6l5 7h-3l4 6H36l4-6h-3z" fill={color} />
          {/* reindeer (stitched blocks) */}
          <g fill={color} transform="translate(60 7)">
            <rect x="2" y="5" width="11" height="5" />
            <rect x="2" y="10" width="2" height="5" /><rect x="11" y="10" width="2" height="5" />
            <rect x="12" y="1" width="3" height="5" /><rect x="15" y="1" width="3" height="2" />
            <rect x="12" y="-3" width="1.5" height="4" /><rect x="15" y="-3" width="1.5" height="4" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="28" fill={`url(#${id})`} />
    </svg>
  );
}
