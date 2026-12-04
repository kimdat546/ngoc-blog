'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LAYOUT, PORTRAIT_BELOW, type Mode } from '../hero/layout';
import { TRACKS, SPOT, BENCH_DEPTH } from './tracks';
import './gramophone.css';

type Anime = typeof import('animejs');
const KEY = 'lp-music';
const GRAMO_ASPECT = 811 / 1229;
type Saved = { on?: boolean; vol?: number; track?: number };

function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as Saved;
  } catch {
    return {};
  }
}
function save(p: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...load(), ...p }));
  } catch {}
}

/**
 * Christmas-theme music: one persistent audio element + state, mounted from the root layout (App
 * Router layouts survive client navigations, so music keeps playing between pages). On the home page
 * the painted gramophone sits on the hero bench (portal into #hero); elsewhere a small fixed
 * mini-gramophone in the bottom-left corner opens the same record picker. Never autoplays; on/off,
 * volume and track live in localStorage `lp-music` (after a hard reload the label says "Nghe tiếp").
 */
export default function Gramophone() {
  const [hero, setHero] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const find = () => setHero((h) => { const n = document.getElementById('hero'); return n === h ? h : n; });
    find();
    // client navigation in/out of the home page
    const mo = new MutationObserver(find);
    mo.observe(document.body, { childList: true });
    const main = document.querySelector('body > main') ?? document.body;
    if (main !== document.body) mo.observe(main, { childList: true });
    const t = window.setInterval(find, 1000);
    return () => { mo.disconnect(); window.clearInterval(t); };
  }, []);
  return <Player hero={hero} />;
}

type Geo = { x: number; y: number; w: number; h: number; heroW: number; heroH: number };

