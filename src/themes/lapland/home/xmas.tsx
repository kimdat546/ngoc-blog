/**
 * Christmas decorations for the Lapland home (hand-drawn SVG, no images).
 * Motion is CSS only (.lp-twinkle / .lp-sway / .lp-pulse) and is switched off by
 * reduced motion in lapland.css.
 */

const INK = '#23382c';
const BULBS = ['#ffd27a', '#ff8a7a', '#fff1c4', '#9fe0b4', '#ffc35c', '#ffb3c0'];
const f = (n: number) => Math.round(n * 10) / 10;

/* ------------------------------------------------------------------ garland */
const SW = 220; // one swag
const quad = (t: number, y0: number, cy: number) => {
  const x = 2 * (1 - t) * t * (SW / 2) + t * t * SW;
  const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y0;
  const dx = 2 * (1 - t) * (SW / 2) + 2 * t * (SW - SW / 2);
  const dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y0 - cy);
  return { x, y, a: Math.atan2(dy, dx) };
};
/** needle tufts along the swag, two greens + snow dabs on top (built once) */
const SWAG = (() => {
  let dark = '', mid = '', snow = '';
  for (let i = 0; i <= 44; i++) {
    const t = i / 44;
    const { x, y, a } = quad(t, 6, 50);
    for (const [k, len, side] of [[0.9, 11, 1], [-0.9, 11, 1], [2.3, 9, -1], [-2.3, 9, -1]] as const) {
      const ang = a + k + ((i * 7) % 5) * 0.06;
      const p = `M${f(x)} ${f(y)}l${f(Math.cos(ang) * len)} ${f(Math.sin(ang) * len)}`;
      if ((i + (side > 0 ? 0 : 1)) % 2) dark += p; else mid += p;
    }
    if (i % 3 === 1) snow += `M${f(x - 5)} ${f(y - 4)}q5 -5 10 0q-5 2 -10 0z`;
  }
  return { dark, mid, snow };
})();

function Swag({ i, dark, hanger }: { i: number; dark: boolean; hanger: boolean }) {
  const baubles = [0.28, 0.5, 0.72].map((t, k) => ({ ...quad(t, 6, 50), k })).filter((b) => !hanger || b.k !== 1);
  const bulbs = Array.from({ length: 7 }, (_, k) => ({ ...quad(0.1 + k * 0.133, 12, 66), k }));
  return (
    <g transform={`translate(${i * SW} 0)`}>
      {/* light wire + bulbs (drawn first, under the greenery) */}
      <path d={`M0 12Q${SW / 2} 66 ${SW} 12`} fill="none" stroke={dark ? '#0c1a14' : '#2b3b31'} strokeWidth="1.2" />
      {bulbs.map((b) => {
        const c = BULBS[(b.k + i) % BULBS.length];
        return (
          <g key={b.k} transform={`translate(${f(b.x)} ${f(b.y)})`}>
            <circle r="9" fill={c} opacity={dark ? 0.35 : 0.22} className={(b.k + i) % 3 === 0 ? 'lp-twinkle' : undefined} style={{ animationDelay: `${-((b.k * 1.7 + i * 0.9) % 4)}s` }} />
            <rect x="-1.6" y="-1" width="3.2" height="3" rx=".6" fill="#55605a" />
            <ellipse cx="0" cy="5" rx="3" ry="4.4" fill={c} stroke="rgba(60,40,20,.35)" strokeWidth=".6" />
          </g>
        );
      })}
      <path d={`M0 6Q${SW / 2} 50 ${SW} 6`} fill="none" stroke="#24513c" strokeWidth="9" strokeLinecap="round" />
      <path d={SWAG.dark} stroke="#1a3d2d" strokeWidth="2.2" strokeLinecap="round" />
      <path d={SWAG.mid} stroke="#3f7a57" strokeWidth="2" strokeLinecap="round" />
      <path d={SWAG.snow} fill="#fff" opacity=".92" />
      {baubles.map((b) => {
        const gold = (b.k + i) % 2 === 1;
        const len = b.k === 1 ? 14 : 8;
        return (
          <g key={b.k} transform={`translate(${f(b.x)} ${f(b.y + 3)})`}>
            <g className="lp-sway" style={{ animationDelay: `${-((b.k + i) % 5)}s` }}>
              <path d={`M0 0v${len}`} stroke="#c9932e" strokeWidth=".8" />
              <rect x="-2.2" y={len - 1} width="4.4" height="3" rx=".8" fill="#c9a24a" />
              <circle cy={len + 7} r="6.5" fill={gold ? '#d9a63c' : '#b3263a'} stroke={INK} strokeWidth=".9" />
              <path d={`M-3.6 ${len + 5}a4 4 0 0 1 3-2.6`} stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity=".75" fill="none" />
            </g>
          </g>
        );
      })}
      <Bow x={0} y={7} s={0.75} />
    </g>
  );
}

