'use client';

import { useEffect, useRef } from 'react';
import { preload } from 'react-dom';
import { L, ORDER, FRAME, boxStyle, widths, baseOf, Placement, Key } from './layout';
import { hourParam } from '../gl/core';

/** Photo width hint: ~58vw on desktop, full width on phones. */
const sizes = (p: Placement) => {
  const f = p.w / FRAME.w;
  return `(min-width: 1024px) ${Math.round(f * 62)}vw, ${Math.round(f * 104)}vw`;
};
const srcSet = (key: Key, ext: string) => widths(key).map((w) => `${baseOf(key)}/${key}-${w}.${ext} ${w}w`).join(', ');

function Layer({ p, priority, className, lazy }: { p: Placement; priority?: boolean; className?: string; lazy?: boolean }) {
  const ws = widths(p.key);
  return (
    <picture style={boxStyle(p)} className={className}>
      <source type="image/avif" srcSet={srcSet(p.key, 'avif')} sizes={sizes(p)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${baseOf(p.key)}/${p.key}-${ws[Math.min(1, ws.length - 1)]}.webp`}
        srcSet={srcSet(p.key, 'webp')}
        sizes={sizes(p)}
        alt=""
        draggable={false}
        fetchPriority={priority ? 'high' : 'low'}
        decoding={priority ? undefined : 'async'}
        loading={lazy ? 'lazy' : undefined}
        className="block h-full w-full select-none"
      />
    </picture>
  );
}

/**
 * The painting inside the taped photo. Static DOM layers first (LCP-safe,
 * reduced-motion, no-WebGL fallback); after idle the WebGL engine takes over
 * the whole hero (`hero` = the section) and hides these layers.
 */
export default function LadakhScene() {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const photo = stage?.parentElement;
    const hero = stage?.closest<HTMLElement>('#hero');
    if (!stage || !photo || !hero) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('gl') === '0' || typeof WebGL2RenderingContext === 'undefined') return;

    let disposed = false;
    let cleanup = () => {};
    let idleId = 0;
    const start = async () => {
      const { startLadakhGL } = await import('./engine');
      if (disposed) return;
      const h = await startLadakhGL(hero, photo, stage, {
        hour: hourParam(),
        force: params.get('gl') === 'force',
        onFail: () => {},
      }).catch((e) => { console.warn('[ladakh-gl]', e); return null; });
      if (disposed) { h?.dispose(); return; }
      if (h) cleanup = h.dispose;
    };
    const whenIdle = () => {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idleId = ric(() => { if (!disposed) start(); }, { timeout: 2500 } as IdleRequestOptions);
    };
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle, { once: true });
    return () => {
      disposed = true;
      window.removeEventListener('load', whenIdle);
      window.cancelIdleCallback?.(idleId);
      cleanup();
    };
  }, []);

  preload(`${baseOf('sky-day')}/sky-day-${widths('sky-day')[2]}.avif`, {
    as: 'image', type: 'image/avif', fetchPriority: 'high', imageSrcSet: srcSet('sky-day', 'avif'), imageSizes: sizes(L.sky),
  });

  return (
    <div ref={stageRef} className="lk-stage" aria-hidden="true">
      {ORDER.map((k) => (
        <Layer key={k} p={L[k]} priority={k === 'sky'} />
      )).flatMap((el, i) => (ORDER[i] === 'sky' ? [el, <Layer key="sky-night" p={{ ...L.sky, key: 'sky-night' }} className="lk-night" lazy />] : [el]))}
    </div>
  );
}