function Player({ hero }: { hero: HTMLElement | null }) {
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const slider = useRef<HTMLSpanElement>(null);
  const disc = useRef<HTMLImageElement>(null);
  const notes = useRef<HTMLSpanElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const anime = useRef<Anime | null>(null);
  const spin = useRef<ReturnType<Anime['animate']> | null>(null);
  const noteAnim = useRef<ReturnType<Anime['animate']> | null>(null);
  const reduced = useRef(false);

  const [geo, setGeo] = useState<Geo | null>(null);
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(0);
  const [vol, setVol] = useState(0.6);
  const [wasOn, setWasOn] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const getAnime = useCallback(async () => (anime.current ??= await import('animejs')), []);

  // ------------------------------------------------------------ placement (same mapping as the hero engine)
  useLayoutEffect(() => {
    setOpen(false);
    if (!hero) { setGeo(null); return; }
    const measure = () => {
      const r = hero.getBoundingClientRect();
      const W = Math.max(1, r.width), H = Math.max(1, r.height);
      const mode: Mode = W / H < PORTRAIT_BELOW ? 'port' : 'land';
      const [fw, fh] = LAYOUT[mode].frame;
      const s = Math.max(W / fw, H / fh);
      const ox = (W - fw * s) * 0.5, oy = H - fh * s;
      const sp = SPOT[mode];
      const h = sp.h * s, w = h * GRAMO_ASPECT;
      setGeo({ x: ox + sp.cx * s - w / 2, y: oy + sp.bottom * s - h, w, h, heroW: W, heroH: H });
      hero.style.setProperty('--lp-gramo-s', String(s));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(hero);
    return () => ro.disconnect();
  }, [hero]);

  // parallax: follow the bench layer (the GL engine publishes its smoothed offset in __heroGL)
  useEffect(() => {
    if (!hero) return;
    let raf = 0, visible = true, lx = NaN, ly = NaN;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) raf ||= requestAnimationFrame(tick); });
    io.observe(hero);
    const tick = () => {
      raf = 0;
      const st = (window as unknown as { __heroGL?: { parX?: number; parY?: number } }).__heroGL;
      const s = Number(hero.style.getPropertyValue('--lp-gramo-s')) || 0;
      const gl = hero.dataset.gl === 'on';
      const px = gl ? (st?.parX ?? 0) * BENCH_DEPTH * s : 0;
      const py = gl ? (st?.parY ?? 0) * BENCH_DEPTH * 0.5 * s : 0;
      if (box.current && (Math.abs(px - lx) > 0.05 || Math.abs(py - ly) > 0.05 || Number.isNaN(lx))) {
        box.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;
        lx = px; ly = py;
      }
      if (visible) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [hero]);

  // ------------------------------------------------------------ state
  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = load();
    if (typeof s.track === 'number' && TRACKS[s.track]) setTrack(s.track);
    if (typeof s.vol === 'number') setVol(Math.min(1, Math.max(0, s.vol)));
    setWasOn(!!s.on);
  }, []);

  const el = useCallback(() => {
    if (!audio.current) {
      const a = new Audio();
      a.preload = 'none';
      audio.current = a;
      (window as unknown as { __lpMusic?: HTMLAudioElement }).__lpMusic = a;
    }
    return audio.current;
  }, []);

  useEffect(() => {
    if (audio.current) audio.current.volume = vol;
  }, [vol]);

  // ------------------------------------------------------------ motion (anime.js)
  /** Spin the record up (1) or down (0) with eased speed; notes float while playing. */
  const motion = useCallback(
    async (on: boolean) => {
      if (reduced.current || !disc.current || !notes.current) return;
      const A = await getAnime();
      // the view (bench ↔ mini) was swapped: rebuild the animations on the new elements
      if (spin.current && !spin.current.targets.includes(disc.current)) { spin.current.revert(); spin.current = null; noteAnim.current = null; }
      if (!spin.current) {
        spin.current = A.animate(disc.current, { rotate: '1turn', duration: 1800, ease: 'linear', loop: true, autoplay: false });
      }
      const sp = spin.current;
      const proxy = { v: on ? 0.05 : sp.speed };
      if (on) { sp.speed = 0.05; sp.play(); }
      A.animate(proxy, {
        v: on ? 1 : 0.02,
        duration: on ? 900 : 1100,
        ease: on ? 'outQuad' : 'outCubic',
        onUpdate: () => { sp.speed = Math.max(0.02, proxy.v); },
        onComplete: () => { if (!on) sp.pause(); },
      });
      const ns = notes.current.querySelectorAll<HTMLElement>('.lp-gramo-note');
      if (on) {
        noteAnim.current?.revert();
        noteAnim.current = A.animate(ns, {
          translateX: [0, A.utils.stagger([-26, -14])],
          translateY: [0, -90],
          rotate: [-12, 14],
          scale: [0.5, 1],
          opacity: [{ to: 1, duration: 500 }, { to: 1, duration: 1500 }, { to: 0, duration: 1400 }],
          duration: 3400,
          delay: A.utils.stagger(1100),
          ease: 'outSine',
          loop: true,
        });
      } else if (noteAnim.current) {
        const na = noteAnim.current;
        noteAnim.current = null;
        A.animate(ns, { opacity: 0, duration: 400, onComplete: () => na.revert() });
      }
    },
    [getAnime],
  );

  useEffect(() => {
    const a = el();
    const onPause = () => { setPlaying(false); motion(false); };
    const onPlay = () => { setPlaying(true); motion(true); };
    const onEnd = () => pickRef.current((cur) => (cur + 1) % TRACKS.length);
    a.addEventListener('pause', onPause);
    a.addEventListener('play', onPlay);
    a.addEventListener('ended', onEnd);
    return () => {
      a.removeEventListener('pause', onPause);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('ended', onEnd);
      a.pause();
    };
  }, [el, motion]);

  // view swapped (home ↔ other page) while playing: start the spin/notes on the new elements
  const viewKey = hero ? 'hero' : 'mini';
  const playingNow = useRef(false);
  playingNow.current = playing;
  useEffect(() => {
    if (playingNow.current) motion(true);
  }, [viewKey, motion]);

  const playTrack = useCallback(
    (i: number) => {
      const a = el();
      if (!a.src.endsWith(TRACKS[i].src)) a.src = TRACKS[i].src;
      a.volume = vol;
      save({ on: true, track: i });
      setWasOn(true);
      return a.play().catch(() => setPlaying(false));
    },
    [el, vol],
  );

  /** Lift the old record off, slide the chosen one on, then play it. */
  const pick = useCallback(
    async (next: number | ((cur: number) => number)) => {
      const i = typeof next === 'function' ? next(trackRef.current) : next;
      const s = slider.current;
      const same = i === trackRef.current && !!audio.current?.src;
      if (same) { if (audio.current?.paused) playTrack(i); return; }
      setBusy(true);
      audio.current?.pause();
      if (!reduced.current && s) {
        const A = await getAnime();
        const k = s.offsetWidth;
        // the slider lives inside the flattened plate (scaleY .29): y moves look ~3.4× shorter
        await A.animate(s, { translateY: -k * 1.6, translateX: k * 0.25, opacity: 0, duration: 380, ease: 'inQuad' }).then(() => {});
        setTrack(i);
        A.utils.set(s, { translateY: 0, translateX: -k * 1.3, opacity: 0 });
        await A.animate(s, { translateX: 0, opacity: 1, duration: 560, ease: 'outBack(1.4)' }).then(() => {});
      } else {
        setTrack(i);
      }
      setBusy(false);
      await playTrack(i);
    },
    [getAnime, playTrack],
  );
  const trackRef = useRef(track);
  trackRef.current = track;
  const pickRef = useRef(pick);
  pickRef.current = pick;

  const toggle = () => {
    const a = audio.current;
    if (a && !a.paused) { a.pause(); save({ on: false }); setWasOn(false); }
    else playTrack(track);
  };

  // ------------------------------------------------------------ picker
  const closePicker = useCallback(async (focusBack = true) => {
    const p = picker.current;
    if (p && !reduced.current) {
      const A = await getAnime();
      await A.animate(p.querySelectorAll('.lp-rec'), { opacity: 0, scale: 0.6, translateY: 20, duration: 180, delay: A.utils.stagger(25, { reversed: true }) }).then(() => {});
    }
    setOpen(false);
    if (focusBack) btn.current?.focus();
  }, [getAnime]);

  useEffect(() => {
    if (!open || !picker.current) return;
    const p = picker.current;
    (p.querySelector<HTMLElement>('.lp-rec.is-current') ?? p.querySelector<HTMLElement>('.lp-rec'))?.focus({ preventScroll: true });
    if (!reduced.current) {
      getAnime().then((A) => {
        const recs = p.querySelectorAll('.lp-rec');
        A.animate(p, { opacity: [0, 1], translateY: [12, 0], duration: 260, ease: 'outQuad' });
        // fan out of the gramophone: from its corner, rotated, small → into place
        A.animate(recs, {
          opacity: [0, 1],
          translateX: [-90, 0],
          translateY: [70, 0],
          rotate: [A.utils.stagger([-80, -20]), 0],
          scale: [0.35, 1],
          duration: 620,
          delay: A.utils.stagger(55),
          ease: 'outBack(1.2)',
        });
      });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closePicker(); return; }
      if (e.key !== 'Tab') return;
      const f = Array.from(p.querySelectorAll<HTMLElement>('button, input, a[href]'));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!p.contains(t) && !btn.current?.contains(t)) closePicker(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown, true);
    };
  }, [open, closePicker, getAnime]);

  if (hero && !geo) return null;
  const cur = TRACKS[track];
  const mini = !hero;

  const art = (
    <div
      ref={box}
      className={`lp-gramo${playing ? ' is-playing' : ''}${mini ? ' is-mini' : ''}`}
      style={geo && !mini ? { left: geo.x, top: geo.y, width: geo.w, height: geo.h, ['--gx' as string]: `${geo.x}px` } : undefined}
    >
      <button
        ref={btn}
        type="button"
        className="lp-gramo-btn"
        onClick={() => (open ? closePicker() : setOpen(true))}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Máy hát: chọn đĩa nhạc Giáng sinh${playing ? ` (đang phát ${cur.title})` : ''}`}
        title={playing ? `♪ ${cur.title}` : 'Chọn một đĩa nhạc Giáng sinh'}
      >
        <span className="lp-gramo-lit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lp-gramo-body" src="/images/lapland/xmas-gramophone-200.webp" srcSet="/images/lapland/xmas-gramophone-200.webp 200w, /images/lapland/xmas-gramophone-320.webp 320w" sizes={mini ? '80px' : `${Math.round(geo?.w ?? 100)}px`} alt="" draggable={false} decoding="async" />
          <span className="lp-gramo-plate" aria-hidden="true">
            <span ref={slider} className={`lp-gramo-slider${wasOn || playing ? ' has-disc' : ''}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={disc} className="lp-gramo-disc" src="/images/lapland/xmas-record-200.webp" alt="" draggable={false} style={{ filter: `hue-rotate(${cur.hue}deg)` }} />
            </span>
          </span>
        </span>
        <span ref={notes} className="lp-gramo-notes" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} className="lp-gramo-note" src={`/images/lapland/xmas-note-${n}-64.webp`} alt="" draggable={false} />
          ))}
        </span>
        {!open && (playing || wasOn) && (
          <span className={`lp-gramo-tag${mini || (geo && geo.x < 70) ? ' is-edge' : ''}`}>{playing ? `♪ ${cur.title}` : `Nghe tiếp: ${cur.title}`}</span>
        )}
      </button>
    </div>
  );

  let pickStyle: React.CSSProperties;
  if (geo && !mini) {
    const PW = Math.min(340, geo.heroW - 16);
    pickStyle = { left: Math.max(8, Math.min(geo.x, geo.heroW - PW - 8)), bottom: geo.heroH - geo.y + 8, width: PW };
  } else {
    pickStyle = { width: 'min(340px, calc(100vw - 16px))' };
  }

  const pickerEl = open && (
    <div ref={picker} className={`lp-picker${mini ? ' is-mini' : ''}`} role="dialog" aria-label="Chọn đĩa nhạc Giáng sinh" style={pickStyle}>
      <p className="lp-picker-title">Chọn một đĩa nhạc</p>
      <div className="lp-picker-recs">
        {TRACKS.map((t, i) => (
          <button
            key={t.src}
            type="button"
            className={`lp-rec${i === track ? ' is-current' : ''}`}
            onClick={() => pick(i)}
            disabled={busy}
            aria-current={i === track ? 'true' : undefined}
            aria-label={`${t.title}${i === track ? (playing ? ' (đang phát)' : ' (đĩa đang đặt)') : ''}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/lapland/xmas-record-200.webp" alt="" style={{ filter: `hue-rotate(${t.hue}deg)` }} draggable={false} />
            <span className="lp-rec-title">{t.title}</span>
            {i === track && <span className="lp-rec-mark">{playing ? '♪ đang phát' : 'trên máy'}</span>}
          </button>
        ))}
      </div>
      <div className="lp-picker-bar">
        <button type="button" className="lp-picker-play" onClick={toggle} aria-pressed={playing} disabled={busy}>
          {playing ? '❚❚ Tạm dừng' : '▶ Phát'}
        </button>
        <input className="lp-picker-vol" type="range" min={0} max={1} step={0.05} value={vol} aria-label="Âm lượng" onChange={(e) => { const v = +e.target.value; setVol(v); save({ vol: v }); }} />
        <a className="lp-picker-credit" href="/audio/xmas/CREDITS.txt" target="_blank" rel="noopener" title="Bản thu của ban nhạc Không quân Hoa Kỳ, thuộc phạm vi công cộng">nguồn nhạc</a>
      </div>
    </div>
  );

  if (hero) {
    return createPortal(
      <div className="lp-gramo-layer">
        {art}
        {pickerEl}
      </div>,
      hero,
    );
  }
  return (
    <div className="lp-gramo-mini">
      {pickerEl}
      {art}
    </div>
  );
}
