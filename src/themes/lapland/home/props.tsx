/** Painted Christmas props (scripts/xmas-props-assets.py → public/images/lapland/xmas-*.webp). Decorative only. */
export type PropName =
  | 'gift-red' | 'gift-gold' | 'gift-stripe' | 'gift-green' | 'gift-blue'
  | 'stocking-red' | 'stocking-green' | 'stocking-cream'
  | 'mittens-red' | 'mittens-green' | 'mittens-cream';

export function Prop({ name, className = '', style, big = false }: { name: PropName; className?: string; style?: React.CSSProperties; big?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/lapland/xmas-${name}-${big ? 256 : 160}.webp`} alt="" aria-hidden="true" loading="lazy" decoding="async" className={`lp-prop ${className}`} style={style} />;
}

/** The painted tree (presents at its foot are part of the painting). */
export function PaintedTree({ className = '', size = 520 }: { className?: string; size?: 320 | 520 | 800 }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/lapland/xmas-tree-${size}.webp`} alt="" aria-hidden="true" loading="lazy" decoding="async" className={`lp-ptree ${className}`} />;
}

/** Three painted stockings hanging from a little rope (window sill). */
export function PaintedStockings({ className = '' }: { className?: string }) {
  return (
    <div className={`lp-pstockings ${className}`} aria-hidden="true">
      <span className="lp-pstockings-rope" />
      <Prop name="stocking-red" className="lp-sway lp-sway-slow" />
      <Prop name="stocking-green" className="lp-sway" />
      <Prop name="stocking-cream" className="lp-sway lp-sway-slow" />
    </div>
  );
}
