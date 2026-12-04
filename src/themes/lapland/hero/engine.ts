import { compile, createContext, frameLoop, loadTextures, Tex, LoopStats } from '@/components/hero/gl/core';
import { LAYOUT, Mode, LayerId, Key, ORDER, DEPTH, rectOf, info, pickWidth, spriteUrl, aspect, widths, PORTRAIT_BELOW, BASE } from './layout';
import { currentSky } from './daycycle';
import { uploadTexture } from '@/components/hero/gl/core';
import { FULL_VS, SKY_FS, SPRITE_VS, SPRITE_FS, SNOW_VS, SNOW_FS, PUFF_VS, PUFF_FS } from './shaders';

/**
 * Lapland hero compositor (WebGL2, one canvas over the whole hero). Draws the
 * painted layers of layout.ts plus: sky day/blue-hour/night, stars, aurora
 * curtains (special on Christmas night) + shooting stars, aurora reflected on
 * the lake ice, cabin windows / fairy lights from the lit-vs-dark mask,
 * chimney smoke, mug steam, 3-layer snow, the spirit's sled loop, cat
 * blink, Ngọc's sky gaze, poodle hop on tap, night dragon fly-bys, mouse /
 * scroll parallax. Runs on gl/core.ts (budgeted frame loop, pauses off-screen).
 *
 * Hooks with no art yet: reindeer (REINDEER below), glass igloo.
 */

/** Reindeer: no sprites yet. When `reindeer-a` / `reindeer-b` exist, add them to layout.json + ORDER and draw near the lake. */
export const REINDEER: Key[] = [];

interface Opts { force?: boolean }

type Grade = { mul: [number, number, number]; add: [number, number, number] };