/** Spruce garland in swags with red/gold baubles and a string of warm bulbs (twinkle). `hanger`: the lowest
 *  point of each swag stays free, for something else to hang there. */
export function Garland({ dark = false, hanger = false, className = '' }: { dark?: boolean; hanger?: boolean; className?: string }) {
  const n = 12;
  return (
    <div className={`lp-garland ${className}`} aria-hidden="true">
      <svg width={n * SW} height="92" viewBox={`0 -6 ${n * SW} 92`} fill="none">
        {Array.from({ length: n }, (_, i) => <Swag key={i} i={i} dark={dark} hanger={hanger} />)}
        <Bow x={n * SW} y={7} s={0.75} />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ small bits */
export function Bow({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-2 2c-4 8-7 14-11 19l5-1 2 4c3-6 5-13 6-20M2 2c4 8 7 14 11 19l-5-1-2 4c-3-6-5-13-6-20" fill="#9e1f32" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <path d="M-1 0c-6-9-16-9-15-2 1 6 10 5 15 2zM1 0c6-9 16-9 15-2-1 6-10 5-15 2z" fill="#c22d43" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <path d="M-11-3c3-1 6 0 8 2M11-3c-3-1-6 0-8 2" stroke="#e86577" strokeWidth="1.1" strokeLinecap="round" />
      <ellipse rx="3.4" ry="3" fill="#a8233a" stroke={INK} strokeWidth="1" />
    </g>
  );
}

/** Holly sprig: two spiky leaves + three berries. */
export function Holly({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 56 40" className={`lp-holly ${className}`} aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M28 22C22 14 14 11 4 12l3 4-4 2 5 2-2 4 5-1 1 4 4-3 2 4 2-4 3 2zM28 22c4-9 12-14 22-15l-2 4 5 1-4 3 4 3-5 1 1 4-4-1-1 4-3-3-2 4-2-3-4 2z" fill="#2f6b4a" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M27 21C21 16 14 14 8 15M29 21c5-6 11-9 17-10" stroke="#8cc29d" strokeWidth="1" strokeLinecap="round" fill="none" />
      <circle cx="25" cy="26" r="4.6" fill="#c0263b" stroke={INK} strokeWidth="1.1" />
      <circle cx="32" cy="27" r="4.4" fill="#b3263a" stroke={INK} strokeWidth="1.1" />
      <circle cx="28.5" cy="32" r="4.4" fill="#cf2f45" stroke={INK} strokeWidth="1.1" />
      <circle cx="23.6" cy="24.6" r="1.2" fill="#fff" opacity=".8" /><circle cx="30.8" cy="25.6" r="1.1" fill="#fff" opacity=".8" /><circle cx="27.2" cy="30.6" r="1.1" fill="#fff" opacity=".8" />
    </svg>
  );
}

/** Snow cap that sits on the top edge of a frame/card. */
export function SnowCap({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 16" preserveAspectRatio="none" className={`lp-snowcap ${className}`} aria-hidden="true">
      <path d="M0 9C8 2 20 1 34 3s22-2 38 0 26 3 40 1 30-3 44 0 24 1 34-1 10 2 10 6v4H0z" fill="#fff" />
      <path d="M2 13c10 2 16-1 24 1s12 3 18 0M120 13c8 2 14 0 20 1s10 2 16-1" stroke="#cfe0ec" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ tree */
const tier = (cx: number, top: number, bot: number, hw: number, k: number) => {
  let d = `M${cx} ${top}C${cx - hw * 0.35} ${f(top + (bot - top) * 0.45)} ${cx - hw * 0.75} ${f(bot - 10)} ${cx - hw} ${bot}`;
  const step = (2 * hw) / k;
  for (let i = 0; i < k; i++) {
    const x0 = cx - hw + i * step;
    d += `Q${f(x0 + step / 2)} ${bot - 9 + (i % 2) * 3} ${f(x0 + step)} ${bot + (i % 2 ? 2 : -1)}`;
  }
  return d + `C${cx + hw * 0.75} ${f(bot - 10)} ${cx + hw * 0.35} ${f(top + (bot - top) * 0.45)} ${cx} ${top}z`;
};
const TREE_LIGHTS: [number, number][] = [
  [104, 92], [136, 98], [120, 112], [90, 140], [150, 146], [118, 158], [74, 196], [106, 206], [140, 210], [170, 200], [96, 176], [58, 254], [92, 262], [130, 266], [164, 258], [190, 248], [146, 232],
];
const TREE_BAUBLES: [number, number, string][] = [
  [112, 122, '#b3263a'], [140, 128, '#d9a63c'], [82, 170, '#d9a63c'], [128, 186, '#b3263a'], [160, 180, '#2f6fa0'], [70, 228, '#b3263a'], [114, 238, '#d9a63c'], [178, 230, '#b3263a'], [100, 284, '#2f6fa0'], [150, 288, '#d9a63c'],
];

/** A decorated spruce: snow on the tiers, gold tinsel, baubles, twinkling lights, a glowing star, presents below. */
export function XmasTree({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 380" className={`lp-xtree ${className}`} aria-hidden="true">
      <ellipse cx="120" cy="352" rx="112" ry="16" fill="#fff" />
      <ellipse cx="120" cy="352" rx="112" ry="16" fill="none" stroke="#cfe0ec" strokeWidth="1.5" />
      <rect x="110" y="300" width="20" height="40" rx="3" fill="#7a5638" stroke={INK} strokeWidth="1.5" />
      <path d={tier(120, 160, 312, 104, 9)} fill="#1f5a40" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d={tier(120, 100, 236, 80, 7)} fill="#286b4b" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d={tier(120, 44, 160, 56, 5)} fill="#2f7a55" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {/* needle hatching */}
      <path d="M96 140l8-6M150 132l-8-5M70 216l10-7M168 214l-10-7M54 290l12-8M188 288l-12-8M110 270l6-5M134 196l6-4M104 112l5-4" stroke="#174631" strokeWidth="1.6" strokeLinecap="round" />
      {/* snow on the tier edges */}
      <path d="M64 160c10-6 20-4 30-1 10-4 22-4 32 0 10-3 20-4 30 1-8 4-18 2-26 1-12 4-22 2-32 0-10 3-22 3-34-1zM40 236c12-6 26-4 38-1 12-4 28-4 42 0 14-4 28-4 42 0 10-2 20-1 28 2-12 4-26 2-38 1-14 3-30 3-44 0-14 3-30 3-44-1-8 1-16 1-24-1zM16 312c16-6 32-5 48-2 16-4 36-5 56-1 20-4 40-3 56 1 14-2 26 0 38 3-14 4-30 3-44 1-18 3-36 3-54 0-18 3-38 3-56-1-14 1-28 1-44-1z" fill="#fff" stroke="#cfe0ec" strokeWidth=".8" />
      <path d="M116 46c4-3 8-2 10 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      {/* gold tinsel */}
      <path d="M92 118q30 18 58 4M62 186q56 30 116 2M36 266q84 34 166 0" stroke="#d9a63c" strokeWidth="2.4" strokeDasharray="1 5" strokeLinecap="round" fill="none" />
      <path d="M92 118q30 18 58 4M62 186q56 30 116 2M36 266q84 34 166 0" stroke="#f0cf7a" strokeWidth="1" fill="none" opacity=".8" />
      {TREE_LIGHTS.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="6" fill={BULBS[i % BULBS.length]} opacity=".35" className={i % 2 ? 'lp-twinkle' : undefined} style={{ animationDelay: `${-((i * 1.3) % 4)}s` }} />
          <circle cx={x} cy={y} r="2.4" fill={BULBS[i % BULBS.length]} />
        </g>
      ))}
      {TREE_BAUBLES.map(([x, y, c], i) => (
        <g key={i}>
          <path d={`M${x} ${y - 9}v3`} stroke="#c9a24a" strokeWidth="2.4" />
          <circle cx={x} cy={y} r="7" fill={c} stroke={INK} strokeWidth="1.1" />
          <path d={`M${x - 4} ${y - 2}a4.5 4.5 0 0 1 3.4-3`} stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity=".75" fill="none" />
        </g>
      ))}
      {/* star */}
      <circle cx="120" cy="34" r="22" fill="#ffd27a" opacity=".35" className="lp-pulse" />
      <path d="M120 14l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L120 42.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8z" fill="#f4c46a" stroke="#8a5a14" strokeWidth="1.5" strokeLinejoin="round" />
      <Presents x={22} y={300} s={0.8} />
      <g transform="translate(150 316) scale(.7)"><Present w={60} h={40} box="#2f6b4a" rib="#d9a63c" /></g>
    </svg>
  );
}

/* ------------------------------------------------------------------ presents */
function Present({ w, h, box, rib, x = 0, y = 0 }: { w: number; h: number; box: string; rib: string; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="8" width={w} height={h} rx="2" fill={box} stroke={INK} strokeWidth="1.5" />
      <rect x="-3" y="2" width={w + 6} height="10" rx="2" fill={box} stroke={INK} strokeWidth="1.5" />
      <path d={`M${w / 2 - 4} 2h8v${h + 6}h-8z`} fill={rib} stroke={INK} strokeWidth="1.1" />
      <path d={`M${w / 2} 2c-6-10-18-10-16-3 2 5 10 4 16 3zM${w / 2} 2c6-10 18-10 16-3-2 5-10 4-16 3z`} fill={rib} stroke={INK} strokeWidth="1.1" />
      <path d={`M4 20h${w - 8}M4 30h${w - 8}`} stroke="#fff" strokeWidth="1" strokeDasharray="2 4" opacity=".4" />
    </g>
  );
}

/** A small pile of wrapped presents (use inside an <svg>). */
export function Presents({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Present w={56} h={44} box="#b3263a" rib="#f0cf7a" y={14} />
      <Present w={42} h={34} box="#d9a63c" rib="#b3263a" x={48} y={24} />
      <Present w={30} h={24} box="#eaf2f7" rib="#2f6b4a" x={14} y={-12} />
    </g>
  );
}

export function PresentsPile({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-6 -16 104 80" className={className} aria-hidden="true">
      <ellipse cx="46" cy="60" rx="52" ry="6" fill="#fff" opacity=".9" />
      <Presents />
    </svg>
  );
}

/* ------------------------------------------------------------------ stockings */
function Stocking({ x, color, cuff, i }: { x: number; color: string; cuff: string; i: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <g className="lp-sway lp-sway-slow" style={{ animationDelay: `${-i * 1.4}s` }}>
        <path d="M14 0v12" stroke="#7a5638" strokeWidth="1.4" />
        <path d="M4 20h22v30c0 4 2 6 8 8s8 6 6 11-8 7-16 4L10 66c-5-2-6-6-6-10z" fill={color} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M6 34h18M6 42h18" stroke="#fff" strokeWidth="1.6" strokeDasharray="2 3" opacity=".75" />
        <path d="M27 62c3 1 6 0 8-2" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".9" />
        <rect x="1" y="10" width="28" height="12" rx="4" fill={cuff} stroke={INK} strokeWidth="1.5" />
      </g>
    </g>
  );
}

/** Three knitted stockings hanging from a wooden ledge. */
export function Stockings({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 130 82" className={className} aria-hidden="true">
      <Stocking x={4} color="#b3263a" cuff="#fbfaf6" i={0} />
      <Stocking x={48} color="#2f6b4a" cuff="#fbfaf6" i={1} />
      <Stocking x={92} color="#c22d43" cuff="#f0cf7a" i={2} />
    </svg>
  );
}

/* ------------------------------------------------------------------ wreath decorations (About) */
const ring = (deg: number, r = 33) => [50 + Math.cos((deg * Math.PI) / 180) * r, 50 + Math.sin((deg * Math.PI) / 180) * r] as const;

/** Overlay for the round spruce wreath: berries, gold/red baubles, pine cones and a big red bow. */
export function WreathDecor() {
  return (
    <svg viewBox="0 0 100 100" className="lp-wreath-decor" aria-hidden="true">
      {[200, 245, 300, 340, 20, 150].map((a, i) => {
        const [x, y] = ring(a);
        return (
          <g key={a} transform={`translate(${f(x)} ${f(y)}) rotate(${a + 90})`}>
            <path d="M-6 0q3-4 6 0q3-4 6 0q-3 3-6 1q-3 2-6-1z" fill={i % 2 ? '#2f6b4a' : '#3f7a57'} stroke={INK} strokeWidth=".5" />
            <circle cx="-1.6" cy="2.4" r="1.6" fill="#c0263b" stroke={INK} strokeWidth=".4" />
            <circle cx="1.6" cy="2.6" r="1.5" fill="#b3263a" stroke={INK} strokeWidth=".4" />
          </g>
        );
      })}
      {[[225, '#d9a63c'], [270, '#b3263a'], [315, '#d9a63c'], [0, '#b3263a'], [180, '#b3263a'], [130, '#d9a63c'], [50, '#d9a63c']].map(([a, c]) => {
        const [x, y] = ring(a as number, 34);
        return (
          <g key={a as number}>
            <circle cx={f(x)} cy={f(y)} r="2.6" fill={c as string} stroke={INK} strokeWidth=".5" />
            <circle cx={f(x - 0.8)} cy={f(y - 0.9)} r=".7" fill="#fff" opacity=".8" />
          </g>
        );
      })}
      {[[160, 0], [25, 1]].map(([a, k]) => {
        const [x, y] = ring(a, 34);
        return <ellipse key={a} cx={f(x)} cy={f(y)} rx="2.2" ry="3.4" transform={`rotate(${k ? -30 : 30} ${f(x)} ${f(y)})`} fill="#8a5a34" stroke={INK} strokeWidth=".5" strokeDasharray="1 .6" />;
      })}
      <Bow x={50} y={83} s={0.62} />
    </svg>
  );
}

/* ------------------------------------------------------------------ footer village */
/** Snowy village silhouette with lit windows, a chapel and spruces (footer). */
export function Village({ className = '' }: { className?: string }) {
  const houses: [number, number, number][] = [[60, 46, 38], [150, 40, 30], [360, 52, 42], [520, 44, 34], [800, 48, 40], [960, 40, 30], [1120, 54, 44], [1290, 44, 34]];
  const trees = [20, 112, 210, 236, 300, 440, 470, 600, 640, 740, 880, 1040, 1068, 1200, 1250, 1380, 1414];
  return (
    <svg viewBox="0 0 1440 150" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      {[[180, 30], [420, 18], [700, 26], [1010, 14], [1330, 32], [90, 60], [1180, 52], [600, 50]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 ? 1.2 : 1.8} fill="#fff" className={i % 2 ? 'lp-twinkle' : undefined} style={{ animationDelay: `${-i * 0.7}s` }} opacity=".8" />
      ))}
      <path d="M0 112C180 96 320 104 480 100s300-14 480-8 340 12 480 4V150H0z" fill="#1a2c45" />
      {trees.map((x, i) => {
        const h = 34 + ((i * 13) % 22);
        const b = 112 - ((i * 5) % 8);
        return <path key={i} d={`M${x} ${b - h}l${h * 0.28} ${h * 0.5}h-${h * 0.12}l${h * 0.22} ${h * 0.5}H${x - h * 0.34}l${h * 0.22}-${h * 0.5}h-${h * 0.12}z`} fill="#0b1626" />;
      })}
      {houses.map(([x, w, h], i) => {
        const b = 116;
        return (
          <g key={i}>
            <path d={`M${x} ${b}v-${h}l${w / 2}-${w * 0.42} ${w / 2} ${w * 0.42}v${h}z`} fill="#0b1626" />
            <path d={`M${x - 4} ${b - h + 2}l${w / 2 + 4}-${w * 0.42 + 4} ${w / 2 + 4} ${w * 0.42 + 4}`} stroke="#eaf2f7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x={x + w * 0.2} y={b - h * 0.62} width={w * 0.2} height={h * 0.26} fill="#f4c46a" className={i % 3 === 0 ? 'lp-twinkle lp-twinkle-slow' : undefined} />
            <rect x={x + w * 0.6} y={b - h * 0.62} width={w * 0.2} height={h * 0.26} fill="#f4c46a" opacity=".85" />
          </g>
        );
      })}
      {/* chapel */}
      <g transform="translate(0 14)">
        <path d="M680 116v-46l30-24 30 24v46z" fill="#0b1626" />
        <path d="M698 58v-40l12-16 12 16v40z" fill="#0b1626" />
        <path d="M676 72l34-28 34 28M694 22l16-22 16 22" stroke="#eaf2f7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M706 96a4 4 0 0 1 8 0v20h-8z" fill="#f4c46a" />
        <circle cx="710" cy="38" r="4" fill="#f4c46a" />
        <circle cx="710" cy="-6" r="9" fill="#ffd27a" opacity=".35" className="lp-pulse" />
        <path d="M710-12l1.6 4 4.2.3-3.2 2.7 1 4.1-3.6-2.2-3.6 2.2 1-4.1-3.2-2.7 4.2-.3z" fill="#f4c46a" />
      </g>
      <path d="M0 118c120-10 260-4 420-6s340-10 520-4 360 10 500 2V150H0z" fill="#eaf2f7" />
      <path d="M0 124c160-6 300 0 460-2s320-8 500-2 340 8 480 2" stroke="#fff" strokeWidth="3" fill="none" opacity=".8" />
    </svg>
  );
}
