'use client';

import { useEffect, useRef, useState } from 'react';
import { LAYOUT, ORDER, Mode, boxStyle, spriteUrl, widths, Key, Placement } from './layout';
import { currentSky, skyAt } from './daycycle';

/** Ngọc looks up at the sky when the night is this deep (same rule as the GL engine). */
export const GAZE_NIGHT = 0.6;
/** Hours (VN) with the gaze frame, as [from, to) ranges at minute resolution, for the pre-paint script. */
const GAZE_RANGES: [number, number][] = (() => {
  const out: [number, number][] = [];
  let start = -1;
  for (let m = 0; m <= 1440; m++) {
    const on = m < 1440 && skyAt(m / 60).night > GAZE_NIGHT;
    if (on && start < 0) start = m;
    if (!on && start >= 0) { out.push([start / 60, m / 60]); start = -1; }
  }
  return out;
})();
/**
 * Runs while the HTML is parsed (before first paint, before hydration): picks the girl frame for
 * the current VN hour (honours ?t=) so the static stage never switches heads right after load.
 * It only adds a <style> to <head> (React tolerates extra head nodes); LaplandScene removes it
 * once it owns #hero[data-gaze].
 */
const GAZE_PRE = `(function(){try{var R=${JSON.stringify(GAZE_RANGES)},t=new URLSearchParams(location.search).get('t'),h,m=t&&t.match(/(\d{1,2}):(\d{2})$/);
if(m)h=+m[1]+m[2]/60;else{var p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});h=+p.hour+p.minute/60}
for(var i=0;i<R.length;i++)if(h>=R[i][0]&&h<R[i][1]){var s=document.createElement('style');s.id='lp-gaze-pre';s.textContent='.lp-girl-normal{visibility:hidden}.lp-girl-gaze{display:block}';document.head.appendChild(s);break}}catch(e){}})()`;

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

function Stage({ mode, night, lit }: { mode: Mode; night: boolean; lit: boolean }) {
  const lay = LAYOUT[mode].layers;
  return (
    <div className={`lp-stage lp-stage-${mode}`} data-mode={mode}>
      {ORDER.map((id) => {
        const p = lay[id];
        if (id === 'sky') {
          return [
            <Layer key="sky" mode={mode} p={p} priority />,
            night ? <Layer key="sky-night" mode={mode} p={{ ...p, key: p.key.replace('sky-day', 'sky-night') as Key }} className="lp-only-night" /> : null,
          ];
        }
        if (id === 'cabin') {
          return [
            <Layer key="cabin-dark" mode={mode} p={{ ...p, key: 'cabin-dark' }} className="lp-shade" />,
            lit ? <Layer key="cabin" mode={mode} p={p} className="lp-only-lit" /> : null,
          ];
        }
        if (id === 'girl') {
          // both frames: the night 'gaze' one is display:none by day (so lazy = never fetched) and
          // replaces the normal frame outright at night (never both: the heads sit differently)
          return [
            <Layer key="girl" mode={mode} p={p} priority className="lp-shade lp-girl-normal" />,
            <Layer key="girl-gaze" mode={mode} p={{ ...p, key: 'girl-gaze' }} className="lp-shade lp-girl-gaze" />,
          ];
        }
        return <Layer key={id} mode={mode} p={p} priority={id === 'lake'} className="lp-shade" />;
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
  // night sky / lit cabin only load when the hour needs them (not in daytime first load)
  const [need, setNeed] = useState({ night: false, lit: false });

  useEffect(() => {
    const root = ref.current;
    const hero = root?.closest<HTMLElement>('#hero');
    if (!root || !hero) return;
    const apply = () => {
      const s = currentSky();
      hero.dataset.phase = s.phase;
      hero.style.setProperty('--lp-night', String(s.night));
      hero.style.setProperty('--lp-lights', String(s.lights));
      hero.style.setProperty('--lp-blue', String(s.blue));
      hero.dataset.aurora = s.aurora > 0.3 ? 'on' : 'off';
      hero.dataset.gaze = s.night > GAZE_NIGHT ? '1' : '0';
      document.getElementById('lp-gaze-pre')?.remove();
      setNeed({ night: s.night > 0.02, lit: s.lights > 0.3 });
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
      <script dangerouslySetInnerHTML={{ __html: GAZE_PRE }} />
      <Stage mode="land" night={need.night} lit={need.lit} />
      <Stage mode="port" night={need.night} lit={need.lit} />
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
