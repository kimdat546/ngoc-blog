'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import assets from './assets.json';
import { LAYOUT, Mode, DEPTH, boxStyle, spriteUrl, ver, BASE } from './layout';

/**
 * Hero scene 2: inside the cabin (feedback 07/12 #5, owner review 23:22). Hovering / focusing the cabin
 * swings its door open with warm light spilling onto the snow (CabinDoor); clicking, tapping or Enter zooms into it and opens a warm room: a Christmas tree in the middle covered in
 * twinkling lights, presents under it, Ngọc next to the white poodle with her tea, a flickering fire.
 * Way back: the mouse leaving the hero, a tap outside it, the close button or Escape. Keyboard: the
 * cabin is a real button. Reduced motion: no zoom, no twinkle/flicker, instant swap.
 *
 * Art: the owner's painted interior (`interior*.png` / `interior-portrait*.png` → `interior` /
 * `interior-port` via scripts/hero-lapland-assets.py, which also finds the fairy lights + fire for the
 * overlay). Until it exists, a placeholder room built from the painted sprites is shown.
 */

type Art = { box: number[]; widths: number[]; lights?: number[][]; fire?: number[] };
const LAYERS = assets.layers as Record<string, Art | undefined>;
const ART: Record<Mode, { key: string; art: Art } | null> = {
  land: LAYERS.interior ? { key: 'interior', art: LAYERS.interior } : null,
  port: LAYERS['interior-port'] ? { key: 'interior-port', art: LAYERS['interior-port'] } : LAYERS.interior ? { key: 'interior', art: LAYERS.interior } : null,
};

/** cabin hit area: the log walls + roof of the painting (u0, v0, u1, v1 of the cabin crop) */
const HIT = [0.14, 0.12, 0.92, 0.94];

/** placeholder room, frame px of each hero frame */
const ROOM: Record<Mode, {
  floor: number; window: number[]; fire: number[]; rug: number[];
  tree: number[]; girl: number[]; poodle: number[]; gifts: [string, number, number, number][];
}> = {
  land: {
    floor: 1130, window: [2060, 300, 420, 600], fire: [260, 520, 560, 660], rug: [700, 1200, 1700, 300],
    tree: [1376, 1290, 1080], girl: [1640, 735, 600], poodle: [2200, 1000, 250],
    gifts: [['gift-red', 1060, 1300, 150], ['gift-stripe', 1530, 1310, 130], ['gift-blue', 1185, 1345, 110], ['gift-gold', 960, 1340, 100]],
  },
  port: {
    floor: 1560, window: [850, 330, 360, 520], fire: [40, 1050, 440, 560], rug: [80, 1620, 1140, 260],
    tree: [600, 1600, 1100], girl: [420, 1660, 560], poodle: [950, 1930, 220],
    gifts: [['gift-red', 300, 1640, 150], ['gift-stripe', 830, 1650, 120], ['gift-blue', 190, 1700, 100]],
  },
};

/** deterministic pseudo-random */
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** fairy lights on the painted tree (u, v of the tree box), along its garland swags */
const TREE_BULBS = Array.from({ length: 46 }, (_, i) => {
  const v = 0.2 + 0.62 * ((i + rnd(i) * 0.8) / 46);
  const half = 0.06 + (v - 0.2) * 0.62;
  const u = 0.5 + (rnd(i + 99) * 2 - 1) * half * 0.92;
  return [u, v, 0.012 + rnd(i + 7) * 0.012, rnd(i + 3) * 2.4, 1.4 + rnd(i + 5) * 1.6] as const;
});
const BULB_COLORS = ['#ffe9a8', '#ffd27a', '#ffb3a0', '#fff4d6', '#ffcf6b'];

const pct = (mode: Mode, x: number, y: number, w: number, h: number): React.CSSProperties => {
  const [fw, fh] = LAYOUT[mode].frame;
  return { position: 'absolute', left: `${(x / fw) * 100}%`, top: `${(y / fh) * 100}%`, width: `${(w / fw) * 100}%`, height: `${(h / fh) * 100}%` };
};

