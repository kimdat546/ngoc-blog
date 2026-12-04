/**
 * Lapland mark: a little red-roofed log cabin with a lit window under an
 * aurora arc, a spruce beside it. `mono` = white line version for the header
 * over the hero.
 */
export function LaplandMark({ className, mono = false }: { className?: string; mono?: boolean }) {
  const ink = mono ? '#ffffff' : '#1F3A5A';
  const roof = mono ? '#ffffff' : '#B3263A';
  const aur = mono ? '#ffffff' : '#5BE3A6';
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" style={mono ? { filter: 'drop-shadow(0 1px 3px rgba(0,0,0,.45))' } : undefined}>
      <path d="M6 31 C 16 8, 48 8, 58 31" fill="none" stroke={aur} strokeWidth="4" strokeLinecap="round" />
      <path d="M11 24 C 20 9, 44 9, 53 24" fill="none" stroke={mono ? '#ffffff' : '#8E7BEA'} strokeWidth="1.6" strokeLinecap="round" opacity={mono ? 0.6 : 0.9} />
      <path d="M14 55 L14 49 M14 33 L8 43 h4 l-5 7 h14 l-5-7 h4 Z" fill={ink} stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M25 55 V41 H51 V55 Z" fill={mono ? 'none' : '#6B5444'} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M21.5 42.5 L38 29 L54.5 42.5" fill="none" stroke={roof} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="33" y="45" width="7" height="6" rx="1" fill="#F4C46A" stroke={ink} strokeWidth="1.2" />
      <path d="M5 56 H59" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
