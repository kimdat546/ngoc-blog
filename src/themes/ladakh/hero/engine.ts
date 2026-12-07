/**
 * Ladakh hero on the shared WebGL runtime (../gl/core): one transparent canvas
 * over the whole hero. Inside the taped photo it composites the painting
 * (Pangong day ↔ night, the lake shader masked to the sapphire water of the
 * background, gravel ledge, bike / helmet / girl / pup) with
 * time-of-day grading from ../gl/daycycle, plus hand-drawn wind strokes and
 * a few snow/dust specks that blow through with every gust. Across the page top
 * it simulates a Lungta string that flutters, blows harder near the pointer and
 * now and then releases a flag into the wind.
 */
import { L, LAKE_SHORES, MASK_SRC, FRAME, rectOf, aspect, widths, spriteUrl, Placement, Key } from './layout';
import { grade, vnHour, Grade } from '@/components/hero/gl/daycycle';
import { noise1, wobble, rand } from '@/components/hero/gl/noise';
import { compile, createContext, loadTextures, frameLoop, LoopStats, Tex } from '@/components/hero/gl/core';
import * as S from './shaders';
import assets from './assets.json';

export interface LadakhGLHandle { dispose(): void }
export interface LadakhGLOptions {
  hour: number | null;
  force?: boolean;
  onFail?: () => void;
}

type V3 = [number, number, number];
/** night rider on the dragon: frame width (~1/3 of the dragon's height), seat on the dragon (texture uv: back just
 *  behind the neck), rider pivot (its seat, uv of the spirit-ride crop), waving frame length (s) */
const RIDE_W = 66, RIDE_SEAT: [number, number] = [0.75, 0.43], RIDE_PIV: [number, number] = [0.5, 0.93], RIDE_WAVE = 1.2;
const MODE = { plain: 0, sky: 1, lake: 2, dragon: 4, char: 5, ski: 6, glow: 7 } as const;
const DEG = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Soft elliptical contact shadow (black, alpha falls off radially) as a data-URL texture. */
function contactShadow() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const x = c.getContext('2d')!;
  x.setTransform(1, 0, 0, 0.25, 0, 0);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return c.toDataURL('image/png');
}

/** Soft white powder puff (radial falloff) as a data-URL texture. */
function powderPuff() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(252,253,255,0.9)'); g.addColorStop(0.75, 'rgba(244,248,255,0.4)'); g.addColorStop(1, 'rgba(240,246,255,0)');
  // cool blue-grey underside first, so the white puff reads against white snow
  const sh = x.createRadialGradient(16, 21, 0, 16, 21, 14);
  sh.addColorStop(0, 'rgba(120,140,185,0.75)'); sh.addColorStop(1, 'rgba(120,140,185,0)');
  x.fillStyle = sh; x.fillRect(0, 0, 32, 32);
  const g2 = x.createRadialGradient(15, 13, 0, 15, 13, 12);
  g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(0.6, 'rgba(255,255,255,0.85)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g2; x.fillRect(0, 0, 32, 32);
  return c.toDataURL('image/png');
}

/** Shadow rect under a placed object (frame px): a bit wider than it, centred on its base. */
function shadowRect(p: Placement): [number, number, number, number] {
  const [, , , h] = rectOf(p);
  const w = p.w * 1.25;
  return [p.x + p.w / 2 - w / 2, p.y + h - w * 0.13, w, w * 0.22];
}

interface Draw {
  tex: string; rect: [number, number, number, number]; depth: number; mode: number; far: number; glowK: number;
  margin?: number; pivot?: [number, number]; xf?: [number, number, number, number]; flip?: boolean; alpha?: number; hair?: [number, number]; outline?: number;
  /** MODE.glow: [kind 0 circle | 1 column | 2 sparkle, rotation, flash, 0] */
  wave?: [number, number, number, number];
}

/** One flag string: endpoints + sag are recomputed every frame (CSS px). */
interface Rope {
  scene: boolean; // inside the painting (graded, clipped) vs across the page
  n: number;
  flags: { gone: number; back: number }[]; // gone: released (>0 → hidden), back: fade-in 0…1
  pts: [number, number][]; // sampled rope polyline
  a: [number, number]; b: [number, number]; sag: number; fw: number; fh: number; gap: number; colour0: number;
}

