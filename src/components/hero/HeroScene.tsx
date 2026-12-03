'use client';

import { useEffect, useRef } from 'react';
import { preload } from 'react-dom';
import { L, Placement, boxStyle, tuftStyle, widths, FRAME } from './layout';

const BASE = '/images/hero';

/**
 * Rendered-width hint. Landscape: the stage is max(104vw, 186vh) wide.
 * Portrait: the stage is ~4× the viewport width but only ~¼ shows; we ask for ~1× so phones
 * (2–3× DPR) don't pull desktop-sized files; painted art tolerates it.
 */
function sizes(p: Placement) {
  const f = p.w / FRAME.w;
  return `(orientation: portrait) ${Math.round(f * 100)}vw, max(${Math.round(f * 104)}vw, ${Math.round(f * 186)}vh)`;
}
// Portrait shows ~¼ of the sky; ~110vw of pixels is plenty for soft clouds.
const SKY_SIZES = `(orientation: portrait) 110vw, max(104vw, 186vh)`;

const srcSet = (key: string, ws: number[], ext: string) => ws.map((w) => `${BASE}/${key}-${w}.${ext} ${w}w`).join(', ');

function Img({ p, className, priority, lazy, sizesOverride }: {
  p: Placement; className?: string; priority?: boolean; lazy?: boolean; sizesOverride?: string;
}) {
  const ws = widths(p.key);
  const sz = sizesOverride ?? sizes(p);
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(p.key, ws, 'avif')} sizes={sz} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${BASE}/${p.key}-${ws[Math.min(1, ws.length - 1)]}.webp`}
        srcSet={srcSet(p.key, ws, 'webp')}
        sizes={sz}
        alt=""
        draggable={false}
        decoding={priority ? undefined : "async"}
        fetchPriority={priority ? 'high' : 'low'}
        loading={lazy ? 'lazy' : undefined}
        className={`block w-full h-full select-none ${className ?? ''}`}
      />
    </picture>
  );
}

/** A full-stage parallax plane; children are positioned in stage %. */
function Plane({ depth, children, className }: { depth: number; children: React.ReactNode; className?: string }) {
  return (
    <div data-depth={depth} className={`hero-plane absolute inset-0 will-change-transform ${className ?? ''}`}>
      {children}
    </div>
  );
}

const PETALS = 9;

export default function HeroScene() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let disposed = false;
    let cleanup = () => {};
    let idleId = 0;

    // Start motion only once the page has loaded and the main thread is idle,
    // so neither WebGL nor anime.js competes with first paint (LCP = headline).
    // Preferred: one WebGL2 canvas compositing the painted layers; falls back
    // to the DOM/anime.js motion when WebGL2 is missing or software-only.
    const start = async () => {
      const params = new URLSearchParams(window.location.search);
      const m = params.get('t')?.match(/^(\d{1,2}):(\d{2})$/);
      const hour = m ? Number(m[1]) + Number(m[2]) / 60 : null;
      if (params.get('gl') !== '0' && typeof WebGL2RenderingContext !== 'undefined') {
        const stage = el.querySelector<HTMLElement>('.hero-stage')!;
        const { startHeroGL } = await import('./gl/engine');
        if (disposed) return;
        const handle = await startHeroGL(el, stage, {
          hour,
          force: params.get('gl') === 'force',
          onFail: () => { if (!disposed) startDom(); },
        }).catch((e) => { console.warn('[hero-gl]', e); return null; });
        if (disposed) { handle?.dispose(); return; }
        if (handle) { cleanup = handle.dispose; return; }
      }
      startDom();
    };

    const startDom = () => import('animejs').then(({ animate, engine, utils }) => {
      if (disposed) return;
      const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
      const qa = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
      const mobile = window.matchMedia('(orientation: portrait)').matches;
      const anims: { pause(): unknown; play?(): unknown; revert?(): unknown }[] = [];

      // ---- shared wind (read by the rAF loop) + gusts
      const wind = { v: 0, gust: 0 };
      anims.push(animate(wind, { v: [-1, 1], duration: 4200, ease: 'inOutSine', loop: true, alternate: true }));
      anims.push(animate(wind, { gust: [0, 1, 0], duration: 2600, delay: 5000, loopDelay: 7000, ease: 'inOutQuad', loop: true }));

      // ---- clouds drift very slowly
      anims.push(animate(q('.hero-cloud-a'), { x: ['-4%', '6%'], duration: 70000, ease: 'inOutSine', loop: true, alternate: true }));

      // ---- dragon: left → right (the art faces right) on a gently wavy line
      if (!mobile) {
        const dragon = q('.hero-dragon');
        anims.push(animate(dragon, { x: ['-110%', '520%'], duration: 70000, ease: 'linear', loop: true }));
        anims.push(animate(q('.hero-dragon-bob'), {
          y: ['-30%', '30%'], rotate: [-1.5, 1.5], duration: 6800, ease: 'inOutSine', loop: true, alternate: true,
        }));
      }

      // ---- cloud pup floats
      anims.push(animate(qa('.hero-pup'), { y: ['-5%', '6%'], rotate: [-2.5, 2], duration: 3400, ease: 'inOutSine', loop: true, alternate: true }));

      // ---- falling wisteria petals
      const stageH = () => el.getBoundingClientRect().height;
      qa('.hero-petal').slice(0, mobile ? 4 : PETALS).forEach((p, i) => {
        const fall = () => {
          const h = stageH();
          utils.set(p, { opacity: 0, x: 0, y: 0, rotate: utils.random(0, 360) });
          anims.push(animate(p, {
            opacity: [{ to: 0.9, duration: 800 }, { to: 0.9, duration: 7000 }, { to: 0, duration: 1200 }],
            y: h * utils.random(0.3, 0.5),
            x: [{ to: utils.random(-60, -20) }, { to: utils.random(-140, -60) }],
            rotate: `+=${utils.random(180, 540)}`,
            duration: 9000,
            delay: i * 1400 + utils.random(0, 4000),
            ease: 'inOutSine',
            onComplete: () => !disposed && fall(),
          }));
        };
        fall();
      });

      // ---- cat blink (swap the two aligned frames)
      const closed = q('.hero-cat-closed');
      let blinkT = 0;
      const blink = () => {
        blinkT = window.setTimeout(() => {
          if (!running) return blink();
          closed.style.opacity = '1';
          window.setTimeout(() => {
            closed.style.opacity = '0';
            // sometimes a double blink
            if (Math.random() < 0.25) window.setTimeout(() => { closed.style.opacity = '1'; window.setTimeout(() => (closed.style.opacity = '0'), 120); }, 160);
          }, 140);
          blink();
        }, utils.random(2200, 6500));
      };
      blink();

      // ---- one rAF loop: parallax (mouse + scroll), wind skew, spirit tilt
      const planes = qa('.hero-plane').map((n) => ({ n, d: Number(n.dataset.depth) }));
      const swayGrass = qa('.hero-grass');
      const swayTree = q('.hero-tree-group');
      const spirits = qa('.hero-spirit');
      const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener('pointermove', onMove, { passive: true });

      let raf = 0;
      let running = true;
      const tick = () => {
        mouse.x += (mouse.tx - mouse.x) * 0.06;
        mouse.y += (mouse.ty - mouse.y) * 0.06;
        const sy = Math.min(window.scrollY, window.innerHeight);
        for (const { n, d } of planes) {
          const tx = -mouse.x * d * 28;
          const ty = -mouse.y * d * 10 + sy * (1 - d) * 0.35;
          n.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
        }
        const w = wind.v * 0.6 + wind.gust * 0.9;
        const gs = `skewX(${(w * 1.4).toFixed(3)}deg)`;
        for (const g of swayGrass) g.style.transform = gs;
        swayTree.style.transform = `skewX(${(w * 0.45).toFixed(3)}deg)`;
        const sr = `rotate(${(mouse.x * 7 - w * 1.5).toFixed(2)}deg)`;
        for (const sp of spirits) sp.style.transform = sr;
        raf = requestAnimationFrame(tick);
      };

      const setRunning = (on: boolean) => {
        if (on === running) return;
        running = on;
        el.dataset.paused = String(!on);
        if (on) {
          engine.resume();
          raf = requestAnimationFrame(tick);
        } else {
          engine.pause();
          cancelAnimationFrame(raf);
        }
      };
      raf = requestAnimationFrame(tick);

      let visible = true;
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        setRunning(visible && !document.hidden);
      });
      io.observe(el);
      const onVis = () => setRunning(visible && !document.hidden);
      document.addEventListener('visibilitychange', onVis);

      el.dataset.animated = 'true';
      cleanup = () => {
        cancelAnimationFrame(raf);
        clearTimeout(blinkT);
        io.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('pointermove', onMove);
        anims.forEach((a) => a.revert?.() ?? a.pause());
        engine.resume();
      };
    });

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

  // Only the sky is preloaded/high priority; it is tiny (AVIF ≤ 35 KB).
  const skyWs = widths('sky');
  preload(`${BASE}/sky-${skyWs[2]}.avif`, {
    as: 'image',
    type: 'image/avif',
    fetchPriority: 'high',
    imageSrcSet: srcSet('sky', skyWs, 'avif'),
    imageSizes: SKY_SIZES,
  });

  return (
    <div ref={root} className="hero-scene absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="hero-stage">
        <Plane depth={0.04}>
          <div style={boxStyle(L.sky)}><Img p={L.sky} priority sizesOverride={SKY_SIZES} /></div>
        </Plane>

        <Plane depth={0.1} className="portrait:hidden">
          <div className="hero-dragon" style={boxStyle(L.dragon)}>
            <div className="hero-dragon-bob w-full h-full"><Img p={L.dragon} lazy /></div>
          </div>
        </Plane>

        <Plane depth={0.14} className="portrait:hidden">
          <div className="hero-cloud-a" style={boxStyle(L.cloudA)}><Img p={L.cloudA} lazy /></div>
        </Plane>

        <Plane depth={0.3}>
          <div style={boxStyle(L.hills)}><Img p={L.hills} /></div>
        </Plane>

        <Plane depth={0.55}>
          <div className="hero-tree-group origin-bottom" style={boxStyle(L.tree)}>
            <Img p={L.tree} priority />
            <div className="absolute" style={boxStyle(L.cat, L.tree)}>
              <Img p={L.cat} />
              <Img p={{ ...L.cat, key: 'cat-closed' }} className="hero-cat-closed absolute inset-0 opacity-0" />
            </div>
          </div>
          {Array.from({ length: PETALS }, (_, i) => (
            <span
              key={i}
              className="hero-petal"
              style={{ left: `${60 + ((i * 37) % 34)}%`, top: `${14 + ((i * 13) % 22)}%` }}
            />
          ))}
        </Plane>

        <Plane depth={0.7}>
          <div className="hero-pup portrait:hidden" style={boxStyle(L.pup)}><Img p={L.pup} /></div>
          <div className="portrait:hidden" style={boxStyle(L.girl)}><Img p={L.girl} /></div>
          <div className="hero-pup landscape:hidden" style={boxStyle(L.pupPortrait)}><Img p={L.pupPortrait} /></div>
          <div className="landscape:hidden" style={boxStyle(L.girlPortrait)}><Img p={L.girlPortrait} /></div>
        </Plane>

        <Plane depth={0.95}>
          <div className="hero-grass origin-bottom" style={boxStyle(L.grass)}><Img p={L.grass} /></div>
          <div className="hero-spirit origin-bottom portrait:hidden" style={boxStyle(L.spirit)}><Img p={L.spirit} /></div>
          <div className="hero-grass origin-bottom portrait:hidden" style={tuftStyle(L.spirit)}><Img p={L.grass} /></div>
          <div className="hero-spirit origin-bottom landscape:hidden" style={boxStyle(L.spiritPortrait)}><Img p={L.spiritPortrait} /></div>
          <div className="hero-grass origin-bottom landscape:hidden" style={tuftStyle(L.spiritPortrait)}><Img p={L.grass} /></div>
        </Plane>
      </div>
      {/* soft shade behind the headline so it reads over white clouds */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_55%_50%_at_18%_38%,rgba(14,38,62,0.42),transparent_70%)] portrait:bg-[radial-gradient(ellipse_90%_32%_at_50%_22%,rgba(14,38,62,0.35),transparent_70%)]" />
      {/* extra shade at night (--night is set by the WebGL engine) */}
      <div className="absolute inset-0 pointer-events-none opacity-[var(--night,0)] bg-[radial-gradient(ellipse_60%_55%_at_20%_40%,rgba(6,10,30,0.5),transparent_72%)] portrait:bg-[radial-gradient(ellipse_100%_38%_at_50%_24%,rgba(6,10,30,0.45),transparent_72%)]" />
      <div className="hero-grain" />
    </div>
  );
}
