'use client';

import { useEffect, useRef } from 'react';
import { L, Placement, boxStyle, widths, FRAME } from './layout';

const BASE = '/images/hero';

/** Rendered-width hint: stage is max(104vw, 104·16/9 svh) wide (see .hero-stage). */
function sizes(p: Placement) {
  const f = (p.w / FRAME.w) * 1.04;
  // Phones only see ~1/4 of the stage width at 2–3× DPR; ask for ~half the
  // true pixel width there (painted art tolerates it) to keep the payload small.
  return `(max-width: 767px) ${Math.round(f * 80)}vh, max(${Math.round(f * 100)}vw, ${Math.round(f * 178)}vh)`;
}

function Img({ p, className, alt = '', style, priority, lazy }: {
  p: Placement; className?: string; alt?: string; style?: React.CSSProperties; priority?: boolean; lazy?: boolean;
}) {
  const ws = widths(p.key);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${BASE}/${p.key}-${ws[ws.length - 1]}.webp`}
      srcSet={ws.map((w) => `${BASE}/${p.key}-${w}.webp ${w}w`).join(', ')}
      sizes={sizes(p)}
      alt={alt}
      draggable={false}
      decoding="async"
      fetchPriority={priority ? 'high' : lazy ? 'low' : undefined}
      loading={lazy ? 'lazy' : undefined}
      className={`block w-full h-full select-none ${className ?? ''}`}
      style={style}
    />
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

    import('animejs').then(({ animate, engine, utils }) => {
      if (disposed) return;
      const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
      const qa = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const anims: { pause(): unknown; play?(): unknown; revert?(): unknown }[] = [];

      // ---- shared wind (read by the rAF loop) + gusts
      const wind = { v: 0, gust: 0 };
      anims.push(animate(wind, { v: [-1, 1], duration: 4200, ease: 'inOutSine', loop: true, alternate: true }));
      anims.push(animate(wind, { gust: [0, 1, 0], duration: 2600, delay: 5000, loopDelay: 7000, ease: 'inOutQuad', loop: true }));

      // ---- clouds drift very slowly
      anims.push(animate(q('.hero-cloud-a'), { x: ['-4%', '6%'], duration: 70000, ease: 'inOutSine', loop: true, alternate: true }));
      anims.push(animate(q('.hero-cloud-b'), { x: ['5%', '-6%'], duration: 90000, ease: 'inOutSine', loop: true, alternate: true }));

      // ---- dragon: right → left across the sky on a wavy path
      if (!mobile) {
        const dragon = q('.hero-dragon');
        anims.push(animate(dragon, { x: ['780%', '-130%'], duration: 75000, ease: 'linear', loop: true }));
        anims.push(animate(q('.hero-dragon-bob'), {
          y: ['-22%', '26%'], rotate: [-4, 5], duration: 6800, ease: 'inOutSine', loop: true, alternate: true,
        }));
      }

      // ---- cloud pup floats
      anims.push(animate(q('.hero-pup'), { y: ['-5%', '6%'], rotate: [-2.5, 2], duration: 3400, ease: 'inOutSine', loop: true, alternate: true }));

      // ---- falling wisteria petals
      const stageH = () => el.getBoundingClientRect().height;
      qa('.hero-petal').slice(0, mobile ? 4 : PETALS).forEach((p, i) => {
        const fall = () => {
          const h = stageH();
          utils.set(p, { opacity: 0, x: 0, y: 0, rotate: utils.random(0, 360) });
          anims.push(animate(p, {
            opacity: [{ to: 0.9, duration: 800 }, { to: 0.9, duration: 7000 }, { to: 0, duration: 1200 }],
            y: h * utils.random(0.22, 0.34),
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
      const swayGrass = q('.hero-grass');
      const swayTree = q('.hero-tree-group');
      const spirit = q('.hero-spirit');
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
        swayGrass.style.transform = `skewX(${(w * 1.4).toFixed(3)}deg)`;
        swayTree.style.transform = `skewX(${(w * 0.45).toFixed(3)}deg)`;
        spirit.style.transform = `rotate(${(mouse.x * 7 - w * 1.5).toFixed(2)}deg)`;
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

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={root} className="hero-scene absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="hero-stage">
        <Plane depth={0.04}>
          <div style={boxStyle(L.sky)}><Img p={L.sky} priority /></div>
        </Plane>

        <Plane depth={0.1} className="max-md:hidden">
          <div className="hero-dragon" style={boxStyle(L.dragon)}>
            <div className="hero-dragon-bob w-full h-full"><Img p={L.dragon} lazy /></div>
          </div>
        </Plane>

        <Plane depth={0.14}>
          <div className="hero-cloud-a" style={boxStyle(L.cloudA)}><Img p={L.cloudA} lazy /></div>
          <div className="hero-cloud-b" style={boxStyle(L.cloudB)}><Img p={L.cloudB} lazy /></div>
        </Plane>

        <Plane depth={0.3}>
          <div style={boxStyle(L.hills)}><Img p={L.hills} /></div>
        </Plane>

        <Plane depth={0.55}>
          <div className="hero-tree-group origin-bottom" style={boxStyle(L.tree)}>
            <Img p={L.tree} priority />
            <div className="absolute" style={boxStyle(L.cat, L.tree)}>
              <Img p={L.cat} />
              <Img
                p={{ ...L.cat, key: 'cat-closed' }}
                className="hero-cat-closed absolute inset-0 opacity-0"
                lazy
              />
            </div>
          </div>
          {Array.from({ length: PETALS }, (_, i) => (
            <span
              key={i}
              className="hero-petal"
              style={{ left: `${58 + ((i * 37) % 30)}%`, top: `${34 + ((i * 13) % 14)}%` }}
            />
          ))}
        </Plane>

        <Plane depth={0.7}>
          <div style={boxStyle(L.girl)}><Img p={L.girl} /></div>
          <div className="hero-pup" style={boxStyle(L.pup)}><Img p={L.pup} /></div>
        </Plane>

        <Plane depth={0.95}>
          <div className="hero-grass origin-bottom" style={boxStyle(L.grass)}><Img p={L.grass} priority /></div>
          <div className="hero-spirit origin-bottom" style={boxStyle(L.spirit)}><Img p={L.spirit} /></div>
        </Plane>
      </div>
      {/* soft shade behind the headline so it reads over white clouds */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_55%_50%_at_18%_38%,rgba(14,38,62,0.42),transparent_70%)] max-md:bg-[radial-gradient(ellipse_90%_40%_at_50%_24%,rgba(14,38,62,0.42),transparent_70%)]" />
      <div className="hero-grain" />
    </div>
  );
}