const SPIRIT_FRAMES = ['spirit-sled', 'spirit-wave', 'spirit-zoom', 'spirit-flip', 'spirit-dust', 'spirit-pull', 'sled'] as const;
type SF = (typeof SPIRIT_FRAMES)[number];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export async function startLaplandGL(hero: HTMLElement, domStage: HTMLElement, opts: Opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'lp-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = createContext(canvas, !!opts.force, true);
  if (!ctx) return null;
  const { gl, renderer } = ctx;
  const params = new URLSearchParams(window.location.search);
  const noSnow = params.get('snow') === '0';
  const pinQ = params.get('q') === '1';

  let alive = true;
  let W = 0, H = 0, dpr = 1, quality = 1;
  let mode: Mode = 'land';
  let s = 1, ox = 0, oy = 0;

  const measure = () => {
    const r = hero.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    mode = W / H < PORTRAIT_BELOW ? 'port' : 'land';
    const [fw, fh] = LAYOUT[mode].frame;
    s = Math.max(W / fw, H / fh);
    ox = (W - fw * s) * 0.5;
    oy = H - fh * s;
    dpr = Math.min(window.devicePixelRatio || 1, pinQ ? 3 : 2) * quality;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  };
  measure();

  // ---------------------------------------------------------------- textures
  const L = () => LAYOUT[mode].layers;
  // textures sized for ≤1.5 dpr (painted layers stay soft anyway; ?q=1 → up to 2)
  const screenW = (k: Key, w: number) => w * s * Math.min(window.devicePixelRatio || 1, pinQ ? 2 : 1.5);
  const files: Record<string, string> = {};
  const want = (k: Key, framePxW: number) => { files[k] = spriteUrl(k, pickWidth(k, screenW(k, framePxW))); };
  const lay = L();
  for (const id of ORDER) want(lay[id].key, lay[id].w);
  // the other frame (rotating a phone / resizing across the portrait threshold): small versions
  const other = LAYOUT[mode === 'land' ? 'port' : 'land'].layers;
  for (const id of ORDER) if (!files[other[id].key]) files[other[id].key] = spriteUrl(other[id].key, widths(other[id].key)[0]);
  { const k = other.sky.key.replace('sky-day', 'sky-night') as Key; if (!files[k]) files[k] = spriteUrl(k, widths(k)[0]); }
  const nightKey = (k: Key) => k.replace('sky-day', 'sky-night') as Key;
  want(nightKey(lay.sky.key), lay.sky.w);
  want('cabin-dark', lay.cabin.w);
  want('girl-gaze', lay.girl.w);
  want('cat-closed', lay.cat.w);
  const spH = LAYOUT[mode].spirit.h;
  const spScale = spH / info('spirit-sled').box[3];
  for (const k of SPIRIT_FRAMES) want(k, info(k).box[2] * spScale);
  files['lights'] = `${BASE}/cabin-lights.png?v=1`;
  files['ice'] = `${BASE}/lake-ice.png?v=1`;
  files['dragon'] = `${BASE}/dragon-720.webp`;
  // Santa's sleigh behind the dragon (asleep by day, tossing presents at night)
  const SLEIGH_W = 0.3; // × dragon width (frame px)
  const dragonW = () => (mode === 'port' ? 520 : 620);
  want('sleigh-sleep', dragonW() * SLEIGH_W);
  want('sleigh-drop', dragonW() * SLEIGH_W);

  const tex = await loadTextures(gl, files, () => alive);
  if (!tex) return null;
  Object.assign(tex, makeSleighBits(gl));

  // ---------------------------------------------------------------- programs
  const sky = compile(gl, FULL_VS, SKY_FS);
  const spr = compile(gl, SPRITE_VS, SPRITE_FS);
  const snow = compile(gl, SNOW_VS, SNOW_FS);
  const puff = compile(gl, PUFF_VS, PUFF_FS);

  const vaoFull = gl.createVertexArray()!;
  gl.bindVertexArray(vaoFull);
  const bFull = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bFull);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(sky.p, 'aPos'));
  gl.vertexAttribPointer(gl.getAttribLocation(sky.p, 'aPos'), 2, gl.FLOAT, false, 0, 0);

  // sprite strip: 24 columns × 1 row, triangle strip
  const COLS = 24;
  const strip: number[] = [];
  for (let i = 0; i <= COLS; i++) { const u = i / COLS; strip.push(u, 0, u, 1); }
  const vaoSpr = gl.createVertexArray()!;
  gl.bindVertexArray(vaoSpr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
  const aUv = gl.getAttribLocation(spr.p, 'aUv');
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

  const small = W < 700;
  const NSNOW = small ? 80 : 160;
  const seeds = new Float32Array(NSNOW * 4);
  for (let i = 0; i < NSNOW; i++) {
    // ~25% near (big, soft), rest mid/far
    const r = Math.random();
    const depth = r < 0.45 ? Math.random() * 0.33 : r < 0.75 ? 0.33 + Math.random() * 0.34 : 0.67 + Math.random() * 0.33;
    seeds.set([Math.random(), Math.random(), depth, Math.random()], i * 4);
  }
  const vaoSnow = gl.createVertexArray()!;
  gl.bindVertexArray(vaoSnow);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const aSeed = gl.getAttribLocation(snow.p, 'aSeed');
  gl.enableVertexAttribArray(aSeed);
  gl.vertexAttribPointer(aSeed, 4, gl.FLOAT, false, 0, 0);

  const NPUFF = 18;
  const ps = new Float32Array(NPUFF * 2);
  for (let i = 0; i < NPUFF; i++) ps.set([i / NPUFF, Math.random()], i * 2);
  const vaoPuff = gl.createVertexArray()!;
  gl.bindVertexArray(vaoPuff);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, ps, gl.STATIC_DRAW);
  const aPs = gl.getAttribLocation(puff.p, 'aSeed');
  gl.enableVertexAttribArray(aPs);
  gl.vertexAttribPointer(aPs, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // ---------------------------------------------------------------- state
  let time = 0;
  let skyState = currentSky();
  let skyCheck = 0;
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  const fh = () => LAYOUT[mode].frame[1];
  const fw = () => LAYOUT[mode].frame[0];

  // girl gaze: always at night, otherwise a few seconds every ~25 s
  let gaze = 0, gazeT = 0, nextGaze = 8 + Math.random() * 10;
  // cat blink
  let blinkUntil = 0, nextBlink = 2 + Math.random() * 3;
  // poodle hop
  let hopT = -1;
  // dragon fly-by (night only)
  const dragonParam = params.get('dragon');
  let dragon: Dragon | null = null;
  let nextDragon = dragonParam ? 1.5 : 20 + Math.random() * 30;
  // little things left behind by the sleigh: 'z' letters (day) and falling presents (night), frame px
  type Bit = { x: number; y: number; vx: number; vy: number; t: number; life: number; kind: number; spin: number; a0: number };
  const bits: Bit[] = [];
  let nextBit = 0.4;
  // shooting stars (Christmas night)
  let shoot: { x: number; y: number; dx: number; dy: number; t: number } | null = null;
  let nextShoot = 6 + Math.random() * 10;
  // spirit loop
  const SP = { wave: 3.6, sit: 0.7, ride: 2.3, flip: 1.5, dust: 2.4, pull: 7.5 };
  const spTotal = Object.values(SP).reduce((a, b) => a + b, 0);
  let spT = 0, spWaveBoost = 0;

  const grade = (night: number, blue: number, depth: number): Grade => {
    const b: Grade = { mul: [0.64, 0.72, 1.0], add: [0.0, 0.02, 0.07] };
    const n: Grade = { mul: [0.30, 0.37, 0.58], add: [0.012, 0.025, 0.065] };
    // far layers sit in more haze at night
    const nn = Math.min(1, night * (1 + 0.1 * (1 - depth)));
    const m = [0, 1, 2].map((i) => mix(mix(1, b.mul[i], blue), n.mul[i], nn)) as Grade['mul'];
    const a = [0, 1, 2].map((i) => mix(mix(0, b.add[i], blue), n.add[i], nn)) as Grade['add'];
    return { mul: m, add: a };
  };

  const bindTex = (unit: number, t: Tex | undefined, prog: ReturnType<typeof compile>, name: string) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t ? t.t : null);
    gl.uniform1i(prog.u(name), unit);
  };

  const commonAurora = (prog: ReturnType<typeof compile>) => {
    gl.uniform1f(prog.u('uAurora'), Math.min(1.6, skyState.aurora * (1 + skyState.auroraBoost * 0.6)));
    gl.uniform1f(prog.u('uXmas'), skyState.xmas ? 1 : 0);
    gl.uniform1f(prog.u('uTime'), time);
    gl.uniform1f(prog.u('uFrameAspect'), fw() / fh());
    gl.uniform1f(prog.u('uTop'), mode === 'port' ? 0.05 : 0.0);
    gl.uniform1f(prog.u('uFh'), fh());
    gl.uniform4f(prog.u('uMap'), s, ox, oy, fw());
  };

  /** CSS px rect of a placement incl. parallax. */
  const cssRect = (id: LayerId | null, x: number, y: number, w: number, h: number, depth = 20) => {
    const d = id ? DEPTH[id] : depth;
    return [ox + (x + par.x * d) * s, oy + (y + par.y * d * 0.5) * s, w * s, h * s] as const;
  };

  interface DrawOpts {
    tex: Tex; rect: readonly [number, number, number, number]; alpha?: number; depth?: number;
    angle?: number; pivot?: [number, number]; flip?: boolean; wave?: [number, number, number];
    lit?: Tex; ice?: Tex; warm?: number;
  }
  const drawSprite = (o: DrawOpts) => {
    // a texture of the other frame (phone rotated after start) is not loaded: skip
    if (!o.tex) return;
    gl.useProgram(spr.p);
    gl.bindVertexArray(vaoSpr);
    gl.uniform2f(spr.u('uRes'), W, H);
    gl.uniform4f(spr.u('uRect'), o.rect[0], o.rect[1], o.rect[2], o.rect[3]);
    gl.uniform2f(spr.u('uPivot'), o.pivot?.[0] ?? 0.5, o.pivot?.[1] ?? 1);
    gl.uniform1f(spr.u('uAngle'), o.angle ?? 0);
    gl.uniform1f(spr.u('uFlip'), o.flip ? 1 : 0);
    gl.uniform3f(spr.u('uWave'), o.wave?.[0] ?? 0, o.wave?.[1] ?? 1, o.wave?.[2] ?? 0);
    gl.uniform1f(spr.u('uAlpha'), o.alpha ?? 1);
    const g = grade(skyState.night, skyState.blue, o.depth ?? 0.5);
    gl.uniform3f(spr.u('uMul'), ...g.mul);
    gl.uniform3f(spr.u('uAdd'), ...g.add);
    gl.uniform1f(spr.u('uNight'), skyState.night);
    gl.uniform1f(spr.u('uLights'), skyState.lights);
    gl.uniform1f(spr.u('uWarm'), o.warm ?? 0);
    gl.uniform1f(spr.u('uShore'), shoreQ);
    commonAurora(spr);
    bindTex(0, o.tex, spr, 'uTex');
    gl.uniform1f(spr.u('uMaskOn'), o.lit ? 1 : 0);
    gl.uniform1f(spr.u('uIceOn'), o.ice ? 1 : 0);
    bindTex(1, o.lit ?? o.tex, spr, 'uLit');
    bindTex(2, o.lit ? tex.lights : o.tex, spr, 'uMask');
    bindTex(3, o.ice ?? o.tex, spr, 'uIce');
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLS + 1) * 2);
  };

  const drawLayer = (id: LayerId, extra: Partial<DrawOpts> = {}, key?: Key) => {
    const p = L()[id];
    const k = key ?? p.key;
    const [x, y, w, h] = rectOf({ ...p, key: k });
    drawSprite({ tex: tex[k], rect: cssRect(id, x, y, w, h), depth: DEPTH[id] / 48, ...extra });
  };

  // lake far shore in q units (frame y / fh), for the reflection mirror line
  let shoreQ = 0;
  const updateShore = () => {
    const p = L().lake;
    const b = info(p.key).box;
    shoreQ = (p.y + (828 - b[1]) * (p.w / b[2])) / fh();
  };
  updateShore();

  const drawSnow = (lo: number, hi: number) => {
    if (noSnow) return;
    gl.useProgram(snow.p);
    gl.bindVertexArray(vaoSnow);
    gl.uniform2f(snow.u('uRes'), W, H);
    gl.uniform1f(snow.u('uTime'), time);
    gl.uniform1f(snow.u('uScale'), Math.max(0.7, Math.min(1.3, W / 1400)));
    gl.uniform1f(snow.u('uDepthLo'), lo);
    gl.uniform1f(snow.u('uDepthHi'), hi);
    gl.uniform1f(snow.u('uWind'), 1);
    gl.uniform1f(snow.u('uNight'), skyState.night);
    const t = LAYOUT[mode].text;
    gl.uniform4f(snow.u('uText'), ox + t[0] * s, oy + t[1] * s, ox + t[2] * s, oy + t[3] * s);
    gl.uniform2f(snow.u('uPar'), par.x * 30 * s, par.y * 15 * s);
    gl.drawArrays(gl.POINTS, 0, NSNOW);
  };

  const drawPuff = (emit: [number, number], o: { life: number; rise: number; drift: number; size: number; color: [number, number, number]; opacity: number; burst?: number; on?: number; time?: number }) => {
    gl.useProgram(puff.p);
    gl.bindVertexArray(vaoPuff);
    gl.uniform2f(puff.u('uRes'), W, H);
    gl.uniform1f(puff.u('uTime'), o.time ?? time);
    gl.uniform1f(puff.u('uLife'), o.life);
    gl.uniform1f(puff.u('uScale'), s * 2);
    gl.uniform1f(puff.u('uRise'), o.rise);
    gl.uniform1f(puff.u('uDrift'), o.drift);
    gl.uniform1f(puff.u('uSize'), o.size);
    gl.uniform1f(puff.u('uOn'), o.on ?? 1);
    gl.uniform1f(puff.u('uBurst'), o.burst ?? 0);
    gl.uniform2f(puff.u('uEmit'), emit[0], emit[1]);
    gl.uniform3f(puff.u('uColor'), ...o.color);
    gl.uniform1f(puff.u('uOpacity'), o.opacity);
    gl.drawArrays(gl.POINTS, 0, NPUFF);
  };

  /** Point inside a layer (u, v of its crop box) → CSS px, with parallax. */
  const at = (id: LayerId, u: number, v: number): [number, number] => {
    const [x, y, w, h] = rectOf(L()[id]);
    const r = cssRect(id, x, y, w, h);
    return [r[0] + u * r[2], r[1] + v * r[3]];
  };

  // ---------------------------------------------------------------- dragon + sleigh
  type Dragon = { t: number; dir: 1 | -1; dur: number; y: number };
  /** body wave like the Ladakh/forest dragon: amp (frame px), cycles along the body, speed */
  const DRAGON_WAVE = [9, 1.4, 4.2] as const;
  /** dragon top-left (frame px) at time t of the pass, and its fade */
  const dragonPose = (d: Dragon, t: number) => {
    const dw = dragonW(), dh = dw * (187 / 720);
    const u = Math.max(0, Math.min(1, t / d.dur));
    const x0 = d.dir > 0 ? -dw - 50 - dw * SLEIGH_W * 1.3 : fw() + 50;
    const x1 = d.dir > 0 ? fw() + 50 : -dw - 50 - dw * SLEIGH_W * 1.3;
    return { x: mix(x0, x1, u), y: d.y * fh() + Math.sin(t * 0.5 + d.y * 40) * 10 + Math.sin(t * 0.3 * 2.7 + 1.3) * 4, dw, dh, alpha: Math.min(1, u * 8, (1 - u) * 8) };
  };
  /** point of the dragon art (unflipped uv) in frame px, incl. the body wave of the sprite shader */
  const dragonAt = (d: Dragon, t: number, u: number, v: number) => {
    const p = dragonPose(d, t);
    const su = d.dir < 0 ? 1 - u : u; // screen-space uv
    const smooth = (e0: number, e1: number, x: number) => { const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
    const fromHead = Math.abs(u - 0.96); // same as SPRITE_VS (texture space)
    const w = DRAGON_WAVE[0] * Math.sin(fromHead * DRAGON_WAVE[1] * 6.2831 - time * DRAGON_WAVE[2]) * smooth(0.06, 0.7, fromHead);
    return [p.x + su * p.dw, p.y + v * p.dh + w] as const;
  };
  const sleighPose = (d: Dragon, t: number) => {
    const lagT = t - 0.35; // trails the dragon's bob
    const p = dragonPose(d, lagT);
    const sw = p.dw * SLEIGH_W, sh = sw * (info('sleigh-sleep').box[3] / info('sleigh-sleep').box[2]);
    const ring = (info('sleigh-sleep') as unknown as { ring: [number, number] }).ring;
    const ru = d.dir < 0 ? 1 - ring[0] : ring[0];
    // ring sits a little behind the tail tip and below it
    const tailU = d.dir < 0 ? 0.97 : 0.03;
    const gap = p.dw * 0.07;
    const rx = p.x + tailU * p.dw - d.dir * gap;
    const ry = p.y + p.dh * 0.62 + Math.sin(time * 2.1) * 4;
    const x = rx - ru * sw, y = ry - ring[1] * sh;
    const tilt = Math.sin(time * 1.1) * 0.025;
    const q = dragonPose(d, lagT + 0.05);
    return {
      x, y, sw, sh, rx, ry, tilt, alpha: p.alpha, vx: (q.x - p.x) / 0.05,
      /** sleigh art uv (unflipped) → frame px (ignores the small tilt) */
      at: (u: number, v: number) => [x + (d.dir < 0 ? 1 - u : u) * sw, y + v * sh] as const,
    };
  };
  const drawRein = (a: readonly [number, number], b: readonly [number, number], sag: number, alpha: number, thick: number) => {
    // a sagging leather strap from a to b in 4 straight pieces
    const N = 4;
    let prev = a;
    for (let i = 1; i <= N; i++) {
      const k = i / N;
      const pt = [mix(a[0], b[0], k), mix(a[1], b[1], k) + Math.sin(k * Math.PI) * sag] as const;
      const len = Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) + 1;
      const ang = Math.atan2(pt[1] - prev[1], pt[0] - prev[0]);
      drawSprite({ tex: tex.rein, rect: cssRect(null, prev[0], prev[1] - thick / 2, len, thick, 6), pivot: [0, 0.5], angle: ang, alpha, depth: 0, warm: 0 });
      prev = pt;
    }
  };
  const drawDragon = (d: Dragon) => {
    const p = dragonPose(d, d.t);
    const sl = sleighPose(d, d.t);
    const asleep = skyState.night < 0.5;
    // reins: harness at the hind legs → the sleigh's ring (two straps)
    const h1 = dragonAt(d, d.t, 0.40, 0.80), h2 = dragonAt(d, d.t, 0.47, 0.82);
    drawRein(h2, [sl.rx, sl.ry - 2], 10, Math.min(p.alpha, sl.alpha), 3.2);
    drawSprite({ tex: tex.dragon, rect: cssRect(null, p.x, p.y, p.dw, p.dh, 6), flip: d.dir < 0, wave: [DRAGON_WAVE[0] * s, DRAGON_WAVE[1], DRAGON_WAVE[2]], alpha: p.alpha, depth: 0, warm: 0 });
    drawScarfTail(d, p.dh, p.alpha);
    drawHatScarf(d, p.dh, p.alpha);
    drawSprite({ tex: tex[asleep ? 'sleigh-sleep' : 'sleigh-drop'], rect: cssRect(null, sl.x, sl.y, sl.sw, sl.sh, 6), flip: d.dir < 0, pivot: [d.dir < 0 ? 1 - 0.83 : 0.83, 0.52], angle: sl.tilt, alpha: sl.alpha, depth: 0, warm: 0 });
    drawRein(h1, [sl.rx, sl.ry + 2], 14, Math.min(p.alpha, sl.alpha), 3.2);
  };
  // Santa hat + knitted scarf (code-painted textures), pinned to the head / neck through dragonAt so they
  // ride the body wave and mirror on right-to-left passes
  const drawHatScarf = (d: Dragon, dh: number, alpha: number) => {
    const fl = d.dir < 0;
    // scarf wrap around the neck, just behind the cheek fur
    const [nx, ny] = dragonAt(d, d.t, 0.858, 0.45);
    const ww = dh * 0.24, wh = dh * 0.36;
    drawSprite({ tex: tex.scarfWrap, rect: cssRect(null, nx - ww / 2, ny - wh / 2, ww, wh, 6), pivot: [0.5, 0.5], angle: -d.dir * 0.42, flip: fl, alpha, depth: 0, warm: 0 });
    // hat on the crown between antlers and ear, tip flopping back; a little bounce
    const [hx, hy] = dragonAt(d, d.t, 0.915, 0.31);
    const hw = dh * 0.62, hh = hw;
    drawSprite({ tex: tex.hat, rect: cssRect(null, hx - hw * (fl ? 0.38 : 0.62), hy - hh * 0.86, hw, hh, 6), pivot: [fl ? 0.38 : 0.62, 0.86], angle: -d.dir * (0.08 + Math.sin(time * 3.1) * 0.04), flip: fl, alpha, depth: 0, warm: 0 });
    stats.head = cssPt(hx, hy);
  };
  const drawScarfTail = (d: Dragon, dh: number, alpha: number) => {
    // two knitted ends streaming back in the wind, each a chain of short pieces with a travelling flutter
    for (const [v0, ph, len] of [[0.47, 0, 1], [0.52, 1.7, 0.75]] as const) {
      let [x, y] = dragonAt(d, d.t, 0.85, v0);
      const N = 6, seg = dh * 0.12 * len, th = dh * 0.13;
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1);
        const ang = (d.dir > 0 ? Math.PI : 0) + d.dir * (0.22 + Math.sin(time * 7 - i * 0.9 + ph) * 0.24 * (0.3 + k));
        const last = i === N - 1;
        drawSprite({ tex: last ? tex.scarfEnd : tex.scarfSeg, rect: cssRect(null, x, y - th / 2, seg * (last ? 1.25 : 1.08), th, 6), pivot: [0, 0.5], angle: ang, alpha, depth: 0, warm: 0 });
        x += Math.cos(ang) * seg; y += Math.sin(ang) * seg;
      }
    }
  };
  const drawBits = () => {
    for (const b of bits) {
      const k = b.t / b.life;
      const fade = Math.min(1, b.t / 0.25) * (1 - Math.max(0, (k - 0.6) / 0.4));
      if (b.kind === 0) {
        const sz = 34 + 26 * k;
        drawSprite({ tex: tex.zz, rect: cssRect(null, b.x - sz / 2, b.y - sz, sz, sz, 6), pivot: [0.5, 0.5], angle: b.a0 + Math.sin(b.t * 2) * 0.15, alpha: fade * 0.95, depth: 0, warm: 0 });
      } else {
        const sz = 22;
        // faint sparkle trail above the falling present (screen-space puff, not graded so it glows)
        drawPuff(cssPt(b.x, b.y), { life: 0.8, rise: 26, drift: -b.vx * 0.12, size: 3, color: [1, 0.9, 0.6], opacity: 0.7 * fade, time: time + b.a0 });
        drawSprite({ tex: tex[`gift${b.kind}`], rect: cssRect(null, b.x - sz / 2, b.y - sz / 2, sz, sz, 6), pivot: [0.5, 0.5], angle: b.a0 + b.spin * b.t, alpha: fade, depth: 0.1, warm: 0 });
      }
    }
  };
  const cssPt = (x: number, y: number): [number, number] => { const r = cssRect(null, x, y, 0, 0, 6); return [r[0], r[1]]; };

  // ---------------------------------------------------------------- spirit
  const spiritDraw = () => {
    const sp = LAYOUT[mode].spirit;
    const sc = sp.h / info('spirit-sled').box[3];
    const [ax, ay] = sp.a, [bx, by] = sp.b;
    const slope = Math.atan2(by - ay, bx - ax);
    const k0 = sp.h / 170; // offsets were tuned for a 170 px spirit
    let t = spT;
    const frame = (k: SF, x: number, y: number, o: Partial<DrawOpts> = {}) => {
      const b = info(k as Key).box;
      const an = info(k as Key).anchor ?? [0.5, 1];
      const w = b[2] * sc, h = b[3] * sc;
      const flip = !!o.flip;
      const axu = flip ? 1 - an[0] : an[0];
      drawSprite({ tex: tex[k], rect: cssRect('fells', x - axu * w, y - an[1] * h, w, h), depth: 0.12, pivot: [axu, an[1]], warm: 0, ...o });
    };
    if (t < SP.wave) {
      const k: SF = Math.floor(t / 0.55) % 2 ? 'spirit-wave' : 'spirit-sled';
      frame(k, ax, ay, { angle: slope * 0.35 });
      return;
    }
    t -= SP.wave;
    if (t < SP.sit) { frame('spirit-sled', ax, ay, { angle: slope * 0.35 * (1 - t / SP.sit) + slope * (t / SP.sit) * 0.8 }); return; }
    t -= SP.sit;
    if (t < SP.ride) {
      const u = t / SP.ride;
      const e = u * u; // accelerating downhill
      const x = mix(ax, bx, e), y = mix(ay, by, e) - Math.sin(e * Math.PI) * 10 * k0;
      frame(e > 0.25 ? 'spirit-zoom' : 'spirit-sled', x, y, { angle: slope * 0.8 + Math.sin(time * 18) * 0.015 });
      return;
    }
    t -= SP.ride;
    if (t < SP.flip) {
      const pop = Math.min(1, t / 0.18);
      frame('spirit-flip', bx + 25 * k0, by + 6 * k0, { alpha: pop });
      return;
    }
    t -= SP.flip;
    if (t < SP.dust) {
      // sled lies on its side next to the spirit, who pats the snow off
      frame('sled', bx + 70 * k0, by + 4 * k0, { angle: 0.18 });
      frame('spirit-dust', bx, by, { angle: Math.sin(time * 9) * 0.03 });
      return;
    }
    t -= SP.dust;
    const u = Math.min(1, t / SP.pull);
    const x = mix(bx, ax, u), y = mix(by, ay, u);
    frame('spirit-pull', x + 40 * k0, y - Math.abs(Math.sin(time * 5)) * 3 * k0, { angle: slope * 0.6 });
  };

  // ---------------------------------------------------------------- input
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    par.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    par.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    loop.poke();
  };
  const toFrame = (cx: number, cy: number) => {
    const r = hero.getBoundingClientRect();
    return [(cx - r.left - ox) / s, (cy - r.top - oy) / s];
  };
  const onDown = (e: PointerEvent) => {
    const [fx, fy] = toFrame(e.clientX, e.clientY);
    const [px, py, pw, ph] = rectOf(L().poodle);
    if (fx > px && fx < px + pw && fy > py && fy < py + ph) { hopT = 0; loop.poke(); }
    const sp = LAYOUT[mode].spirit;
    if (Math.hypot(fx - sp.a[0], fy - (sp.a[1] - sp.h / 2)) < sp.h && spT < SP.wave) spWaveBoost = 2;
  };
  const onScroll = () => {
    if (mode !== 'port') return;
    const r = hero.getBoundingClientRect();
    par.ty = Math.max(-1, Math.min(1, -r.top / r.height * 2));
  };
  hero.addEventListener('pointermove', onMove);
  hero.addEventListener('pointerdown', onDown);
  window.addEventListener('scroll', onScroll, { passive: true });
  const ro = new ResizeObserver(() => { measure(); updateShore(); });
  ro.observe(hero);

  // ---------------------------------------------------------------- frame
  const stats: LoopStats & Record<string, unknown> = { cap: 60, idle: false, paused: false, lowPower: false, fps: 0, ms: 0, quality: 1, inputAgo: 0 };
  let firstFrame = true;

  const step = (dt: number) => {
    time += dt;
    skyCheck -= dt;
    if (skyCheck <= 0) { skyState = currentSky(); skyCheck = 30; }
    par.x += (par.tx - par.x) * Math.min(1, dt * 3);
    par.y += (par.ty - par.y) * Math.min(1, dt * 3);

    // timers
    const night = skyState.night > 0.6;
    gazeT -= dt;
    if (!night) {
      nextGaze -= dt;
      if (nextGaze <= 0) { gazeT = 4.5; nextGaze = 22 + Math.random() * 12; }
    }
    const gazeTarget = night || gazeT > 0 ? 1 : 0;
    gaze += (gazeTarget - gaze) * Math.min(1, dt * 4);
    nextBlink -= dt;
    if (nextBlink <= 0) { blinkUntil = time + 0.16; nextBlink = 2.5 + Math.random() * 4.5; }
    if (hopT >= 0) { hopT += dt; if (hopT > 0.6) hopT = -1; }
    spT = (spT + dt * (spWaveBoost > 0 && spT < SP.wave ? 0.3 : 1)) % spTotal;
    spWaveBoost = Math.max(0, spWaveBoost - dt);

    {
      nextDragon -= dt;
      if (!dragon && nextDragon <= 0) {
        const dir: 1 | -1 = dragonParam === 'l' ? -1 : dragonParam === 'r' ? 1 : Math.random() < 0.5 ? 1 : -1;
        dragon = { t: 0, dir, dur: mode === 'port' ? 9 : 14, y: (mode === 'port' ? 0.2 : 0.16) + Math.random() * 0.06 };
        nextDragon = 45 + Math.random() * 35;
      }
    }
    if (dragon) { dragon.t += dt; if (dragon.t > dragon.dur) dragon = null; }
    if (dragon) {
      nextBit -= dt;
      const sl = sleighPose(dragon, dragon.t);
      if (nextBit <= 0 && sl.alpha > 0.6) {
        const asleep = skyState.night < 0.5;
        const [hx, hy] = sl.at(asleep ? 0.44 : 0.56, asleep ? 0.08 : 0.5);
        if (asleep) bits.push({ x: hx, y: hy, vx: -dragon.dir * 18, vy: -46, t: 0, life: 2.6, kind: 0, spin: 0, a0: (Math.random() - 0.5) * 0.3 });
        else bits.push({ x: hx, y: hy, vx: sl.vx * 0.55 + (Math.random() - 0.5) * 20, vy: -20, t: 0, life: 2.6, kind: 1 + (bits.length % 3), spin: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 1.5), a0: Math.random() * 6 });
        nextBit = asleep ? 0.8 + Math.random() * 0.4 : 0.9 + Math.random() * 0.6;
      }
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.t += dt;
      if (b.kind > 0) { b.vy += 95 * dt; b.vx *= 1 - 0.6 * dt; }
      b.x += (b.vx + (b.kind > 0 ? Math.sin(b.t * 3 + b.a0) * 22 : Math.sin(b.t * 2.4) * 10)) * dt;
      b.y += b.vy * dt;
      if (b.t > b.life) bits.splice(i, 1);
    }

    if (skyState.xmas || skyState.auroraBoost) {
      nextShoot -= dt;
      if (!shoot && nextShoot <= 0) {
        const asp = fw() / fh();
        shoot = { x: 0.2 + Math.random() * (asp - 0.5), y: 0.04 + Math.random() * 0.12, dx: 0.6 + Math.random() * 0.3, dy: 0.35, t: 0 };
        if (Math.random() < 0.5) shoot.dx *= -1;
        nextShoot = 60 + Math.random() * 30;
      }
    }
    if (shoot) { shoot.t += dt; if (shoot.t > 1.1) shoot = null; }

    // ---- draw
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // sky
    gl.useProgram(sky.p);
    gl.bindVertexArray(vaoFull);
    gl.uniform2f(sky.u('uRes'), W, H);
    const sp = L().sky;
    const sr = cssRect('sky', sp.x, sp.y, sp.w, sp.w * aspect(sp.key));
    gl.uniform4f(sky.u('uSkyRect'), sr[0], sr[1], sr[2], sr[3]);
    gl.uniform1f(sky.u('uNight'), skyState.night);
    gl.uniform1f(sky.u('uBlue'), skyState.blue);
    gl.uniform1f(sky.u('uStars'), skyState.stars);
    commonAurora(sky);
    if (shoot) {
      const len = Math.hypot(shoot.dx, shoot.dy);
      const p = Math.min(1, shoot.t / 0.9);
      gl.uniform4f(sky.u('uShoot'), shoot.x, shoot.y, p * 0.45, Math.sin(Math.min(1, shoot.t / 1.1) * Math.PI));
      gl.uniform2f(sky.u('uShootDir'), shoot.dx / len, shoot.dy / len);
    } else gl.uniform4f(sky.u('uShoot'), 0, 0, 0, 0);
    bindTex(0, tex[sp.key], sky, 'uDay');
    bindTex(1, tex[nightKey(sp.key)], sky, 'uNightTex');
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // dragon + Santa's sleigh through the sky (behind the fells)
    if (dragon) drawDragon(dragon);
    drawBits();

    drawLayer('fells', { depth: 0.1 });
    spiritDraw();
    drawLayer('forest', { depth: 0.2 });
    drawSnow(0, 0.33);
    drawLayer('lake', { ice: tex.ice, depth: 0.35 });
    // cabin: dark painting graded, lit painting through the window/bulb mask
    drawLayer('cabin', { lit: tex.cabin, depth: 0.45 }, 'cabin-dark');
    // chimney smoke
    const chim = at('cabin', 0.713, 0.03);
    drawPuff(chim, { life: 9, rise: 210, drift: 120, size: 70, color: skyState.night > 0.5 ? [0.55, 0.6, 0.72] : [0.92, 0.93, 0.96], opacity: 0.2 });
    drawLayer('cat', { warm: 0.0 }, time < blinkUntil ? 'cat-closed' : 'cat-open');
    // Ngọc: breathing (tiny vertical scale about the bench), gaze crossfade
    {
      const p = L().girl;
      const [x, y, w, h] = rectOf(p);
      const br = Math.sin(time * 1.6) * 0.004;
      const r = cssRect('girl', x, y - h * br, w, h * (1 + br));
      if (gaze < 0.99) drawSprite({ tex: tex.girl, rect: r, depth: 0.6, warm: 0.6 });
      if (gaze > 0.01) drawSprite({ tex: tex['girl-gaze'], rect: r, alpha: gaze, depth: 0.6, warm: 0.6 });
      // mug steam: 3 curling wisps from the centre of the rim (the mug sits lower in the gaze frame),
      // rising ~1.5× the mug height; a soft glow pass at night so it reads against the dark
      const rim = (du: number): [number, number] => {
        const [nx, ny] = at('girl', 0.498 + du, 0.37);
        const [gx, gy] = at('girl', 0.486 + du, 0.481);
        return [mix(nx, gx, gaze), mix(ny, gy, gaze)];
      };
      const nightK = skyState.night;
      ([[-0.011, 0], [0.001, 1.13], [0.012, 2.31]] as const).forEach(([du, dt]) => {
        const e = rim(du);
        if (nightK > 0.05) drawPuff(e, { life: 3.2, rise: 34, drift: 3, size: 22, color: [1, 0.96, 0.88], opacity: 0.1 * nightK, time: time + dt });
        // day: a faint cool grey so white steam still reads over the white snow; night: plain white
        const c = 1 - nightK;
        drawPuff(e, { life: 3.2, rise: 34, drift: 3, size: 12, color: [mix(1, 0.8, c), mix(1, 0.84, c), mix(1, 0.92, c)], opacity: 0.42 + 0.18 * c, time: time + dt });
      });
    }
    // poodle: breathing + hop
    {
      const p = L().poodle;
      const [x, y, w, h] = rectOf(p);
      const hop = hopT >= 0 ? Math.sin((hopT / 0.6) * Math.PI) * 40 : 0;
      const br = Math.sin(time * 2.4 + 1) * 0.006;
      drawSprite({ tex: tex.poodle, rect: cssRect('poodle', x, y - h * br - hop, w, h * (1 + br)), depth: 0.6, warm: 0.5 });
    }
    drawSnow(0.33, 0.67);
    drawLayer('spruceL', { depth: 0.9 });
    drawLayer('spruceR', { depth: 0.9 });
    drawLayer('snowbank', { depth: 0.85 });
    drawSnow(0.67, 1.01);

    if (firstFrame) {
      firstFrame = false;
      canvas.style.opacity = '1';
      domStage.style.opacity = '0';
      hero.dataset.gl = 'on';
    }
    stats.mode = mode;
    stats.renderer = renderer;
    stats.phase = skyState.phase;
    stats.hour = Math.round(skyState.hour * 100) / 100;
    stats.xmas = skyState.xmas;
    stats.spirit = Math.round(spT * 10) / 10;
  };

  const loop = frameLoop({
    observe: hero,
    step,
    idle: () => false,
    onQuality: (q) => { quality = q; measure(); },
    stats,
  });
  (window as unknown as { __heroGL: unknown }).__heroGL = stats;

  canvas.style.opacity = '0';
  hero.prepend(canvas);
  loop.start();

  return {
    dispose() {
      alive = false;
      loop.dispose();
      ro.disconnect();
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll);
      canvas.remove();
      domStage.style.opacity = '';
      delete hero.dataset.gl;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** Small code-drawn textures for the sleigh scene: leather rein, a hand-drawn 'z', three wrapped presents. */
function makeSleighBits(gl: WebGL2RenderingContext) {
  const mk = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d')!);
    return uploadTexture(gl, cv as unknown as HTMLImageElement);
  };
  const out: Record<string, ReturnType<typeof uploadTexture>> = {};
  out.rein = mk(64, 8, (c) => {
    c.fillStyle = '#3b2416'; c.fillRect(0, 1, 64, 6);
    c.fillStyle = '#7a4a2a'; c.fillRect(0, 2, 64, 3);
    c.fillStyle = '#e0b24a'; for (let x = 4; x < 64; x += 16) c.fillRect(x, 2, 3, 4);
  });
  const hand = getComputedStyle(document.documentElement).getPropertyValue('--font-lp-hand').trim() || 'cursive';
  out.zz = mk(64, 64, (c) => {
    c.font = `56px ${hand}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = 'rgba(31,58,90,0.85)'; c.strokeText('z', 32, 30);
    c.fillStyle = '#ffffff'; c.fillText('z', 32, 30);
  });
  const gift = (box: string, stripe: string | null, rib: string) => (c: CanvasRenderingContext2D) => {
    c.lineJoin = 'round';
    c.fillStyle = box; c.fillRect(8, 16, 48, 40);
    if (stripe) { c.save(); c.beginPath(); c.rect(8, 16, 48, 40); c.clip(); c.strokeStyle = stripe; c.lineWidth = 7; for (let x = -40; x < 70; x += 16) { c.beginPath(); c.moveTo(x, 60); c.lineTo(x + 40, 12); c.stroke(); } c.restore(); }
    c.fillStyle = rib; c.fillRect(28, 16, 8, 40); c.fillRect(8, 31, 48, 7);
    c.beginPath(); c.ellipse(24, 12, 9, 6, -0.5, 0, Math.PI * 2); c.ellipse(40, 12, 9, 6, 0.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3a2418'; c.lineWidth = 2.5; c.strokeRect(8, 16, 48, 40);
    c.beginPath(); c.ellipse(24, 12, 9, 6, -0.5, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.ellipse(40, 12, 9, 6, 0.5, 0, Math.PI * 2); c.stroke();
  };
  const INK = '#2f3340';
  // Santa hat: soft gouache red cone flopping back (tip up-left), white fur brim, pompom; brim centre ≈ (0.62, 0.86)
  out.hat = mk(128, 128, (c) => {
    c.lineJoin = 'round'; c.lineCap = 'round';
    const g = c.createLinearGradient(30, 20, 100, 100); g.addColorStop(0, '#d8394a'); g.addColorStop(0.6, '#b8243a'); g.addColorStop(1, '#8f1a2c');
    c.beginPath(); c.moveTo(44, 104); c.bezierCurveTo(46, 70, 52, 40, 30, 26); c.bezierCurveTo(22, 20, 14, 26, 16, 34);
    c.bezierCurveTo(40, 30, 70, 50, 108, 104); c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.strokeStyle = 'rgba(255,190,190,0.45)'; c.lineWidth = 4; c.beginPath(); c.moveTo(58, 92); c.bezierCurveTo(60, 70, 52, 50, 36, 36); c.stroke();
    // fur brim: bumpy white band
    c.beginPath(); c.moveTo(38, 100);
    for (let x = 38; x <= 114; x += 8) c.quadraticCurveTo(x + 4, 92 + (x % 16 ? 2 : -2), x + 8, 98);
    c.lineTo(116, 112);
    for (let x = 116; x >= 36; x -= 8) c.quadraticCurveTo(x - 4, 120 + (x % 16 ? 1 : -2), x - 8, 114);
    c.closePath(); c.fillStyle = '#f6f3ec'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = 'rgba(169,199,221,0.55)'; c.fillRect(40, 109, 72, 4);
    // pompom
    c.beginPath(); c.arc(18, 30, 11, 0, Math.PI * 2); c.fillStyle = '#f6f3ec'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = 'rgba(169,199,221,0.6)'; c.beginPath(); c.arc(21, 34, 5, 0, Math.PI * 2); c.fill();
  });
  // knit pattern (red with a cream Nordic band and green edge stripes) shared by wrap and tail
  const knit = (c: CanvasRenderingContext2D, w: number, h: number, vertical: boolean) => {
    c.fillStyle = '#b8283a'; c.fillRect(0, 0, w, h);
    const L = vertical ? h : w, S = vertical ? w : h;
    const R = (a: number, b: number, la: number, lb: number) => vertical ? c.fillRect(b, a, lb, la) : c.fillRect(a, b, la, lb);
    c.fillStyle = '#2f6b4a'; R(0, S * 0.1, L, S * 0.1); R(0, S * 0.8, L, S * 0.1);
    c.fillStyle = '#f3ead8'; R(0, S * 0.32, L, S * 0.36);
    c.fillStyle = '#b8283a';
    for (let a = 4; a < L; a += 12) { R(a, S * 0.44, 4, 4); R(a + 6, S * 0.38, 3, 3); R(a + 6, S * 0.56, 3, 3); }
    c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 1;
    for (let a = 0; a < L; a += 5) { c.beginPath(); vertical ? (c.moveTo(0, a), c.lineTo(w, a)) : (c.moveTo(a, 0), c.lineTo(a, h)); c.stroke(); }
  };
  out.scarfWrap = mk(64, 96, (c) => {
    // puffy wrapped band (rows run around the neck) with a knot bulging at the front
    const shape = () => { c.beginPath(); c.moveTo(12, 8); c.bezierCurveTo(30, 0, 44, 2, 52, 10); c.bezierCurveTo(60, 34, 60, 62, 52, 86); c.bezierCurveTo(40, 96, 22, 96, 12, 88); c.bezierCurveTo(4, 62, 4, 34, 12, 8); c.closePath(); };
    c.save(); shape(); c.clip(); knit(c, 64, 96, true);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, 0, 10, 96); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(40, 0, 10, 96); c.restore();
    c.strokeStyle = INK; c.lineWidth = 2.5; shape(); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, 48); c.quadraticCurveTo(32, 56, 54, 46); c.stroke();
  });
  out.scarfSeg = mk(48, 24, (c) => {
    knit(c, 48, 24, false);
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 1.5); c.lineTo(48, 1.5); c.moveTo(0, 22.5); c.lineTo(48, 22.5); c.stroke();
  });
  out.scarfEnd = mk(64, 24, (c) => {
    knit(c, 44, 24, false);
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 1.5); c.lineTo(44, 1.5); c.lineTo(44, 22.5); c.lineTo(0, 22.5); c.stroke();
    c.strokeStyle = '#f3ead8'; c.lineWidth = 2.5; for (let y = 4; y < 22; y += 4) { c.beginPath(); c.moveTo(45, y); c.lineTo(60, y + 1); c.stroke(); }
  });
  out.gift1 = mk(64, 64, gift('#c8323f', '#3f8f6a', '#f0c24a'));
  out.gift2 = mk(64, 64, gift('#e3a93c', null, '#b3263a'));
  out.gift3 = mk(64, 64, gift('#f3efe6', '#d24a5a', '#2f6b4a'));
  return out;
}
