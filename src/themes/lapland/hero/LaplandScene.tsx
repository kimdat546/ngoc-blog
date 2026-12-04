'use client';

import { useEffect, useRef, useState } from 'react';
import { LAYOUT, ORDER, Mode, boxStyle, spriteUrl, widths, Key, Placement } from './layout';
import { currentSky } from './daycycle';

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
        return <Layer key={id} mode={mode} p={p} priority={id === 'lake' || id === 'girl'} className="lp-shade" />;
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
