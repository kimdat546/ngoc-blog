'use client';

import { useEffect, useRef, useState } from 'react';
import { LAYOUT, ORDER, Mode, boxStyle, spriteUrl, widths, Key, Placement, iglooGround } from './layout';
import { currentSky, skyAt, gradeAt } from './daycycle';

/** Ngọc looks up at the sky when the night is this deep (same rule as the GL engine). */
export const GAZE_NIGHT = 0.6;
/** Warm cabin light on the characters (girl, poodle), as the GL engine's `warm`. */
const WARM = 0.55;

/** night / blue / lights every 10 min (VN hour), for the pre-paint script (linear in between). */
const SKY_TABLE = Array.from({ length: 145 }, (_, i) => {
  const k = skyAt(i / 6);
  return [k.night, k.blue, k.lights].map((v) => Math.round(v * 1000) / 1000);
});

/**
 * Light of the static stage for one sky: the GL sprite grade as SVG colour matrices (#lp-g plain,
 * #lp-gw with the warm cabin light), the --lp-* vars, and which hour-only layers show (night sky,
 * lit cabin, gaze frame; display:none otherwise, so their lazy images are never fetched by day).
 * Self-contained (inlined into the pre-paint script with toString); `G` is gradeAt.
 */
function applyStageLight(G: typeof gradeAt, n: number, b: number, l: number, gaze: boolean, warm: number) {
  const m = (id: string, w: number, nn = n) => {
    const g = G(nn, b, 0.5, w, l);
    // + average of the shader's aurora-green spill on bright snow (aurora ≈ night here)
    [0.03, 0.14, 0.1].forEach((v, i) => { g.mul[i] += v * n * 0.45; });
    const el = document.getElementById(id);
    if (el) el.setAttribute('values', `${g.mul[0]} 0 0 0 ${g.add[0]} 0 ${g.mul[1]} 0 0 ${g.add[1]} 0 0 ${g.mul[2]} 0 ${g.add[2]} 0 0 0 1 0`);
  };
  m('lp-g-m', 0);
  m('lp-gw-m', warm);
  m('lp-gi-m', 0, n * 0.35); // lit night igloo: lightly graded so its glow stays warm (as the GL engine)
  let st = document.getElementById('lp-sky-css');
  if (!st) { st = document.createElement('style'); st.id = 'lp-sky-css'; document.head.appendChild(st); }
  const bl = b * (1 - n);
  st.textContent = `#hero{--lp-night:${n};--lp-lights:${l};--lp-blue:${b}}`
    + (n > 0.02 ? `.lp-only-night{display:block;opacity:${n}}` : '')
    + (bl > 0.02 ? `.lp-only-blue{display:block;opacity:${bl}}` : '')
    + (l > 0.3 ? `.lp-only-lit{display:block;opacity:${l}}` : '')
    + (gaze ? '.lp-girl-normal{visibility:hidden}.lp-girl-gaze{display:block}' : '');
}

/**
 * Runs while the HTML is parsed (before first paint and hydration): lights the static stage for the
 * current VN hour (honours ?t=) so it already matches the GL canvas that fades in over it later.
 * It only adds a <style> to <head> and sets the filter matrices (suppressHydrationWarning).
 */
const SKY_PRE = `(function(){try{var T=${JSON.stringify(SKY_TABLE)},G=(${gradeAt.toString()}),A=(${applyStageLight.toString()}),t=new URLSearchParams(location.search).get('t'),h,m=t&&t.match(/(\\d{1,2}):(\\d{2})$/);
if(m)h=+m[1]+m[2]/60;else{var p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});h=+p.hour+p.minute/60}
h=(h%24+24)%24;var i=Math.floor(h*6),f=h*6-i,a=T[i],b=T[i+1],v=[0,1,2].map(function(k){return a[k]+(b[k]-a[k])*f});
A(G,v[0],v[1],v[2],v[0]>${GAZE_NIGHT},${WARM})}catch(e){}})()`;

const srcSet = (k: Key) => widths(k).map((w) => `${spriteUrl(k, w)} ${w}w`).join(', ');

const PORT_MQ = '(max-aspect-ratio: 85/100)';
const LAND_MQ = '(min-aspect-ratio: 85/100)';
/** 1×1 transparent gif: what the hidden stage's eager layers resolve to. */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

