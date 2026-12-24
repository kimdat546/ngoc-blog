// Painted flags share the same colour order and cord as the hero.
const r1 = (n: number) => Math.round(n * 10) / 10;

export default function FlagString({ count = 30, sag = 26, height = 86, width = 1200, className = "" }: { count?: number; /** drawing width; the string is centred and cropped to its box */ width?: number; sag?: number; height?: number; className?: string }) {
  const y = (x: number) => 3 + Math.sin((Math.PI * x) / width) * sag;
  const w = width / count;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMin slice" className={`pointer-events-none block w-full ${className}`} style={{ height }} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const x = i * w;
        const slope = (y(x + w) - y(x)) / w;
        return (
          <image key={i} href={`/images/hero-ladakh/flag-${i % 5}.webp`}
            transform={`matrix(1 ${slope} 0 1 ${r1(x)} ${r1(y(x) - 1)})`}
            width={w} height={w * 1.2} preserveAspectRatio="none" />
        );
      })}
      <path d={`M0 ${y(0)} Q${width / 2} ${3 + sag * 2} ${width} ${y(width)}`} fill="none" stroke="#6b5f48" strokeWidth="1.6" />
    </svg>
  );
}