function Bulbs({ list }: { list: readonly (readonly number[])[] }) {
  return (
    <>
      {list.map(([u, v, r, d, t], i) => (
        <i
          key={i}
          className="lp-int-bulb"
          style={{ left: `${u * 100}%`, top: `${v * 100}%`, width: `${Math.max(0.5, r * 100)}%`, color: BULB_COLORS[i % BULB_COLORS.length], animationDelay: `${-(d ?? rnd(i) * 2)}s`, animationDuration: `${t ?? 1.6 + rnd(i + 1) * 1.4}s` }}
        />
      ))}
    </>
  );
}

function Placeholder({ mode }: { mode: Mode }) {
  const R = ROOM[mode];
  const [fw, fh] = LAYOUT[mode].frame;
  const img = (k: string, w: number) => `${BASE}/${k}-${w}.webp`;
  const [tx, tb, th] = R.tree; const tw = th * (800 / 1186);
  const [gx, gy, gw] = R.girl; const gh = gw * (658 / 720);
  const [px, py, pw] = R.poodle; const ph = pw * (497 / 480);
  const [fx, fy, fW, fH] = R.fire;
  return (
    <>
      <div className="lp-int-wall" />
      <div className="lp-int-floor" style={{ top: `${(R.floor / fh) * 100}%` }} />
      <div className="lp-int-window" style={pct(mode, R.window[0], R.window[1], R.window[2], R.window[3])}><span /></div>
      <div className="lp-int-garland" style={{ top: `${(R.window[1] - 90) / fh * 100}%` }}>
        <Bulbs list={Array.from({ length: 22 }, (_, i) => [(i + 0.5) / 22, 0.35 + Math.sin(((i % 11) / 11) * Math.PI) * 0.4, 0.008, rnd(i) * 2, 1.8 + rnd(i + 4)] as const)} />
      </div>
      <div className="lp-int-rug" style={pct(mode, R.rug[0], R.rug[1], R.rug[2], R.rug[3])} />
      <div className="lp-int-hearth" style={pct(mode, fx, fy, fW, fH)}>
        <div className="lp-int-mantel" />
        <div className="lp-int-opening"><div className="lp-int-flame" /><div className="lp-int-flame lp-int-flame-b" /></div>
      </div>
      <div className="lp-int-tree" style={pct(mode, tx - tw / 2, tb - th, tw, th)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img('xmas-tree', 800)} alt="" draggable={false} />
        <Bulbs list={TREE_BULBS} />
      </div>
      {R.gifts.map(([k, x, y, w]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={k} src={img(`xmas-${k}`, 256)} alt="" draggable={false} style={pct(mode, x - w / 2, y - w * 1.07, w, w * 1.07)} />
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={spriteUrl('girl', 720)} alt="" draggable={false} className="lp-int-warm" style={pct(mode, gx, gy, gw, gh)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={spriteUrl('poodle', 480)} alt="" draggable={false} className="lp-int-warm" style={pct(mode, px, py, pw, ph)} />
      <div className="lp-int-firelight" style={{ ['--fx' as string]: `${((fx + fW / 2) / fw) * 100}%`, ['--fy' as string]: `${((fy + fH * 0.75) / fh) * 100}%` }} />
    </>
  );
}

/** small flames painted in interior.png (u, v of the flame base, width in % of the room): lantern, 2 mantel candles */
const FLAMES: [number, number, number][] = [[0.3445, 0.296, 0.9], [0.1145, 0.298, 0.75], [0.2628, 0.366, 0.75]];

/** live fire over the painted one: flame tongues, flicker, rising embers, pulsing glow on the hearth/rug */
function Fire({ box }: { box: number[] }) {
  const [u, v, w, h] = box;
  return (
    <>
      <div className="lp-int-hearthglow" style={{ left: `${(u - w * 0.9) * 100}%`, top: `${(v + h * 0.35) * 100}%`, width: `${w * 2.8 * 100}%`, height: `${h * 1.3 * 100}%` }} />
      <div className="lp-int-fire" style={{ left: `${u * 100}%`, top: `${v * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}>
        {Array.from({ length: 7 }, (_, i) => (
          <i key={i} className="lp-int-tongue" style={{ left: `${22 + i * 9 + (rnd(i + 20) - 0.5) * 6}%`, height: `${38 + rnd(i + 30) * 34 - Math.abs(i - 3) * 5}%`, width: `${13 + rnd(i + 50) * 7}%`, animationDuration: `${0.5 + rnd(i + 60) * 0.5}s, ${1.1 + rnd(i + 70) * 0.9}s`, animationDelay: `${-rnd(i + 80)}s, ${-rnd(i + 90) * 2}s` }} />
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <i key={`e${i}`} className="lp-int-ember" style={{ left: `${28 + rnd(i + 100) * 46}%`, animationDuration: `${1.8 + rnd(i + 110) * 1.8}s`, animationDelay: `${-rnd(i + 120) * 3.6}s`, ['--dx' as string]: `${(rnd(i + 130) - 0.5) * 60}%` }} />
        ))}
      </div>
    </>
  );
}

function Room({ mode }: { mode: Mode }) {
  const a = ART[mode];
  if (!a) return <div className={`lp-int-stage lp-int-stage-${mode}`} data-mode={mode}><Placeholder mode={mode} /></div>;
  const [bw, bh] = [a.art.box[2], a.art.box[3]];
  const fire = a.art.fire;
  const fromLand = mode === 'port' && a.key === 'interior';
  const top = `${BASE}/${a.key}-${a.art.widths[0]}.webp?v=${ver(a.key as never)}`;
  return (
    <>
    {fromLand && <div className="lp-int-backdrop" style={{ backgroundImage: `url(${top})` }} />}
    <div className={`lp-int-stage lp-int-stage-${mode} lp-int-art${fromLand ? ' lp-int-from-land' : ''}`} style={{ aspectRatio: `${bw} / ${bh}`, ['--aw' as string]: bw, ['--ah' as string]: bh }} data-mode={mode}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${BASE}/${a.key}-${a.art.widths[a.art.widths.length - 1]}.webp?v=${ver(a.key as never)}`}
        srcSet={a.art.widths.map((w) => `${BASE}/${a.key}-${w}.webp?v=${ver(a.key as never)} ${w}w`).join(', ')}
        sizes={fromLand ? '190vw' : '100vw'}
        alt=""
        draggable={false}
        className="block h-full w-full"
      />
      <Bulbs list={(a.art.lights ?? []).map(([u, v, r], i) => [u, v, r * 1.3, rnd(i) * 2.4, 1.4 + rnd(i + 5) * 1.6] as const)} />
      {fire && <div className="lp-int-firelight" style={{ ['--fx' as string]: `${(fire[0] + fire[2] / 2) * 100}%`, ['--fy' as string]: `${(fire[1] + fire[3] * 0.6) * 100}%` }} />}
      {fire && a.key === 'interior' && <Fire box={fire} />}
      {a.key === 'interior' && FLAMES.map(([u, v, sz], i) => (
        <i key={i} className="lp-int-candle" style={{ left: `${u * 100}%`, top: `${v * 100}%`, width: `${sz}%`, animationDelay: `${-rnd(i + 40) * 2}s` }}><b /></i>
      ))}
    </div>
    </>
  );
}

/** door of the painted cabin (u0, v0, u1, v1 of the cabin crop) and its two front windows */
const DOOR = [0.671, 0.508, 0.751, 0.858];
const WINDOWS = [[0.172, 0.512, 0.308, 0.738], [0.483, 0.542, 0.597, 0.712]];

/** hover state of the cabin: door swung open on its left hinge, warm room light in the doorway,
 * spilling over the porch onto the snow, windows glowing brighter */
function CabinDoor({ mode }: { mode: Mode }) {
  const b = boxStyle(mode, LAYOUT[mode].layers.cabin);
  const [fw, fh] = LAYOUT[mode].frame;
  const r = (q: number[]) => ({ left: `${q[0] * 100}%`, top: `${q[1] * 100}%`, width: `${(q[2] - q[0]) * 100}%`, height: `${(q[3] - q[1]) * 100}%` });
  const dw = DOOR[2] - DOOR[0], dh = DOOR[3] - DOOR[1];
  return (
    <div className="lp-cabin-fx" aria-hidden="true" style={{ ...b, ['--cw' as string]: (parseFloat(String(b.width)) / 100) * fw, ['--ch' as string]: (parseFloat(String(b.height)) / 100) * fh } as React.CSSProperties}>
      <div className="lp-cabin-spill" style={{ left: `${(DOOR[0] - 0.2) * 100}%`, top: `${(DOOR[3] - 0.07) * 100}%`, width: `${(dw + 0.4) * 100}%`, height: '30%' }} />
      <div className="lp-cabin-snowglow" style={{ left: `${(DOOR[0] - 0.22) * 100}%`, top: `${(DOOR[3] + 0.02) * 100}%`, width: `${(dw + 0.5) * 100}%`, height: '22%' }} />
      {WINDOWS.map((w, i) => <div key={i} className="lp-cabin-win" style={r(w)} />)}
      <div className="lp-cabin-doorway" style={r(DOOR)}>
        {/* the room seen through the doorway: dark jamb, warm depth, firelight flicker, a floor line */}
        <div className="lp-cabin-depth"><i className="lp-cabin-fire" /><i className="lp-cabin-floor" /></div>
        <div className="lp-cabin-jamb" />
        <div className="lp-cabin-leaf">
          <div className="lp-cabin-door" style={{ backgroundImage: `url(${spriteUrl('cabin', 720)})`, backgroundSize: `${100 / dw}% ${100 / dh}%`, backgroundPosition: `${(DOOR[0] / (1 - dw)) * 100}% ${(DOOR[1] / (1 - dh)) * 100}%` }} />
          <div className="lp-cabin-edge" />
        </div>
      </div>
    </div>
  );
}

export default function CabinInterior() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false); // the room is only in the DOM once asked for (its images load then)
  const root = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const lastHit = useRef<HTMLButtonElement | null>(null);
  const intent = useRef(0);
  const parRaf = useRef(0);
  const busy = useRef<{ cancel?: () => void } | null>(null);
  const openRef = useRef(false);

  const animateTo = useCallback(async (to: boolean) => {
    const hero = root.current?.closest<HTMLElement>('#hero');
    const el = room.current;
    if (!hero || !el) return;
    hero.dataset.interior = to ? 'open' : 'closing';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // zoom about the cabin hit area actually shown (land or port)
    const hit = lastHit.current ?? hero.querySelector<HTMLElement>('.lp-cabin-hit:not([hidden])');
    const hr = hero.getBoundingClientRect();
    let ox = 70, oy = 60;
    if (hit) {
      const r = hit.getBoundingClientRect();
      if (r.width) { ox = ((r.left + r.width * 0.45 - hr.left) / hr.width) * 100; oy = ((r.top + r.height * 0.62 - hr.top) / hr.height) * 100; }
    }
    const scene = hero.querySelectorAll<HTMLElement>('.lp-scene, .lp-gl, .lp-hero-copy');
    busy.current?.cancel?.();
    if (reduced) {
      el.style.opacity = to ? '1' : '0';
      el.style.transform = '';
      scene.forEach((s) => { s.style.transform = ''; });
      if (!to) hero.dataset.interior = 'closed';
      return;
    }
    const { animate } = await import('animejs');
    el.style.transformOrigin = `${ox}% ${oy}%`;
    scene.forEach((s) => { s.style.transformOrigin = `${ox}% ${oy}%`; });
    const dur = to ? 900 : 650;
    const a1 = animate(el, to
      ? { opacity: [0, 1], scale: [0.28, 1], filter: ['blur(6px)', 'blur(0px)'], duration: dur, ease: 'outCubic' }
      : { opacity: [1, 0], scale: [1, 0.32], filter: ['blur(0px)', 'blur(4px)'], duration: dur, ease: 'inCubic' });
    const a2 = animate(scene, to
      ? { scale: [1, 2.4], opacity: [1, 0.2], duration: dur, ease: 'inOutCubic' }
      : { scale: [2.4, 1], opacity: [0.2, 1], duration: dur, ease: 'outCubic' });
    busy.current = { cancel: () => { a1.pause(); a2.pause(); } };
    a1.then(() => {
      if (!to) {
        hero.dataset.interior = 'closed';
        scene.forEach((s) => { s.style.transform = ''; s.style.opacity = ''; });
      }
    });
  }, []);

  const setRoom = useCallback((to: boolean, focus = false) => {
    if (openRef.current === to) return;
    openRef.current = to;
    setMounted(true);
    setOpen(to);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      animateTo(to);
      if (to && focus) closeBtn.current?.focus({ preventScroll: true });
      if (!to && focus) lastHit.current?.focus({ preventScroll: true });
    }));
  }, [animateTo]);

  useEffect(() => {
    const hero = root.current?.closest<HTMLElement>('#hero');
    if (!hero) return;
    hero.dataset.interior = 'closed';
    // the room stays open until closed explicitly (close button, Escape); on touch, a tap clearly outside the hero also closes it
    const onDown = (e: PointerEvent) => { if (openRef.current && e.pointerType !== 'mouse' && !hero.contains(e.target as Node)) setRoom(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && openRef.current) setRoom(false, true); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    // dev: ?room=1 opens it right away
    if (new URLSearchParams(location.search).get('room') === '1') window.setTimeout(() => setRoom(true), 600);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(intent.current);
    };
  }, [setRoom]);

  const setDoor = useCallback((to: boolean) => {
    const hero = root.current?.closest<HTMLElement>('#hero');
    if (!hero) return;
    if (to) hero.dataset.cabin = 'open'; else delete hero.dataset.cabin;
    cancelAnimationFrame(parRaf.current);
    if (!to) return;
    // follow the GL engine's mouse parallax (cabin depth) so the door stays on the painted one
    const tick = () => {
      const st = (window as unknown as { __heroGL?: { parX?: number; parY?: number } }).__heroGL;
      hero.style.setProperty('--lp-cab-px', String((st?.parX ?? 0) * DEPTH.cabin));
      hero.style.setProperty('--lp-cab-py', String((st?.parY ?? 0) * DEPTH.cabin * 0.5));
      if (hero.dataset.cabin === 'open') parRaf.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const hitProps = (mode: Mode) => {
    const p = LAYOUT[mode].layers.cabin;
    const b = boxStyle(mode, p);
    const [u0, v0, u1, v1] = HIT;
    const W = parseFloat(String(b.width)), H = parseFloat(String(b.height));
    return {
      style: { position: 'absolute', left: `${parseFloat(String(b.left)) + W * u0}%`, top: `${parseFloat(String(b.top)) + H * v0}%`, width: `${W * (u1 - u0)}%`, height: `${H * (v1 - v0)}%` } as React.CSSProperties,
      // hover / focus: the door swings open and warm light spills out (outdoor scene stays)
      onPointerEnter: (e: React.PointerEvent<HTMLButtonElement>) => { if (e.pointerType === 'mouse') setDoor(true); },
      onPointerLeave: (e: React.PointerEvent<HTMLButtonElement>) => { if (e.pointerType === 'mouse') setDoor(false); },
      onPointerDown: () => setDoor(true),
      onFocus: () => setDoor(true),
      onBlur: () => setDoor(false),
      // click / tap / Enter: into the cabin
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => { lastHit.current = e.currentTarget; setRoom(true, e.detail === 0); },
    };
  };

  return (
    <div ref={root} className="lp-int-root">
      {(['land', 'port'] as const).map((m) => (
        <div key={m} className={`lp-int-hitstage lp-stage-${m}`}>
          <CabinDoor mode={m} />
          <button type="button" className="lp-cabin-hit" aria-label="Vào trong căn nhà gỗ" aria-expanded={open} aria-controls="lp-cabin-room" {...hitProps(m)} />
        </div>
      ))}
      <div
        id="lp-cabin-room"
        ref={room}
        className="lp-int"
        role="dialog"
        aria-modal="false"
        aria-label="Bên trong căn nhà gỗ: cây thông Noel, lò sưởi, Ngọc và bé poodle"
        aria-hidden={!open}
        inert={!open}
        style={{ opacity: 0 }}
      >
        {mounted && (
          <>
            <Room mode="land" />
            <Room mode="port" />
            <div className="lp-int-vignette" />
            <button ref={closeBtn} type="button" className="lp-int-close" onClick={() => setRoom(false, true)}>
              <span aria-hidden="true" className="lp-int-close-x">✕</span> Ra ngoài ngắm tuyết
            </button>
          </>
        )}
      </div>
    </div>
  );
}