function Layer({ mode, p, className, priority }: { mode: Mode; p: Placement; className?: string; priority?: boolean }) {
  const [fw] = LAYOUT[mode].frame;
  // share of the viewport width the layer covers (portrait stage shows ~1070 of 1300 frame px)
  const vw = Math.max(8, Math.round((p.w / (mode === 'land' ? fw : 1070)) * 100));
  const ws = widths(p.key);
  // high-dpr phones: ask for ~1.5x (soft painted layers), not 2-3x
  const sizes = `(min-resolution: 2.5dppx) ${Math.round(vw * 0.5)}vw, (min-resolution: 1.75dppx) ${Math.round(vw * 0.75)}vw, ${vw}vw`;
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={spriteUrl(p.key, ws[0])}
      srcSet={srcSet(p.key)}
      sizes={sizes}
      alt=""
      draggable={false}
      fetchPriority={priority ? 'high' : 'low'}
      // priority layers (LCP) load eagerly; the <picture> below gives the stage hidden by the
      // media query a 1×1 data URI instead, so phones never download the landscape copy (and back).
      // Everything else is lazy (the hidden stage then never downloads it at all).
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      style={priority ? undefined : boxStyle(mode, p)}
      className={`select-none ${priority ? 'block h-full w-full' : className ?? ''}`}
    />
  );
  if (!priority) return img;
  return (
    <picture style={boxStyle(mode, p)} className={className}>
      <source media={mode === 'land' ? PORT_MQ : LAND_MQ} srcSet={BLANK} />
      {img}
    </picture>
  );
}

/** Blue-hour sky as SKY_FS paints it (cobalt → indigo, rose band low), over the day sky. */
/** frame-px box → % style (igloo ground blobs); same soft ellipses as critters.ts */
const pct = (mode: Mode, b: [number, number, number, number], bg: string): React.CSSProperties => {
  const [fw, fh] = LAYOUT[mode].frame;
  return { position: 'absolute', left: `${(b[0] / fw) * 100}%`, top: `${(b[1] / fh) * 100}%`, width: `${(b[2] / fw) * 100}%`, height: `${(b[3] / fh) * 100}%`, background: bg };
};
const BLOB = (rgb: string, core: number, a: number) => `radial-gradient(closest-side, rgba(${rgb},${a}) 0%, rgba(${rgb},${a * 0.75}) ${core * 100}%, rgba(${rgb},0) 100%)`;

const BLUE_SKY = 'linear-gradient(180deg, #21336f 0%, #44509a 36%, #8a78b0 55%, #9179b0 62%, #9179b0 100%)';

function Stage({ mode }: { mode: Mode }) {
  const lay = LAYOUT[mode].layers;
  return (
    <div className={`lp-stage lp-stage-${mode}`} data-mode={mode}>
      {ORDER.map((id) => {
        const p = lay[id];
        if (id === 'sky') {
          return [
            <Layer key="sky" mode={mode} p={p} priority />,
            <div key="sky-blue" className="lp-only-blue" style={{ ...boxStyle(mode, p), background: BLUE_SKY }} />,
            <Layer key="sky-night" mode={mode} p={{ ...p, key: p.key.replace('sky-day', 'sky-night') as Key }} className="lp-only-night" />,
          ];
        }
        if (id === 'cabin') {
          return [
            <Layer key="cabin-dark" mode={mode} p={{ ...p, key: 'cabin-dark' }} className="lp-shade" />,
            // lit painting only through the window / fairy-light mask, like the GL cabin
            <Layer key="cabin" mode={mode} p={p} className="lp-only-lit lp-cabin-lit" />,
          ];
        }
        if (id === 'igloo') {
          // day painting graded; the lit night painting (same outline) + its fairy lights fade in over it
          const gr = iglooGround(p);
          return [
            <div key="igloo-shadow" className="lp-shade" style={pct(mode, gr.shadow, BLOB('60,72,104', 0.35, 0.3))} />,
            <div key="igloo-glow" className="lp-only-night" style={pct(mode, gr.glow, BLOB('255,196,112', 0.2, 0.55))} />,
            <Layer key="igloo" mode={mode} p={p} className="lp-shade" />,
            <Layer key="igloo-night" mode={mode} p={{ ...p, key: 'igloo-night' }} className="lp-only-night lp-shade-igloo" />,
            ...(['igloo-lights-0', 'igloo-lights-1', 'igloo-lights-2'] as const).map((k) => (
              <Layer key={k} mode={mode} p={{ ...p, key: k }} className="lp-only-night" />
            )),
            <div key="igloo-drift" className="lp-shade" style={pct(mode, gr.drift, BLOB('246,248,252', 0.55, 0.9))} />,
          ];
        }
        if (id === 'girl') {
          // both frames: the night 'gaze' one is display:none by day (so lazy = never fetched) and
          // replaces the normal frame outright at night (never both: the heads sit differently)
          return [
            <Layer key="girl" mode={mode} p={p} priority className="lp-shade-warm lp-girl-normal" />,
            <Layer key="girl-gaze" mode={mode} p={{ ...p, key: 'girl-gaze' }} className="lp-shade-warm lp-girl-gaze" />,
          ];
        }
        return <Layer key={id} mode={mode} p={p} priority={id === 'lake'} className={id === 'poodle' ? 'lp-shade-warm' : 'lp-shade'} />;
      })}
    </div>
  );
}