export async function startLadakhGL(hero: HTMLElement, photo: HTMLElement, stage: HTMLElement, opts: LadakhGLOptions): Promise<LadakhGLHandle | null> {
  const canvas = document.createElement('canvas');
  canvas.className = 'lk-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = createContext(canvas, !!opts.force, true);
  if (!ctx) return null;
  const { gl, renderer } = ctx;
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  const DPR_CAP = mobile ? 2 : 1.6;
  const BUDGET = mobile ? 1.1e6 : 2.4e6;

  let layer: ReturnType<typeof compile>, flagP: ReturnType<typeof compile>, ropeP: ReturnType<typeof compile>;
  let strokeP: ReturnType<typeof compile>, speckP: ReturnType<typeof compile>;
  try {
    layer = compile(gl, S.LAYER_VS, S.LAYER_FS);
    flagP = compile(gl, S.FLAG_VS, S.FLAG_FS);
    ropeP = compile(gl, S.ROPE_VS, S.ROPE_FS);
    strokeP = compile(gl, S.STROKE_VS, S.STROKE_FS);
    speckP = compile(gl, S.SPECK_VS, S.SPECK_FS);
  } catch (e) {
    console.warn('[ladakh-gl]', e);
    return null;
  }

  // ---------- geometry
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const layerVao = gl.createVertexArray();
  gl.bindVertexArray(layerVao);
  gl.enableVertexAttribArray(gl.getAttribLocation(layer.p, 'aPos'));
  gl.vertexAttribPointer(gl.getAttribLocation(layer.p, 'aPos'), 2, gl.FLOAT, false, 0, 0);

  // flag cloth: an 8×6 grid as indexed triangles, instanced
  const GX = 8, GY = 6;
  const grid: number[] = [], idx: number[] = [];
  for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) grid.push(i / GX, j / GY);
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
    const a = j * (GX + 1) + i, b = a + 1, c = a + GX + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const MAXF = 64;
  const STRIDE = 10; // aA(4) aB(4) aC(2)
  const flagData = new Float32Array(MAXF * STRIDE);
  const flagVao = gl.createVertexArray();
  gl.bindVertexArray(flagVao);
  const gb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
  const aV = gl.getAttribLocation(flagP.p, 'aV');
  gl.enableVertexAttribArray(aV);
  gl.vertexAttribPointer(aV, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const inst = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  gl.bufferData(gl.ARRAY_BUFFER, flagData.byteLength, gl.DYNAMIC_DRAW);
  for (const [name, size, off] of [['aA', 4, 0], ['aB', 4, 16], ['aC', 2, 32]] as const) {
    const loc = gl.getAttribLocation(flagP.p, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * 4, off);
    gl.vertexAttribDivisor(loc, 1);
  }
  const ropeVao = gl.createVertexArray();
  gl.bindVertexArray(ropeVao);
  const ropeBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ropeBuf);
  const ROPE_SEG = 48;
  const ropeData = new Float32Array((ROPE_SEG + 1) * 4);
  gl.bufferData(gl.ARRAY_BUFFER, ropeData.byteLength, gl.DYNAMIC_DRAW);
  const rp = gl.getAttribLocation(ropeP.p, 'aPos');
  gl.enableVertexAttribArray(rp);
  gl.vertexAttribPointer(rp, 2, gl.FLOAT, false, 0, 0);
  // wind strokes: a strip per stroke (x, y, arc length 0…1, side −1/1), CSS px
  const STROKE_SEG = 72, MAXS = 6;
  const strokeData = new Float32Array(MAXS * (STROKE_SEG + 1) * 2 * 4);
  const strokeVao = gl.createVertexArray();
  gl.bindVertexArray(strokeVao);
  const strokeBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, strokeBuf);
  gl.bufferData(gl.ARRAY_BUFFER, strokeData.byteLength, gl.DYNAMIC_DRAW);
  for (const [name, size, off] of [['aPos', 2, 0], ['aS', 2, 8]] as const) {
    const loc = gl.getAttribLocation(strokeP.p, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 16, off);
  }
  // specks: points (x, y, size, alpha)
  const MAXP = 40;
  const speckData = new Float32Array(MAXP * 4);
  const speckVao = gl.createVertexArray();
  gl.bindVertexArray(speckVao);
  const speckBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, speckBuf);
  gl.bufferData(gl.ARRAY_BUFFER, speckData.byteLength, gl.DYNAMIC_DRAW);
  const sp = gl.getAttribLocation(speckP.p, 'aP');
  gl.enableVertexAttribArray(sp);
  gl.vertexAttribPointer(sp, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // ---------- layout (CSS px, relative to the hero)
  let W = 1, H = 1, pr = 1, quality = 1;
  let st = { l: 0, t: 0, s: 1 };
  let ph = { l: 0, t: 0, w: 1, h: 1 }; // photo (clip) rect
  let headerB = 72;
  const measure = () => {
    const hr = hero.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const pr_ = photo.getBoundingClientRect();
    W = Math.max(1, hr.width);
    H = Math.max(1, hr.height);
    st = { l: sr.left - hr.left, t: sr.top - hr.top, s: sr.width / FRAME.w };
    ph = { l: pr_.left - hr.left, t: pr_.top - hr.top, w: pr_.width, h: pr_.height };
    headerB = Math.max(0, (document.querySelector('header')?.getBoundingClientRect().bottom ?? 72) - hr.top + window.scrollY * 0);
  };
  measure();
  const visL = () => (ph.l - st.l) / st.s;
  const visR = () => (ph.l + ph.w - st.l) / st.s;

  // ---------- textures
  const bgImg = stage.querySelector('img') as HTMLImageElement | null;
  const ext = bgImg?.currentSrc?.endsWith('.avif') ? 'avif' : 'webp';
  const texPR = Math.min(window.devicePixelRatio || 1, DPR_CAP);
  const pick = (key: Key, fw: number) => {
    const ws = widths(key);
    const need = fw * st.s * texPR;
    return ws.find((w) => w >= need) ?? ws[ws.length - 1];
  };
  const src = (key: Key, fw: number) => spriteUrl(key, pick(key, fw), ext);
  const files: Record<string, string> = {
    bg: src('bg-day', L.bg.w), 'bg-night': src('bg-night', L.bg.w), mask: MASK_SRC, ledge: src('ledge', L.ledge.w),
    'cairn-l': src('cairn-l', L.cairnL.w), 'cairn-r': src('cairn-r', L.cairnR.w), 'cat-open': src('cat-open', L.cat.w), 'cat-closed': src('cat-closed', L.cat.w),
    bike: src('bike', L.bike.w), helmet: src('helmet', L.helmet.w), girl: src('girl', L.girl.w), pup: src('pup', L.pup.w), dragon: src('dragon', L.dragon.w),
    hair: '/images/hero-ladakh/girl-hair.png', shadow: contactShadow(), puff: powderPuff(), spirit: src('spirit', L.spirit.w * 1.5),
    'spirit-ride': src('spirit-ride', RIDE_W * 1.5), 'spirit-ride-wave': src('spirit-ride-wave', RIDE_W * 1.5),
    ...Object.fromEntries((['spirit-stumble', 'spirit-fallen', 'spirit-fallen-front'] as const).map((k) => [k, src(k, (assets.layers[k].box[2] / assets.layers.spirit.box[2]) * L.spirit.w * 1.5)])),
  };
  let disposed = false;
  let texs: Record<string, Tex> | null;
  try {
    texs = await loadTextures(gl, files, () => !disposed);
  } catch (e) {
    console.warn('[ladakh-gl] textures', e);
    return null;
  }
  if (!texs) return null;
  const T = texs;

  // ---------- canvas sizing with a pixel budget + dynamic quality
  const resizeCanvas = () => {
    const dpr = window.devicePixelRatio || 1;
    pr = Math.min(dpr, DPR_CAP, Math.sqrt(BUDGET / (W * H))) * quality;
    canvas.width = Math.round(W * pr);
    canvas.height = Math.round(H * pr);
  };

  // ---------- flag strings
  const pageRope: Rope = { scene: false, n: 0, flags: [], pts: [], a: [0, 0], b: [0, 0], sag: 0, fw: 0, fh: 0, gap: 0, colour0: 0 };
  const ropes = [pageRope];
  const layoutRopes = () => {
    // page: hung right under the header, a little lower in the middle
    const fw = clamp(W * 0.028, 22, 34);
    pageRope.fw = fw; pageRope.fh = fw * 1.15; pageRope.gap = fw * 0.42;
    pageRope.a = [-12, headerB + 6]; pageRope.b = [W + 12, headerB + 14];
    pageRope.sag = W < 640 ? 14 : clamp(H * 0.05, 18, 46);
    for (const r of ropes) {
      const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
      const n = Math.max(2, Math.floor(len / (r.fw + r.gap)));
      if (n !== r.n) { r.n = n; r.flags = Array.from({ length: n }, () => ({ gone: 0, back: 1 })); }
    }
  };
  const onResize = () => { measure(); resizeCanvas(); layoutRopes(); };
  onResize();
  hero.prepend(canvas);

  // ---------- time of day
  const real = () => vnHour();
  const near = (h: number, ref: number) => h + 24 * Math.round((ref - h) / 24);
  let target = opts.hour != null ? opts.hour : real();
  if (target < 6) target += 24;
  const introFrom = target >= 18 ? Math.max(6, target - 12) : 6;
  let hour = introFrom, introT = 0, nextClock = 30;
  const INTRO = 2.6;

  // ---------- input
  const ptr = { x: -1e4, y: -1e4, px: -1e4, py: -1e4, speed: 0, last: -10, has: false };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let clock = 0;
  const ripples: { x: number; y: number; t0: number; k: number }[] = [];
  let lastRipple = -1;
  const local = (cx: number, cy: number) => { const r = hero.getBoundingClientRect(); return [cx - r.left, cy - r.top]; };
  const toFrame = (x: number, y: number, d: number) => { const [ox, oy] = off(d); return [(x - st.l - ox) / st.s, (y - st.t - oy) / st.s]; };
  const inPhoto = (x: number, y: number) => x > ph.l && x < ph.l + ph.w && y > ph.t && y < ph.t + ph.h;
  const addRipple = (x: number, y: number, k: number) => {
    if (!inPhoto(x, y)) return;
    const [fx, fy] = toFrame(x, y, PAR.lake);
    if (fy < LAKE_SHORES[0] + 8 || fy > LAKE_SHORES[1]) return;
    if (fy > LAKE_SHORES[1] - 60) return; // under the ledge
    ripples.push({ x: fx, y: fy, t0: clock, k });
    if (ripples.length > 6) ripples.shift();
  };
  let loop: ReturnType<typeof frameLoop> | null = null;
  const poke = () => loop?.poke();
  const onMove = (e: PointerEvent) => {
    poke();
    const [x, y] = local(e.clientX, e.clientY);
    const dt = Math.max(1 / 120, clock - ptr.last);
    if (ptr.has) ptr.speed = lerp(ptr.speed, Math.hypot(x - ptr.x, y - ptr.y) / dt, 0.3);
    ptr.px = ptr.x; ptr.py = ptr.y; ptr.x = x; ptr.y = y; ptr.last = clock; ptr.has = true;
    if (e.pointerType === 'mouse') {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (clock - lastRipple > 0.35 && ptr.speed > 120) { addRipple(x, y, 0.45); lastRipple = clock; }
    }
  };
  const onDown = (e: PointerEvent) => {
    poke();
    const [x, y] = local(e.clientX, e.clientY);
    addRipple(x, y, 1);
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('scroll', poke, { passive: true });

  // ---------- Ngọc's loose hair: blown right with the wind (girl-hair.png = per-pixel weight, roots 0 … tips 1)
  let hairGust = 0;
  const hairSway = (dt: number): [number, number] => {
    const gx = st.l + (L.girl.x + L.girl.w * 0.7) * st.s;
    const target = clamp(windAt(gx) - 0.55, 0, 1.6); // ≈0 calm … >1 in a gust
    hairGust += (target - hairGust) * clamp(dt * 1.6, 0, 1);
    const sway = Math.sin(clock * 2.42) * 0.7 + Math.sin(clock * 1.13 + 1.7) * 0.3; // ~2.6 s period
    const k = 1 + hairGust * 1.3;
    // frame px at the tips: rest bias right + a slow sway, both a bit stronger in gusts; tiny lift
    return [10 + hairGust * 12 + sway * 7 * k, -(3 + hairGust * 4) + sway * 2 * k];
  };
  // ---------- wind + gusts (shared by flags, tree, lake)
  const gust = { x: 0, v: 0, amp: 0, life: 0, dur: 0 };
  let nextGust = 2;
  const windAt = (x: number) => {
    const base = 0.55 + 0.45 * noise1(x * 0.002 - clock * 0.35);
    const d = (x - gust.x) / 380;
    const g = gust.amp * Math.exp(-d * d);
    // pointer: a breeze around it, stronger when it moves
    const pd = ptr.has ? Math.hypot(x - ptr.x, 0) : 1e4;
    const recent = clamp(1 - (clock - ptr.last) / 1.2, 0, 1);
    const p = recent * (0.5 + Math.min(1.4, ptr.speed / 900)) * Math.exp(-((pd / 260) ** 2));
    return base + g + p;
  };

  // ---------- released flags
  interface Free { x: number; y: number; vx: number; vy: number; a: number; va: number; w: number; h: number; col: number; ph: number; age: number; scene: boolean }
  const free: Free[] = [];
  let nextRelease = rand(6, 12);
  const forceRelease = new URLSearchParams(window.location.search).has('flag');
  if (forceRelease) nextRelease = 2;

  // ---------- hand-drawn wind strokes + snow/dust specks (CSS px, inside the photo)
  interface Stroke { pts: [number, number][]; t0: number; life: number; vx: number; w: number; a: number }
  const strokes: Stroke[] = [];
  interface Speck { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; ph: number }
  const specks: Speck[] = [];
  const makeStroke = (x0: number, y0: number, len: number, delay: number): Stroke => {
    // a pen line: a long S-curve, sometimes with one small loop in it
    const amp = len * rand(0.035, 0.07), turns = rand(0.9, 1.6), phs = rand(0, Math.PI * 2);
    const loop = Math.random() < 0.55, lc = rand(0.45, 0.7), lw = 0.07, lr = len * rand(0.035, 0.05);
    const tilt = rand(-0.12, 0.05);
    const pts: [number, number][] = [];
    for (let i = 0; i <= STROKE_SEG; i++) {
      const u = i / STROKE_SEG;
      let x = u * len, y = Math.sin(u * Math.PI * 2 * turns + phs) * amp * Math.sin(Math.PI * u) + x * tilt;
      if (loop && Math.abs(u - lc) < lw) {
        const th = ((u - lc + lw) / (2 * lw)) * Math.PI * 2;
        x -= Math.sin(th) * lr * 1.9;
        y -= (1 - Math.cos(th)) * lr;
      }
      pts.push([x0 + x, y0 + y]);
    }
    return { pts, t0: clock + delay, life: rand(2.4, 3.4), vx: rand(28, 55) * Math.max(0.6, st.s * 2), w: rand(1.1, 1.7), a: rand(0.55, 0.85) };
  };
  const spawnWind = () => {
    // a gust: 1–3 strokes over the sky / lake, a handful of specks
    const n = Math.random() < 0.35 ? 1 : Math.random() < 0.7 ? 2 : 3;
    const vx0 = Math.max(ph.l, st.l + 200 * st.s), vx1 = Math.min(ph.l + ph.w, st.l + 2550 * st.s);
    const yTop = Math.max(ph.t + ph.h * 0.08, st.t + 160 * st.s), yBot = Math.min(ph.t + ph.h * 0.8, st.t + (LAKE_SHORES[1] - 120) * st.s);
    let y = rand(yTop, lerp(yTop, yBot, 0.6));
    for (let i = 0; i < n && strokes.length < MAXS; i++) {
      const len = clamp(rand(0.16, 0.3) * ph.w, 90, 420);
      const x = rand(vx0, Math.max(vx0, vx1 - len));
      strokes.push(makeStroke(x, y, len, i * rand(0.25, 0.6)));
      y += rand(0.06, 0.14) * ph.h;
      if (y > yBot) y = rand(yTop, yBot);
    }
    const k = Math.round(rand(4, 9));
    for (let i = 0; i < k && specks.length < MAXP; i++) {
      specks.push({ x: rand(ph.l - 20, ph.l + ph.w * 0.6), y: rand(ph.t + ph.h * 0.1, ph.t + ph.h * 0.85), vx: rand(40, 90), vy: rand(-8, 10),
        age: 0, life: rand(3, 6), size: rand(1.4, 2.6), ph: rand(0, 9) });
    }
  };

  let shown = false;
  const stats = { cap: 60, idle: false, paused: false, lowPower: false, fps: 0, ms: 0, quality: 1, inputAgo: 0, pr: 0, w: 0, h: 0, renderer, hour: 0, night: 0, flags: 0, free: 0, dragon: false, ride: false, riderWave: 0, riderAt: [0, 0] as number[], ripples: 0, strokes: 0, blink: 0, ski: false, skiRuns: 0, skiAt: [0, 0] as number[], skiPhase: '' };
  (window as unknown as { __heroGL?: typeof stats }).__heroGL = stats;

  // camera pan: one offset per plane, near moves most (same direction for all)
  const PAR = { near: 1, lake: 0.42, mount: 0.22, sky: 0.08 };

  // ---------- dragon: rare, small (distant) fly-bys through the open sky above the snow range
  const forceDragon = new URLSearchParams(window.location.search).get('dragon');
  // hidden on the owner's request (feedback 07/12): no fly-bys (so no night rider) unless forced with ?dragon=l|r
  let nextDragon = forceDragon ? 1.5 : Infinity;
  // ---------- little spirit skiing down the snow faces of the far range (mountain plane, clipped off the sky)
  // the owner's drawn line (A just below the snow peak → 3 S-bends → B where the snow meets the ochre foothills),
  // extracted from their marked screenshot and registered onto the frame (frame px, top → bottom)
  const SKI_LINE: [number, number][] = [[1198, 636], [1184, 655], [1163, 666], [1140, 674], [1138, 689], [1160, 699], [1183, 706], [1205, 714], [1222, 729], [1208, 746], [1185, 753], [1162, 758], [1139, 767], [1135, 788], [1153, 804], [1174, 814], [1196, 825], [1216, 838], [1232, 856], [1242, 877], [1246, 889]];
  // end of run: stumble, sit down hard (fallen), look at the viewer (fallen-front), then the teleport (s)
  const STUMBLE = 0.7, FALL = 1.2, FRONT = 1.5, TP = 1.15, XFADE = 0.08;
  type SpiritKey = 'spirit' | 'spirit-stumble' | 'spirit-fallen' | 'spirit-fallen-front';
  /** all frames share the character scale of spirit-ski (L.spirit.w over its crop): each crop's anchor (snow contact
   *  under the body/skis, assets.json) lands on the ski frame's anchor so swapping frames doesn't move the feet */
  const spiritK = L.spirit.w / assets.layers.spirit.box[2];
  const anchorOf = (k: SpiritKey) => (assets.layers[k] as { anchor: number[] }).anchor;
  const skiAnchor = anchorOf('spirit'), skiBox = assets.layers.spirit.box;
  const spiritRect = (k: SpiritKey, x: number, cy: number, flip: boolean): [[number, number, number, number], [number, number]] => {
    // ski frame: bottom-centre of its crop sits on (x, cy) as before; contact point relative to that
    const ax = x + (skiAnchor[0] - 0.5) * skiBox[2] * spiritK * (flip ? -1 : 1), ay = cy - (1 - skiAnchor[1]) * skiBox[3] * spiritK;
    const b = assets.layers[k].box, w = b[2] * spiritK, h = b[3] * spiritK, [u, v] = anchorOf(k), uf = flip ? 1 - u : u;
    return [[ax - uf * w, ay - v * h, w, h], [uf, v]];
  };
  const forceSki = new URLSearchParams(window.location.search).has('ski');
  let nextSki = forceSki ? 1 : rand(6, 12);
  let ski: { t0: number; dur: number; ph: number; turn: number; rot: number; thump?: boolean; sparks: { x: number; v: number; d: number; s: number }[] } | null = null;
  const skiTrail: { x: number; y: number; t: number; big?: number }[] = [];
  const cr = (p0: number, p1: number, p2: number, p3: number, t: number) =>
    0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  /** SKI_LINE as a dense Catmull-Rom polyline with cumulative arc length, so u ∈ [0, 1] is arc length */
  const skiDense = (() => {
    const C = SKI_LINE, n = C.length - 1, P = (j: number) => C[clamp(j, 0, n)], pts: number[][] = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) pts.push([0, 1].map((c) => cr(P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c], k / 12)));
    pts.push([...C[n]]);
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, len, total: len[len.length - 1] };
  })();
  /** position + unit tangent at arc-length fraction u of the drawn line */
  const along = (u: number): [number, number, number, number] => {
    const { pts, len, total } = skiDense, d = clamp(u, 0, 1) * total;
    let i = 1;
    while (i < len.length - 1 && len[i] < d) i++;
    const k = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]), a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  /** at night the spirit rides each fly-by on the dragon's back (and doesn't ski); waves every 3–6 s */
  let dragon: { t0: number; dur: number; x0: number; x1: number; y0: number; y1: number; dir: number; ph: number; ride: boolean; nextWave: number; waveT0: number } | null = null;
  const smoothstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const SKY_FLOOR = 520; // frame y: below this the peaks start (bg-mask G); the shader also masks to G
  const off = (d: number): [number, number] => [-mouse.x * d * 16, -mouse.y * d * 4];

  // ---------- rope geometry + flag instances
  let nFlags = 0;
  const pushFlag = (x: number, y: number, tang: number, blow: number, w: number, h: number, col: number, phs: number, alpha: number, wind: number) => {
    if (nFlags >= MAXF) return;
    const o = nFlags++ * STRIDE;
    flagData.set([x, y, tang, blow, w, h, col, phs, alpha, wind], o);
  };
  const ropePoint = (r: Rope, t: number, sway: number): [number, number] => {
    const x = lerp(r.a[0], r.b[0], t), y = lerp(r.a[1], r.b[1], t);
    return [x, y + Math.sin(Math.PI * t) * (r.sag + sway)];
  };
  const buildFlags = (r: Rope, dt: number, g: Grade) => {
    const start = nFlags;
    const sway = Math.sin(clock * 0.9) * 3 + noise1(clock * 0.4 + (r.scene ? 9 : 0)) * 4;
    const pts: [number, number][] = [];
    for (let i = 0; i <= ROPE_SEG; i++) pts.push(ropePoint(r, i / ROPE_SEG, sway));
    r.pts = pts;
    const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
    const used = r.n * (r.fw + r.gap) - r.gap;
    const t0 = (len - used) / 2 / len;
    for (let i = 0; i < r.n; i++) {
      const f = r.flags[i];
      if (f.gone > 0) { f.gone -= dt; if (f.gone <= 0) f.back = 0; continue; }
      f.back = Math.min(1, f.back + dt / 2.5);
      const ta = t0 + (i * (r.fw + r.gap)) / len, tb = ta + r.fw / len;
      const [x0, y0] = ropePoint(r, ta, sway), [x1, y1] = ropePoint(r, tb, sway);
      const tang = Math.atan2(y1 - y0, x1 - x0);
      const w = windAt(x0) * (r.scene ? 0.8 : 1);
      const blow = clamp(0.25 + w * 0.55 + noise1(clock * 0.8 + i * 1.7) * 0.18, 0.05, 1.45);
      pushFlag(x0, y0, tang, blow, Math.hypot(x1 - x0, y1 - y0), r.fh, (i + r.colour0) % 5, i * 2.3 + (r.scene ? 5 : 0), f.back, w);
    }
    return [start, nFlags] as const;
  };

  const releaseOne = () => {
    const r = pageRope;
    const cands = r.flags.map((f, i) => [f, i] as const).filter(([f]) => f.gone <= 0 && f.back >= 1);
    if (!cands.length) return;
    const [f, i] = cands[Math.floor(Math.random() * cands.length)];
    const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
    const used = r.n * (r.fw + r.gap) - r.gap;
    const ta = (len - used) / 2 / len + (i * (r.fw + r.gap)) / len;
    const [x, y] = ropePoint(r, ta, 0);
    free.push({ x, y, vx: rand(60, 120), vy: rand(-50, -15), a: 0, va: rand(-1.2, 1.2), w: r.fw, h: r.fh, col: (i + r.colour0) % 5, ph: rand(0, 9), age: 0, scene: r.scene });
    f.gone = rand(7, 12);
  };

  // the cat's slow, irregular blink: close ~0.18 s, hold, open ~0.25 s;
  // every few seconds, now and then a quick double blink
  let blinkAt = rand(1.5, 4), blinkHold = 0.4, blinkDouble = false;
  const blinkAmt = () => {
    const t = clock - blinkAt;
    if (t < 0) return 0;
    const c = 0.18, o = 0.25, end = c + blinkHold + o;
    if (t >= end) {
      if (blinkDouble) { blinkDouble = false; blinkAt = clock + 0.22; blinkHold = 0.08; }
      else { blinkAt = clock + rand(2.2, 7.5); blinkHold = rand(0.12, 1.1); blinkDouble = Math.random() < 0.2; }
      return 0;
    }
    const k = t < c ? t / c : t < c + blinkHold ? 1 : 1 - (t - c - blinkHold) / o;
    return k * k * (3 - 2 * k);
  };

  const step = (dt: number) => {
    clock += dt;
    stats.pr = Math.round(pr * 100) / 100; stats.w = canvas.width; stats.h = canvas.height;

    if (opts.hour == null && clock > nextClock) { target = near(real(), hour); nextClock = clock + 30; }
    if (introT < INTRO) {
      introT = Math.min(INTRO, introT + dt);
      const u = introT / INTRO;
      hour = lerp(introFrom, target, u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    } else hour = lerp(hour, target, Math.min(1, dt * 2));
    const g = grade(hour);
    const nightNow = grade(target).night > 0.5; // target, not the intro sweep: decides ski vs dragon rider

    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 4);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 4);
    ptr.speed *= Math.pow(0.2, dt);

    // gusts roll across left → right
    nextGust -= dt;
    if (gust.dur > 0) {
      gust.life += dt; gust.x += gust.v * dt;
      gust.amp = Math.sin(Math.PI * clamp(gust.life / gust.dur, 0, 1)) * 0.9;
      if (gust.life >= gust.dur) { gust.dur = 0; gust.amp = 0; }
    } else if (nextGust <= 0) {
      gust.dur = rand(3, 5.5); gust.x = -400; gust.v = (W + 800) / gust.dur; gust.life = 0; nextGust = rand(4, 8);
      spawnWind();
    }
    for (let i = strokes.length - 1; i >= 0; i--) if (clock - strokes[i].t0 > strokes[i].life) strokes.splice(i, 1);
    for (let i = specks.length - 1; i >= 0; i--) {
      const p = specks[i];
      p.age += dt;
      p.vx += (windAt(p.x) * 70 + 20 - p.vx) * Math.min(1, dt * 0.6);
      p.x += p.vx * dt; p.y += (p.vy + Math.sin(clock * 1.7 + p.ph) * 9) * dt;
      if (p.age > p.life) specks.splice(i, 1);
    }

    // released flags: carried by the wind, tumbling, rising a little, then gone
    nextRelease -= dt;
    if (nextRelease <= 0) { releaseOne(); nextRelease = forceRelease ? rand(3, 5) : rand(9, 18); }
    for (let i = free.length - 1; i >= 0; i--) {
      const f = free[i];
      f.age += dt;
      const w = windAt(f.x);
      f.vx += (w * 140 + 30 - f.vx) * Math.min(1, dt * 0.8);
      f.vy += (-12 + Math.sin(clock * 1.3 + f.ph) * 40 - f.vy) * Math.min(1, dt * 0.9);
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.a += (f.va + Math.sin(clock * 1.7 + f.ph) * 0.8) * dt;
      if (f.x > W + 120 || f.y < -120 || f.age > 22) free.splice(i, 1);
    }

    // ripples age out
    for (let i = ripples.length - 1; i >= 0; i--) if (clock - ripples[i].t0 > 3.2) ripples.splice(i, 1);



    stats.hour = Math.round((((hour % 24) + 24) % 24) * 100) / 100;
    stats.night = Math.round(g.night * 100) / 100;
    if (!dragon && clock >= nextDragon) {
      const dir = forceDragon === 'l' ? -1 : forceDragon === 'r' ? 1 : Math.random() < 0.5 ? -1 : 1;
      const top = Math.max((ph.t - st.t) / st.s, 0) + 90;
      const y0 = rand(Math.min(top, SKY_FLOOR - 60), SKY_FLOOR - 40);
      const half = L.dragon.w / 2 + 60;
      const a = visR() + half, b = visL() - half;
      const [x0, x1] = dir < 0 ? [a, b] : [b, a];
      const ride = nightNow;
      dragon = { t0: clock, dur: clamp(Math.abs(x1 - x0) / 120, 14, 24), x0, x1, y0, y1: clamp(y0 + rand(-50, 30), top - 40, SKY_FLOOR - 40), dir, ph: rand(0, 10),
        ride, nextWave: clock + rand(2, 4), waveT0: -99 };
      nextDragon = clock + (forceDragon ? rand(6, 10) : 0) + (ride ? rand(30, 60) : rand(45, 90));
    }
    stats.dragon = !!dragon;
    stats.ride = !!dragon?.ride;
    if (!ski && clock >= nextSki && nightNow && forceDragon) nextSki = clock + rand(12, 20); // night skiing too, unless a dragon (with its rider) is forced
    if (!ski && clock >= nextSki) {
      ski = { t0: clock, dur: rand(7.6, 8.4), ph: rand(0, 10), turn: 0, rot: rand(0, 6),
        sparks: Array.from({ length: 14 }, () => ({ x: rand(-18, 18), v: rand(25, 60), d: rand(0, 0.35), s: rand(5, 10) })) };
      stats.skiRuns++;
    }
    stats.ski = !!ski;
    stats.free = free.length; stats.ripples = ripples.length; stats.strokes = strokes.length;
    draw(g, dt);

    if (!shown) {
      shown = true;
      canvas.style.opacity = '1';
      // the canvas draws its own Lungta string: drop the static one in this same frame so two
      // strings are never visible together (the GL one fades in with the canvas)
      hero.dataset.glFlags = 'true';
      window.setTimeout(() => { if (!disposed) hero.dataset.gl = 'true'; }, 700);
    }
  };

  // ---------- drawing
  const nightMix = (g: Grade) => clamp((g.night - 0.2) / 0.6, 0, 1);
  const sunCss = (g: Grade): [number, number] => {
    // the light source drifts across the painting with the day; moon at night
    const a = g.night > 0.5 ? clamp(1 - g.moonArc, 0, 1) : clamp(g.arc, 0, 1);
    return [ph.l + ph.w * lerp(0.08, 0.92, a), ph.t + ph.h * (0.18 + 0.12 * Math.abs(a - 0.5) * 2)];
  };
  const setGrade = (u: (n: string) => WebGLUniformLocation | null, g: Grade, far: number, glowK: number) => {
    gl.uniform3fv(u('uMul'), lerp3(g.nearMul, g.farMul, far));
    gl.uniform3fv(u('uAdd'), lerp3(g.nearAdd, g.farAdd, far));
    gl.uniform1f(u('uSat'), lerp(g.nearSat, g.farSat, far));
    gl.uniform1f(u('uGlowK'), glowK);
    const [sx, sy] = sunCss(g);
    gl.uniform4f(u('uSun'), sx, sy, Math.max(ph.w, ph.h) * 0.5, g.glowStr);
    gl.uniform3fv(u('uGlowCol'), g.glow);
  };

  const draw = (g: Grade, dt: number) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // ---- the painting, clipped to the photo
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.floor(ph.l * pr), Math.floor((H - ph.t - ph.h) * pr), Math.ceil(ph.w * pr), Math.ceil(ph.h * pr));
    const look = (cx: number) => (ptr.has ? clamp((ptr.x - (st.l + cx * st.s)) / (W * 0.5), -1, 1) : 0);
    const pupR = rectOf(L.pup), bgR = rectOf(L.bg);
    const draws: Draw[] = [
      { tex: 'bg', rect: bgR, depth: PAR.mount, mode: MODE.sky, far: 1, glowK: 1 },
    ];
    if (dragon) {
      const u = (clock - dragon.t0) / dragon.dur;
      if (u >= 1) dragon = null;
      else {
        const x = lerp(dragon.x0, dragon.x1, u);
        const y = lerp(dragon.y0, dragon.y1, u) + Math.sin(clock * 0.5 + dragon.ph) * 10 + wobble(clock * 0.3, 3) * 6;
        const vy = (dragon.y1 - dragon.y0) / (dragon.x1 - dragon.x0) + Math.cos(clock * 0.5 + dragon.ph) * 0.003;
        const r = rectOf(L.dragon);
        const fade = clamp(u / 0.08, 0, 1) * clamp((1 - u) / 0.08, 0, 1);
        draws.push({ tex: 'dragon', rect: [x - r[2] / 2, y - r[3] / 2, r[2], r[3]], depth: PAR.sky, mode: MODE.dragon, far: lerp(0.75, 0.3, g.night), glowK: 0.8,
          pivot: [0.5, 0.5], xf: [0, 0, clamp(Math.atan(vy) * 0.6, -0.1, 0.1), 1], flip: dragon.dir < 0, margin: 20, alpha: 0.85 * fade, outline: 0.35 });
        if (dragon.ride) {
          // seat on the back just behind the neck (texture uv, head faces right), riding the same body wave as the shader
          const fromHead = Math.abs(RIDE_SEAT[0] - 0.96), wgt = smoothstep(0.06, 0.7, fromHead);
          const wave = Math.sin(fromHead * 1.4 * 6.2832 - clock * 4.2) * 9 * wgt;
          const rot = clamp(Math.atan(vy) * 0.6, -0.1, 0.1), flip = dragon.dir < 0;
          const lx = ((flip ? 1 - RIDE_SEAT[0] : RIDE_SEAT[0]) - 0.5) * r[2], ly = (RIDE_SEAT[1] - 0.5) * r[3] + wave;
          const sx = x + Math.cos(rot) * lx - Math.sin(rot) * ly, sy = y + Math.sin(rot) * lx + Math.cos(rot) * ly;
          if (clock >= dragon.nextWave) { dragon.waveT0 = clock; dragon.nextWave = clock + RIDE_WAVE + rand(3, 6); }
          const tw = clock - dragon.waveT0, wk = clamp(Math.min(tw, RIDE_WAVE - tw) / 0.2, 0, 1); // cross-fade in/out 0.2 s
          const rb = assets.layers['spirit-ride'].box, rw = RIDE_W, rh = (rb[3] / rb[2]) * rw;
          const piv: [number, number] = [flip ? 1 - RIDE_PIV[0] : RIDE_PIV[0], RIDE_PIV[1]];
          const bob = Math.sin(clock * 3.1 + dragon.ph) * 0.6;
          const base = { depth: PAR.sky, mode: MODE.dragon, far: lerp(0.75, 0.3, g.night), glowK: 0.8, flip, margin: 4, outline: 0.35, wave: [0, 1.4, 4.2, 0.96] as [number, number, number, number] };
          const rect: [number, number, number, number] = [sx - piv[0] * rw, sy - piv[1] * rh + bob, rw, rh];
          draws.push({ ...base, tex: 'spirit-ride', rect, pivot: piv, xf: [0, 0, rot, 1], alpha: 0.85 * fade * (1 - wk) });
          if (wk > 0) draws.push({ ...base, tex: 'spirit-ride-wave', rect, pivot: piv, xf: [0, 0, rot, 1], alpha: 0.85 * fade * wk });
          stats.riderWave = Math.round(wk * 100) / 100;
          stats.riderAt = [st.l + sx * st.s, st.t + sy * st.s]; // hero-relative CSS px (screenshots)
        }
      }
    }
    if (ski) {
      const tRun = clock - ski.t0, u = Math.min(1, tRun / ski.dur);
      const tEnd = tRun - ski.dur; // > 0: down (fallen, then fallen-front)
      const tp = tEnd - FALL - FRONT; // > 0: teleporting
      if (tp >= TP) { ski = null; nextSki = clock + (forceSki ? rand(3, 5) : rand(12, 20)); }
      else {
        // along the drawn line A → B (arc length), easing out: the last STUMBLE s slide on to B, decelerating
        const e = u < 1 ? u * 0.82 + (1 - (1 - u) * (1 - u)) * 0.18 : 1;
        const [x0, y, vx, vy] = along(e);
        const tS = tRun - (ski.dur - STUMBLE); // > 0: stumbling
        const moving = u < 1;
        const carving = moving && tS < 0;
        if (moving) {
          const dir = Math.abs(vx) > 0.35 ? Math.sign(vx) : ski.turn;
          if (carving && dir !== ski.turn) { // switched direction in an S-bend: powder burst
            ski.turn = dir;
            for (let j = 0; j < 8; j++) skiTrail.push({ x: x0 + rand(-6, 6), y: y + rand(-3, 2), t: clock - rand(0, 0.2), big: rand(0.6, 1) });
          }
          const last = skiTrail[skiTrail.length - 1];
          if (!last || Math.hypot(last.x - x0, last.y - y) > 3) skiTrail.push({ x: x0, y: y - 1, t: clock });
        }
        if (tEnd > 0 && !ski.thump) { // sat down hard: burst of snow around it
          ski.thump = true;
          for (let j = 0; j < 16; j++) {
            const ang = (j / 16) * Math.PI * 2 + rand(-0.2, 0.2);
            skiTrail.push({ x: x0 + Math.cos(ang) * rand(6, 16), y: y + Math.sin(ang) * rand(2, 5), t: clock - rand(0, 0.12), big: rand(0.55, 1) });
          }
        }
        // stumble: decaying wobble + shake; fallen: thump squash, little dazed head shake
        const wob = tS > 0 && tEnd < 0 ? Math.exp(-tS * 1.5) : 0;
        const x = x0 + (wob ? Math.sin(tS * 38) * 1.2 * wob : 0);
        const bob = carving ? Math.sin(clock * 7 + ski.ph) * 0.9 : 0;
        const fadeIn = clamp(tRun / (ski.dur * 0.08), 0, 1);
        if (carving && Math.abs(vx) > 0.2) ski.rot = vx > 0 ? 1 : -1; // last carving direction, kept afterwards
        const right = ski.rot > 0; // sprites face left natively: mirror when carving to the right
        const slope = carving ? Math.atan2(vy, Math.abs(vx) + 1e-3) : 0;
        let rot = (right ? 1 : -1) * clamp(slope * 0.45, 0, 0.32), sx = 1, sy = 1;
        if (wob) rot += Math.sin(tS * 17) * 0.16 * wob;
        if (tEnd > 0 && tEnd < FALL) {
          const q = clamp(tEnd / 0.18, 0, 1), sq = Math.sin(Math.PI * q) * 0.14;
          sx = 1 + sq * 0.6; sy = 1 - sq;
          rot += Math.sin((tEnd - 0.45) * 14) * 0.05 * (tEnd > 0.45 && tEnd < 0.95 ? Math.sin(Math.PI * (tEnd - 0.45) / 0.5) : 0);
        }
        // teleport timeline (s after fallen-front): circle 0–0.25 expand, flash ~0.2, column 0.15–0.6,
        // spirit shrinks/fades upward 0.2–0.6, sparkles rise, circle fades 0.6–1.1
        stats.skiAt = [st.l + x * st.s, st.t + y * st.s]; // hero-relative CSS px (screenshots)
        stats.skiPhase = carving ? 'run' : tEnd < 0 ? 'stumble' : tEnd < FALL ? 'fallen' : tp < 0 ? 'front' : 'tp';
        const shrink = tp > 0.2 ? clamp((tp - 0.2) / 0.4, 0, 1) : 0;
        const sAlpha = fadeIn * (1 - shrink * shrink);
        const glowBase = { depth: PAR.mount, mode: MODE.glow, far: 0.85, glowK: 0 } as const;
        const cy = y + 3; // snow under its feet
        if (tp > -0.15) {
          const grow = clamp((tp + 0.15) / 0.4, 0, 1), ease = 1 - (1 - grow) ** 3;
          const cw = 102 * (0.25 + 0.75 * ease), fade = tp < 0.6 ? 1 : clamp(1 - (tp - 0.6) / 0.5, 0, 1);
          const flash = Math.exp(-(((tp - 0.22) / 0.08) ** 2)) * 1.6;
          draws.push({ ...glowBase, tex: 'puff', rect: [x - cw / 2, cy - cw * 0.17, cw, cw * 0.34], alpha: fade * Math.min(1, grow * 1.5), wave: [0, clock * 1.6, flash, 0.45] });
        }
        if (sAlpha > 0.01) {
          // frame + quick crossfade from the previous one (no popping); all registered on the snow contact point
          const cut = [ski.dur - STUMBLE, ski.dur, ski.dur + FALL];
          const keys = ['spirit', 'spirit-stumble', 'spirit-fallen', 'spirit-fallen-front'] as const;
          let i = 0;
          while (i < cut.length && tRun >= cut[i]) i++;
          const k = i > 0 ? clamp((tRun - cut[i - 1]) / XFADE, 0, 1) : 1;
          const layers: [number, number][] = k < 1 ? [[i - 1, 1], [i, k]] : [[i, 1]];
          for (const [fi, w] of layers) {
            const [rect, piv] = spiritRect(keys[fi], x, cy, right);
            // thump squash about the contact point
            const px = rect[0] + piv[0] * rect[2], py = rect[1] + piv[1] * rect[3], rw = rect[2] * sx, rh = rect[3] * sy;
            draws.push({ tex: keys[fi], rect: [px - piv[0] * rw, py - piv[1] * rh + bob - shrink * 26, rw, rh], depth: PAR.mount, mode: MODE.ski, far: 0.85, glowK: 0.9,
              pivot: piv, flip: right, xf: [0, 0, rot, 1 - shrink * 0.85], alpha: sAlpha * w });
          }
        }
        if (tp > 0.12 && tp < 0.75) { // vertical light column
          const k = Math.sin(Math.PI * clamp((tp - 0.12) / 0.63, 0, 1));
          const ch = 120 * (0.6 + 0.4 * k);
          draws.push({ ...glowBase, tex: 'puff', rect: [x - 11, cy - ch, 22, ch], alpha: k, wave: [1, 0, 0, 0] });
        }
        if (tp > 0.15) for (const p of ski.sparks) { // sparkles rising
          const a = tp - 0.15 - p.d;
          if (a <= 0 || a > 0.8) continue;
          const sz = p.s * (1 - a / 0.8 * 0.5);
          draws.push({ ...glowBase, tex: 'puff', rect: [x + p.x * (1 + a) - sz / 2, cy - 6 - p.v * a - sz / 2, sz, sz], alpha: Math.sin(Math.PI * a / 0.8), wave: [2, a * 6, 0, 0] });
        }
      }
    }
    for (let i = skiTrail.length - 1; i >= 0; i--) {
      const p = skiTrail[i], age = clock - p.t;
      const life = p.big ? 1.8 : 2.6;
      if (age > life) { skiTrail.splice(i, 1); continue; }
      const k = 1 - age / life, s = p.big ? (20 + age * 28) * p.big : 10 + age * 7;
      // thin powder line (small tight puffs) + a few looser puffs drifting up
      draws.splice(draws.findIndex((d) => d.tex.startsWith('spirit')) >= 0 ? draws.length - 1 : draws.length, 0,
        { tex: 'puff', rect: [p.x - s / 2, p.y - s * 0.4 - age * (p.big ? 10 : 3), s, s * 0.65], depth: PAR.mount, mode: MODE.ski, far: 0.85, glowK: 0.9, alpha: Math.min(1, (p.big ? 1.25 : 0.8) * k) });
    }
    draws.push(
      // the lake: the same background, masked to the water (bg-mask R) and run through the Pangong shader
      { tex: 'bg', rect: bgR, depth: PAR.lake, mode: MODE.lake, far: 0.6, glowK: 0.8 },
      { tex: 'ledge', rect: rectOf(L.ledge), depth: PAR.near, mode: MODE.plain, far: 0.3, glowK: 0.4, margin: 16 },
      { tex: 'cairn-l', rect: rectOf(L.cairnL), depth: PAR.near, mode: MODE.plain, far: 0.3, glowK: 0.4 },
      { tex: 'cairn-r', rect: rectOf(L.cairnR), depth: PAR.near, mode: MODE.plain, far: 0.3, glowK: 0.4 },
      { tex: 'bike', rect: rectOf(L.bike), depth: PAR.near, mode: MODE.char, far: 0.28, glowK: 0.3 },
      // the cat lies in the seat's dip (body bottom sunk into the cushion): soft dark contact shadow under the belly, no rim
      { tex: 'shadow', rect: [L.cat.x + L.cat.w * 0.06, L.cat.y + rectOf(L.cat)[3] - 9, L.cat.w * 0.86, 13], depth: PAR.near, mode: MODE.plain, far: 0.28, glowK: 0, alpha: 0.7 },
      { tex: 'cat-open', rect: rectOf(L.cat), depth: PAR.near, mode: MODE.char, far: 0.28, glowK: 0.3 },
      { tex: 'girl', rect: rectOf(L.girl), depth: PAR.near, mode: MODE.char, far: 0.25, glowK: 0.3, margin: 40, hair: hairSway(dt) },
      // the helmet sits on the gravel in front of her rock: soft contact shadow under it
      { tex: 'shadow', rect: shadowRect(L.helmet), depth: PAR.near, mode: MODE.plain, far: 0.26, glowK: 0, alpha: 0.55 },
      { tex: 'helmet', rect: rectOf(L.helmet), depth: PAR.near, mode: MODE.char, far: 0.26, glowK: 0.3 },
      { tex: 'pup', rect: pupR, depth: PAR.near, mode: MODE.char, far: 0.25, glowK: 0.3, pivot: [0.5, 0.95],
        xf: [0, 0, (wobble(clock * 0.3, 2) * 2.5 + look(pupR[0] + pupR[2] / 2) * 4) * DEG, 1] },
    );

    const blink = blinkAmt();
    if (blink > 0.01) {
      const i = draws.findIndex((d) => d.tex === 'cat-open');
      draws.splice(i + 1, 0, { ...draws[i], tex: 'cat-closed', alpha: blink });
    }
    stats.blink = Math.round(blink * 100) / 100;

    const { u } = layer;
    gl.useProgram(layer.p);
    gl.bindVertexArray(layerVao);
    gl.uniform3f(u('uStage'), st.l, st.t, st.s);
    gl.uniform2f(u('uRes'), W, H);
    gl.uniform1f(u('uTime'), clock);
    gl.uniform1f(u('uWind'), windAt(st.l + 2450 * st.s) - 0.5);
    gl.uniform1f(u('uNight'), g.night);
    gl.uniform3fv(u('uSkyTop'), g.skyTop);
    gl.uniform3fv(u('uSkyHor'), g.skyHor);
    gl.uniform1f(u('uSkyMix'), g.skyMix * 0.8);
    gl.uniform2f(u('uSkyBand'), ph.t, st.t + LAKE_SHORES[0] * st.s);
    gl.uniform2f(u('uLake'), LAKE_SHORES[0], LAKE_SHORES[1]);
    gl.uniform1f(u('uSpark'), clamp(g.glowStr * 2.2 + 0.35, 0, 1.2));
    const rip: number[] = [];
    for (let i = 0; i < 6; i++) { const r = ripples[i]; rip.push(...(r ? [r.x, r.y, clock - r.t0, r.k] : [0, 0, 0, 0])); }
    gl.uniform4fv(u('uRipple[0]'), rip);
    gl.uniform4f(u('uWave'), 9, 1.4, 4.2, 0.96);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, T['bg-night'].t);
    gl.uniform1i(u('uNightTex'), 1);
    // lake reflection source (the background itself) + the lake / sky mask
    ([['uSkyTex', 'bg', 2], ['uMaskTex', 'mask', 3]] as const).forEach(([name, key, unit]) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, T[key].t);
      gl.uniform1i(u(name), unit);
    });
    gl.uniform4fv(u('uSkyRect'), bgR);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, T.hair.t);
    gl.uniform1i(u('uHairTex'), 4);
    gl.uniform1f(u('uRefNight'), nightMix(g));
    const [mx0, my0] = sunCss(g);
    for (const d of draws) {
      const [ox, oy] = off(d.depth);
      gl.uniform2f(u('uOff'), ox, oy);
      // sky pixels of the background lag behind the mountains (frame px, per-pixel via mask G)
      const [sx, sy] = off(PAR.sky - PAR.mount);
      gl.uniform2f(u('uSkyShift'), d.mode === MODE.sky ? sx / st.s : 0, d.mode === MODE.sky ? sy / st.s : 0);
      setGrade(u, g, d.far, d.glowK);
      const tx = T[d.tex];
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tx.t);
      gl.uniform1i(u('uTex'), 0);
      gl.uniform4fv(u('uRect'), d.rect);
      gl.uniform4fv(u('uXf'), d.xf ?? [0, 0, 0, 1]);
      gl.uniform2fv(u('uPivot'), d.pivot ?? [0.5, 0.5]);
      gl.uniform1f(u('uMargin'), d.margin ?? 0);
      gl.uniform1i(u('uMode'), d.mode);
      gl.uniform2f(u('uTexel'), 1 / tx.w, 1 / tx.h);
      gl.uniform1f(u('uAlpha'), d.alpha ?? 1);
      gl.uniform1f(u('uFlip'), d.flip ? 1 : 0);
      gl.uniform1f(u('uNightMix'), d.mode === MODE.sky || d.mode === MODE.lake ? nightMix(g) : 0);
      gl.uniform1f(u('uOutline'), d.outline ?? 0);
      gl.uniform4fv(u('uWave'), d.wave ?? [9, 1.4, 4.2, 0.96]);
      gl.uniform2fv(u('uHair'), d.hair ?? [0, 0]);
      const cx = st.l + (d.rect[0] + d.rect[2] / 2) * st.s, cy = st.t + (d.rect[1] + d.rect[3] / 2) * st.s;
      const ml = Math.hypot(mx0 - cx, my0 - cy) || 1;
      gl.uniform3f(u('uMoonRim'), ((mx0 - cx) / ml) * (d.flip ? -1 : 1), (my0 - cy) / ml, d.tex.startsWith('cat') ? 0 : g.night * (d.mode === MODE.dragon ? 1.6 : 0.8)); // no moon rim on the black cat: it reads as a halo
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // ---- flags: scene string (clipped, graded), then the page string + free flags (whole hero)
    nFlags = 0;
    const [p0, p1] = buildFlags(pageRope, dt, g);
    const f0 = nFlags;
    for (const f of free) {
      const fade = clamp(f.age / 0.3, 0, 1) * clamp((22 - f.age) / 2, 0, 1);
      pushFlag(f.x, f.y, f.a, clamp(Math.atan2(f.vx, 40) * 0.9, 0.2, 1.4), f.w, f.h, f.col, f.ph, fade, windAt(f.x) + 0.6);
    }
    const f1 = nFlags;
    stats.flags = nFlags;
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, flagData, 0, nFlags * STRIDE);

    const rope = (r: Rope, col: [number, number, number, number], width: number) => {
      gl.useProgram(ropeP.p);
      gl.uniform2f(ropeP.u('uRes'), W, H);
      gl.uniform4fv(ropeP.u('uCol'), col);
      for (let i = 0; i <= ROPE_SEG; i++) {
        const [x, y] = r.pts[i];
        ropeData.set([x, y - width / 2, x, y + width / 2], i * 4);
      }
      gl.bindVertexArray(ropeVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, ropeBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ropeData);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (ROPE_SEG + 1) * 2);
    };
    const flags = (a: number, b: number, gradeK: number) => {
      if (b <= a) return;
      gl.useProgram(flagP.p);
      gl.uniform1f(flagP.u('uTime'), clock);
      gl.uniform2f(flagP.u('uRes'), W, H);
      gl.uniform1f(flagP.u('uGradeK'), gradeK);
      gl.uniform1f(flagP.u('uNight'), g.night);
      setGrade(flagP.u, g, 0.3, 0.3);
      gl.bindVertexArray(flagVao);
      // instance attributes start at instance `a`
      for (const [name, size, off] of [['aA', 4, 0], ['aB', 4, 16], ['aC', 2, 32]] as const) {
        const loc = gl.getAttribLocation(flagP.p, name);
        gl.bindBuffer(gl.ARRAY_BUFFER, inst);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * 4, a * STRIDE * 4 + off);
      }
      gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, b - a);
    };
    const night = g.night;
    // hand-drawn wind: drawn on with the pen, then erased from the tail; drifting with the air
    const drawWind = (nt: number) => {
      const col = lerp3([0.97, 0.98, 1], [0.8, 0.86, 0.98], nt);
      if (strokes.length) {
        gl.useProgram(strokeP.p);
        gl.uniform2f(strokeP.u('uRes'), W, H);
        gl.bindVertexArray(strokeVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, strokeBuf);
        const per = (STROKE_SEG + 1) * 2;
        strokes.forEach((s, k) => {
          const t = clock - s.t0;
          const dx = Math.max(0, t) * s.vx;
          const o = k * per * 4;
          for (let i = 0; i <= STROKE_SEG; i++) {
            const [x, y] = s.pts[i];
            const [xa, ya] = s.pts[Math.max(0, i - 1)], [xb, yb] = s.pts[Math.min(STROKE_SEG, i + 1)];
            const tl = Math.hypot(xb - xa, yb - ya) || 1;
            const nx = -(yb - ya) / tl, ny = (xb - xa) / tl;
            const wob = noise1(i * 0.21 + k * 7.3) * 0.35; // pen pressure
            const hw = (s.w + wob) * 0.5 + 0.5; // +0.5 px for the AA ramp
            strokeData.set([x + dx + nx * hw, y + ny * hw, i / STROKE_SEG, hw, x + dx - nx * hw, y - ny * hw, i / STROKE_SEG, -hw], o + i * 8);
          }
        });
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, strokeData, 0, strokes.length * per * 4);
        strokes.forEach((s, k) => {
          const u = (clock - s.t0) / s.life;
          if (u <= 0) return;
          const e = (x: number) => { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x); };
          gl.uniform2f(strokeP.u('uSpan'), e(u / 0.55) * 1.02, e((u - 0.4) / 0.6) * 1.02);
          gl.uniform4f(strokeP.u('uCol'), col[0], col[1], col[2], s.a * (0.75 - 0.3 * nt));
          gl.uniform1f(strokeP.u('uW'), s.w);
          gl.drawArrays(gl.TRIANGLE_STRIP, k * per, per);
        });
      }
      if (specks.length) {
        gl.useProgram(speckP.p);
        gl.uniform2f(speckP.u('uRes'), W, H);
        gl.uniform1f(speckP.u('uPr'), pr);
        gl.uniform3fv(speckP.u('uCol'), col);
        specks.forEach((p, i) => {
          const a = clamp(p.age / 0.5, 0, 1) * clamp((p.life - p.age) / 1, 0, 1) * (0.5 + 0.5 * Math.sin(clock * 5 + p.ph));
          speckData.set([p.x, p.y, p.size, a * 0.8], i * 4);
        });
        gl.bindVertexArray(speckVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, speckBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, speckData, 0, specks.length * 4);
        gl.drawArrays(gl.POINTS, 0, specks.length);
      }
    };
    drawWind(night);
    gl.disable(gl.SCISSOR_TEST);
    rope(pageRope, night > 0.5 ? [0.78, 0.74, 0.66, 0.8] : [0.42, 0.37, 0.28, 0.85], 1.5);
    flags(p0, p1, 0);
    flags(f0, f1, 0);
  };

  // ---------- run / pause (frame budget in ../gl/core)
  loop = frameLoop({
    observe: hero,
    step,
    idle: () => !dragon && !ski && free.length === 0 && ripples.length === 0 && introT >= INTRO,
    onQuality: (q) => { quality = q; resizeCanvas(); },
    stats: stats as unknown as LoopStats,
  });
  const ro = new ResizeObserver(() => onResize());
  ro.observe(hero);
  ro.observe(photo);
  const onLost = (e: Event) => { e.preventDefault(); dispose(); opts.onFail?.(); };
  canvas.addEventListener('webglcontextlost', onLost);
  loop.start();

  function dispose() {
    if (disposed) return;
    disposed = true;
    loop?.dispose();
    ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('scroll', poke);
    delete hero.dataset.gl;
    delete hero.dataset.glFlags;
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return { dispose };
}

export type { Placement };
export { aspect };