/**
 * The painted Lapland scene: static DOM stages (LCP, reduced motion, no
 * WebGL2) for landscape + portrait, shaded for the current hour with CSS; after
 * idle the WebGL engine takes over the whole hero and hides them.
 */
export default function LaplandScene() {
  const ref = useRef<HTMLDivElement>(null);
  const [fallbackFx, setFallbackFx] = useState(false);

  useEffect(() => {
    const root = ref.current;
    const hero = root?.closest<HTMLElement>('#hero');
    if (!root || !hero) return;
    const apply = () => {
      const s = currentSky();
      hero.dataset.phase = s.phase;
      hero.dataset.aurora = s.aurora > 0.3 ? 'on' : 'off';
      applyStageLight(gradeAt, s.night, s.blue, s.lights, s.night > GAZE_NIGHT, WARM);
    };
    apply();
    const tick = window.setInterval(apply, 60_000);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const params = new URLSearchParams(window.location.search);
    const quiet = localStorage.getItem('lp-quiet') === '1';
    if (reduced || quiet) return () => window.clearInterval(tick);
    if (params.get('gl') === '0' || typeof WebGL2RenderingContext === 'undefined') {
      setFallbackFx(true);
      return () => window.clearInterval(tick);
    }

    let disposed = false;
    let cleanup = () => {};
    let idleId = 0;
    const start = async () => {
      const { startLaplandGL } = await import('./engine');
      if (disposed) return;
      const h = await startLaplandGL(hero, root, { force: params.get('gl') === 'force' }).catch((e) => {
        console.warn('[lapland-gl]', e);
        return null;
      });
      if (disposed) { h?.dispose(); return; }
      if (h) cleanup = h.dispose;
      else setFallbackFx(true);
    };
    const whenIdle = () => {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idleId = ric(() => { if (!disposed) start(); }, { timeout: 2500 } as IdleRequestOptions);
    };
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle, { once: true });
    const onQuiet = () => { cleanup(); cleanup = () => {}; };
    window.addEventListener('lp-quiet', onQuiet);
    return () => {
      disposed = true;
      window.clearInterval(tick);
      window.removeEventListener('load', whenIdle);
      window.removeEventListener('lp-quiet', onQuiet);
      window.cancelIdleCallback?.(idleId);
      cleanup();
    };
  }, []);

  return (
    <div ref={ref} className="lp-scene" aria-hidden="true">
      <svg width="0" height="0" className="lp-grade-defs" aria-hidden="true">
        <filter id="lp-g" colorInterpolationFilters="sRGB"><feColorMatrix id="lp-g-m" type="matrix" suppressHydrationWarning /></filter>
        <filter id="lp-gw" colorInterpolationFilters="sRGB"><feColorMatrix id="lp-gw-m" type="matrix" suppressHydrationWarning /></filter>
        <filter id="lp-gi" colorInterpolationFilters="sRGB"><feColorMatrix id="lp-gi-m" type="matrix" suppressHydrationWarning /></filter>
      </svg>
      <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SKY_PRE }} />
      <Stage mode="land" />
      <Stage mode="port" />
      {fallbackFx && (
        <div className="lp-fallback-fx">
          <div className="lp-css-aurora" />
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} className="lp-css-flake" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 1.7) % 12}s`, animationDuration: `${8 + (i % 7)}s`, width: 3 + (i % 5), height: 3 + (i % 5) }} />
          ))}
        </div>
      )}
    </div>
  );
}
