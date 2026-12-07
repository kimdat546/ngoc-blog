import { compile, createContext, frameLoop, loadTextures, Tex, LoopStats } from '@/components/hero/gl/core';
import { LAYOUT, Mode, LayerId, Key, ORDER, DEPTH, rectOf, info, pickWidth, spriteUrl, aspect, widths, PORTRAIT_BELOW, BASE } from './layout';
import { currentSky, gradeAt } from './daycycle';
import assetsJson from './assets.json';

const assetsInfo = assetsJson.layers as Record<string, unknown>;
import { createEve } from './eve';
import { createCritters, critterFiles } from './critters';
import { uploadTexture } from '@/components/hero/gl/core';
import { FULL_VS, SKY_FS, SPRITE_VS, SPRITE_FS, SNOW_VS, SNOW_FS, PUFF_VS, PUFF_FS } from './shaders';

/**
 * Lapland hero compositor (WebGL2, one canvas over the whole hero). Draws the
 * painted layers of layout.ts plus: sky day/blue-hour/night, stars, aurora
 * curtains (special on Christmas night) + shooting stars, aurora reflected on
 * the lake ice, cabin windows / fairy lights from the lit-vs-dark mask,
 * chimney smoke, mug steam, 3-layer snow, the spirit's sled loop (no cat: owner request), Ngọc's sky gaze, poodle hop on tap, Santa's sleigh pulled by flying reindeer, mouse /
 * scroll parallax. Runs on gl/core.ts (budgeted frame loop, pauses off-screen).
 *
 * Reindeer pair + glass igloo: critters.ts.
 */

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
  const spH = LAYOUT[mode].spirit.h;
  const spScale = spH / info('spirit-sled').box[3];
  for (const k of SPIRIT_FRAMES) want(k, info(k).box[2] * spScale);
  files['lights'] = `${BASE}/cabin-lights.png?v=1`;
  files['ice'] = `${BASE}/lake-ice.png?v=1`;
  // Santa's sleigh pulled by two flying reindeer (asleep by day, tossing presents at night); the dragon
  // that used to pull it is hidden on the owner's request (feedback 07/12 #2)
  // reindeer / sleigh width, frame px; phones size and place the team per pass (planPortTeam)
  const portTeam = { rw: 150, sw: 180, y: 0.3 };
  const TEAM = () => (mode === 'port' ? { rw: portTeam.rw, sw: portTeam.sw } : { rw: 140, sw: 180 });
  want('sleigh-sleep', TEAM().sw);
  want('sleigh-drop', TEAM().sw);
  // the painted team (reindeer-flying.png, cut into two pairs, legs rigged by scripts/hero-lapland-assets.py):
  // GALLOP_SET()[pair][frame] = 'reindeer-gallop(x)-P-F', one stride per row; else the standing reindeer, rocked
  const gallopSet = (pre: string) => [0, 1].map((p) => Object.keys(assetsInfo).filter((k) => k.startsWith(`${pre}-${p}-`)).sort((a, b) => +a.split('-')[3] - +b.split('-')[3]) as Key[]);
  const GALLOP_L = gallopSet('reindeer-gallop');
  // phones: the same stride with a wider leg swing (reindeer-gallopx), so it still reads at ~60 css px a deer
  const GALLOP_X = gallopSet('reindeer-gallopx');
  const PAIRS = GALLOP_L[0].length > 0 && GALLOP_L[1].length === GALLOP_L[0].length;
  const HAS_X = PAIRS && GALLOP_X[0].length === GALLOP_L[0].length && GALLOP_X[1].length === GALLOP_L[1].length;
  const GALLOP_SET = () => (mode === 'port' && HAS_X ? GALLOP_X : GALLOP_L);
  const PAIR_W = 1.6; // a pair is this many reindeer widths wide
  if (PAIRS) for (const k of [...GALLOP_SET()[0], ...GALLOP_SET()[1]]) want(k, TEAM().rw * PAIR_W);
  want('reindeer-stand', TEAM().rw);
  for (const [k, w] of critterFiles(mode)) want(k, w);

  const tex = await loadTextures(gl, files, () => alive);
  if (!tex) return null;
  Object.assign(tex, makeSleighBits(gl));

  // ---------------------------------------------------------------- programs
  const sky = compile(gl, FULL_VS, SKY_FS);
  const spr = compile(gl, SPRITE_VS, SPRITE_FS);
  const snow = compile(gl, SNOW_VS, SNOW_FS);
  const puff = compile(gl, PUFF_VS, PUFF_FS);
  const eve = createEve(gl, params.get('eve') === '1'); // Christmas Eve bursts + fairy-light chase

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

  // girl gaze: always at night, otherwise a few seconds every ~25 s. The two frames hold the head
  // in different places, so they swap outright (never blended: a cross-fade shows two heads);
  // starts in the frame the static DOM stage already shows (LaplandScene, same night > 0.6 rule)
  let gaze = skyState.night > 0.6 ? 1 : 0, gazeNod = -1, gazeT = 0, nextGaze = 8 + Math.random() * 10;
  // poodle hop
  let hopT = -1;
  // reindeer team + sleigh fly-by (?team=l|r or the old ?dragon=l|r: early pass in that direction)
  const teamParam = params.get('team') ?? params.get('dragon');
  let team: Team | null = null;
  let nextTeam = teamParam ? 1.5 : 20 + Math.random() * 30;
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

  // shared with the static DOM stage (daycycle.ts), so the handoff has no colour jump
  const grade = (night: number, blue: number, depth: number): Grade => gradeAt(night, blue, depth);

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
    /** grade as if the night were this deep (lit night paintings keep their glow) */
    night?: number;
    /** draw the sprite's silhouette in this flat colour (contours) */
    ink?: [number, number, number];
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
    const g = grade(o.night ?? skyState.night, skyState.blue, o.depth ?? 0.5);
    gl.uniform3f(spr.u('uMul'), ...(o.ink ? [0, 0, 0] as [number, number, number] : g.mul));
    gl.uniform3f(spr.u('uAdd'), ...(o.ink ?? g.add));
    gl.uniform1f(spr.u('uNight'), skyState.night);
    gl.uniform1f(spr.u('uLights'), skyState.lights);
    gl.uniform1f(spr.u('uWarm'), o.warm ?? 0);
    gl.uniform1f(spr.u('uShore'), shoreQ);
    gl.uniform1f(spr.u('uChase'), eve.chase);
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

  const critters = createCritters({
    gl, mode: () => mode, tex, night: () => skyState.night, lights: () => skyState.lights,
    rect: (id, x, y, w, h) => cssRect(id, x, y, w, h),
    draw: (o) => drawSprite({ warm: 0, ...o }),
  });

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

  // ---------------------------------------------------------------- reindeer team + sleigh
  /** one pass of the team across the sky; dir 1 = left → right */
  type Team = { t: number; dir: 1 | -1; dur: number; y: number };
  const rAspect = (k: Key) => info(k).box[3] / info(k).box[2];
  const STRIDE = 1.6; // gallop strides per second
  /** stride phase 0..1 of pair i (0 = the painted stretch); the two pairs are out of step */
  const stride = (i: number) => (time * STRIDE + i * 0.37) % 1;
  /** team box (frame px): x = left edge of both reindeer, tw = their span; plus the fade */
  const teamPose = (d: Team, t: number) => {
    const { rw, sw } = TEAM();
    const tw = rw * (PAIRS ? PAIR_W * 1.82 : 1.85);
    const u = Math.max(0, Math.min(1, t / d.dur));
    const x0 = d.dir > 0 ? -tw - 50 - sw * 1.4 : fw() + 50;
    const x1 = d.dir > 0 ? fw() + 50 : -tw - 50 - sw * 1.4;
    return { x: mix(x0, x1, u), y: d.y * fh() + Math.sin(t * 0.5 + d.y * 40) * 10 + Math.sin(t * 0.81 + 1.3) * 4, tw, rw, alpha: Math.min(1, u * 8, (1 - u) * 8) };
  };
  /** reindeer (pair) i (0 = wheelers next to the sleigh, 1 = leaders): rect (frame px), gallop frame, bob + pitch */
  const deerRect = (d: Team, t: number, i: number) => {
    const p = teamPose(d, t);
    const ph = stride(i);
    const k: Key = PAIRS ? GALLOP_SET()[i][Math.floor(ph * GALLOP_SET()[i].length) % GALLOP_SET()[i].length] : 'reindeer-stand';
    const w = p.rw * (PAIRS ? PAIR_W : 1);
    const rh = w * rAspect(k);
    const back = i * w * (PAIRS ? 0.82 : 0.85); // from the back of the team
    const x = d.dir > 0 ? p.x + back : p.x + p.tw - back - w;
    const c = Math.cos(ph * Math.PI * 2), sn = Math.sin(ph * Math.PI * 2);
    // highest in the suspension (stretched, ph 0), lowest when the legs gather; the body pitches nose-down
    // as the forelegs reach for the next stride and nose-up as the hind legs push
    const y = p.y - i * rh * (PAIRS ? 0.2 : 0.12) - c * (PAIRS ? 0.022 : 0.03) * rh;
    const pitch = PAIRS ? d.dir * (sn * 0.03 - c * 0.012) : -d.dir * (0.12 + sn * 0.06);
    return { x, y, w, h: rh, k, alpha: p.alpha, angle: pitch, ph };
  };
  /** point of a reindeer's art (art faces left; uv unflipped) in frame px, following the sprite's tilt */
  const deerAt = (r: ReturnType<typeof deerRect>, d: Team, u: number, v: number) => {
    const px = (d.dir > 0 ? 1 - u : u) * r.w - r.w / 2, py = v * r.h - r.h / 2;
    const c = Math.cos(r.angle), s = Math.sin(r.angle);
    return [r.x + r.w / 2 + c * px - s * py, r.y + r.h / 2 + s * px + c * py] as const;
  };
  const sleighPose = (d: Team, t: number) => {
    const lagT = t - 0.35; // trails the team's bob
    const p = teamPose(d, lagT);
    const sw = TEAM().sw, sh = sw * (info('sleigh-sleep').box[3] / info('sleigh-sleep').box[2]);
    const ring = (info('sleigh-sleep') as unknown as { ring: [number, number] }).ring;
    const ru = d.dir < 0 ? 1 - ring[0] : ring[0];
    const gap = p.rw * 0.3;
    const rx = d.dir > 0 ? p.x - gap : p.x + p.tw + gap;
    const ry = p.y + (PAIRS ? p.rw * PAIR_W * rAspect(GALLOP_SET()[0][0]) * 0.72 : p.rw * 0.45) + Math.sin(time * 2.1) * 4;
    const x = rx - ru * sw, y = ry - ring[1] * sh;
    const tilt = Math.sin(time * 1.1) * 0.025;
    const q = teamPose(d, lagT + 0.05);
    return {
      x, y, sw, sh, rx, ry, tilt, alpha: p.alpha, vx: (q.x - p.x) / 0.05,
      /** sleigh art uv (unflipped) → frame px (ignores the small tilt) */
      at: (u: number, v: number) => [x + (d.dir < 0 ? 1 - u : u) * sw, y + v * sh] as const,
    };
  };
  /** a leather rein from a (leaving along the unit heading h) to b: a sagging quadratic curve in short straight
   *  pieces that overlap, so there's never a crack; it starts tangent to the painted rein it continues */
  const drawRein = (a: readonly [number, number], h: readonly [number, number], b: readonly [number, number], sag: number, alpha: number, thick: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cx = a[0] + h[0] * L * 0.4, cy = a[1] + h[1] * L * 0.4 + sag;
    const N = Math.max(8, Math.ceil(L / 10));
    let prev = a;
    for (let i = 1; i <= N; i++) {
      const k = i / N, m = 1 - k;
      const pt = [m * m * a[0] + 2 * m * k * cx + k * k * b[0], m * m * a[1] + 2 * m * k * cy + k * k * b[1]] as const;
      const len = Math.hypot(pt[0] - prev[0], pt[1] - prev[1]);
      const ang = Math.atan2(pt[1] - prev[1], pt[0] - prev[0]);
      const ov = thick * 0.5; // reach half a width back over the previous piece's end
      drawSprite({ tex: tex.rein, rect: cssRect(null, prev[0] - Math.cos(ang) * ov, prev[1] - Math.sin(ang) * ov - thick / 2, len + ov * 2, thick, 6), pivot: [ov / (len + ov * 2), 0.5], angle: ang, alpha, depth: 0, warm: 0 });
      prev = pt;
    }
  };
  /** reins of pair r: from each painted rein's cut point (assets.json `reins`) to the sleigh's front ring */
  /** behind = the reins that run behind a leg in the painting: drawn under the pair, from inside the body */
  const reinsOf = (r: ReturnType<typeof deerRect>, i: number, d: Team, sl: ReturnType<typeof sleighPose>, a: number, behind = false) => {
    const meta = info(GALLOP_SET()[i][0]) as unknown as { reins?: [number, number, number, number, number?][]; box: number[] };
    const thick = Math.max(1.6, 13 * r.w / meta.box[2]); // the painted reins are ~13 source px wide
    (meta.reins ?? []).forEach(([u, v, hx, hy, b], j) => {
      if (!!b !== behind) return;
      // heading in frame space: the art is mirrored when flying right, and tilted with the sprite
      const fx = d.dir > 0 ? -hx : hx;
      const c = Math.cos(r.angle), s = Math.sin(r.angle);
      const h = [c * fx - s * hy, s * fx + c * hy] as const;
      const p = deerAt(r, d, u, v);
      const start = [p[0] - h[0] * thick * 1.5, p[1] - h[1] * thick * 1.5] as const; // tuck under the painted end
      drawRein(start, h, [sl.rx, sl.ry - 3 + j * 3], 5 + j * 2, a, thick);
    });
  };
  /** phones: fly in the open band under the title and above the spirit's fell slope and the chimney, the team
   *  scaled to fit the screen width with margin and the band height (frame px) */
  const planPortTeam = () => {
    const hr = hero.getBoundingClientRect();
    const tb = Math.max(0, ...[...hero.querySelectorAll('.lp-write')].map((e) => e.getBoundingClientRect().bottom - hr.top));
    const toF = (cy: number) => (cy - oy) / s;
    const top = toF(tb) + 16;
    // the spirit's slope starts right under the title, so the band runs down to the chimney and the spirit
    // fades out while the team passes over it (spiritVis)
    const bot = toF(at('cabin', 0.713, 0.0)[1]) - 40;
    const ar = rAspect(GALLOP_SET()[0][0]);
    // team box height ≈ leaders' lift + pair height + bob; width ≈ both pairs + gap + sleigh (≈ 1.2 rw)
    const hk = PAIR_W * ar * 1.25, wk = PAIR_W * 1.82 + 0.3 + 1.2;
    const rw = Math.max(70, Math.min(150, (W / s) * 0.86 / wk, (bot - top) / hk));
    portTeam.rw = rw; portTeam.sw = rw * 1.2;
    const used = rw * hk;
    portTeam.y = (top + Math.max(0, (bot - top - used) / 2) + rw * PAIR_W * ar * 0.25) / fh();
    stats.portBand = [Math.round(top), Math.round(bot), Math.round(rw)];
  };
  /** the team's silhouette in ink a CSS px around, under the sprite: a thin contour so the legs read on snow */
  const contour = (o: DrawOpts, ink: [number, number, number], a: number, k = 1) => {
    const d = Math.max(0.8, 1.1 * s * 2.2) * k;
    for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) drawSprite({ ...o, rect: [o.rect[0] + dx, o.rect[1] + dy, o.rect[2], o.rect[3]], ink, alpha: (o.alpha ?? 1) * a });
  };
  /** phones: 0 while the team (sleigh … leaders) is over the spirit's slope, so its sled doesn't cross the reins */
  let spiritVis = 1;
  const stepSpiritVis = (dt: number) => {
    let want = 1;
    if (team && mode === 'port') {
      const sl = sleighPose(team, team.t), lead = deerRect(team, team.t, 1);
      const x0 = Math.min(sl.x, lead.x) - 40, x1 = Math.max(sl.x + sl.sw, lead.x + lead.w) + 40;
      const sp = LAYOUT.port.spirit;
      if (x1 > Math.min(sp.a[0], sp.b[0]) - sp.h && x0 < Math.max(sp.a[0], sp.b[0]) + sp.h) want = 0;
    }
    spiritVis += (want - spiritVis) * Math.min(1, dt * 4);
  };
  const drawTeam = (d: Team) => {
    const sl = sleighPose(d, d.t);
    const asleep = skyState.night < 0.5;
    const wheel = deerRect(d, d.t, 0), lead = deerRect(d, d.t, 1);
    const a = Math.min(wheel.alpha, sl.alpha);
    const deer = (r: typeof wheel) => {
      const o: DrawOpts = { tex: tex[r.k], rect: cssRect(null, r.x, r.y, r.w, r.h, 6), flip: d.dir > 0, pivot: [0.5, 0.5], angle: r.angle, alpha: r.alpha, depth: 0, warm: 0 };
      if (mode === 'port') contour(o, skyState.night > 0.5 ? [0.05, 0.07, 0.12] : [0.17, 0.11, 0.1], skyState.night > 0.5 ? 0.75 : 1, skyState.night > 0.5 ? 1 : 1.35);
      drawSprite(o);
    };
    // leaders, their reins (passing behind the wheelers), the wheelers, their reins, then the sleigh over the ring
    if (PAIRS) reinsOf(lead, 1, d, sl, a, true);
    deer(lead);
    if (PAIRS) reinsOf(lead, 1, d, sl, a);
    if (PAIRS) reinsOf(wheel, 0, d, sl, a, true);
    deer(wheel);
    if (PAIRS) reinsOf(wheel, 0, d, sl, a);
    else drawRein(deerAt(wheel, d, 0.55, 0.42), [d.dir > 0 ? -1 : 1, 0], [sl.rx, sl.ry], 8, a, 3.2);
    drawSprite({ tex: tex[asleep ? 'sleigh-sleep' : 'sleigh-drop'], rect: cssRect(null, sl.x, sl.y, sl.sw, sl.sh, 6), flip: d.dir < 0, pivot: [d.dir < 0 ? 1 - 0.83 : 0.83, 0.52], angle: sl.tilt, alpha: sl.alpha, depth: 0, warm: 0 });
    // a little sparkle dust under the hooves (they fly by Christmas magic)
    for (const r of [wheel, lead]) drawPuff(cssPt(...deerAt(r, d, 0.5, 0.95)), { life: 1.2, rise: -14, drift: -d.dir * 40, size: 4, color: [1, 0.92, 0.7], opacity: 0.55 * r.alpha, time: time + r.x * 0.01 });
    stats.team = cssPt(lead.x, lead.y);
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
      drawSprite({ tex: tex[k], rect: cssRect('fells', x - axu * w, y - an[1] * h, w, h), depth: 0.12, pivot: [axu, an[1]], warm: 0, ...o, alpha: (o.alpha ?? 1) * spiritVis });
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
    stats.parX = par.x; stats.parY = par.y; // read by the gramophone overlay (music/HeroGramophone)

    // timers
    const night = skyState.night > 0.6;
    gazeT -= dt;
    if (!night) {
      nextGaze -= dt;
      if (nextGaze <= 0) { gazeT = 4.5; nextGaze = 22 + Math.random() * 12; }
    }
    const gazeTarget = night || gazeT > 0 ? 1 : 0;
    // a quick nod (~150 ms squash about the bench) hides the swap; the frame flips at its lowest point
    if (gazeTarget !== gaze && gazeNod < 0) gazeNod = 0;
    if (gazeNod >= 0) {
      gazeNod += dt;
      if (gazeNod >= 0.075) gaze = gazeTarget;
      if (gazeNod >= 0.15) gazeNod = -1;
    }
    if (hopT >= 0) { hopT += dt; if (hopT > 0.6) hopT = -1; }
    spT = (spT + dt * (spWaveBoost > 0 && spT < SP.wave ? 0.3 : 1)) % spTotal;
    spWaveBoost = Math.max(0, spWaveBoost - dt);

    {
      nextTeam -= dt;
      if (!team && nextTeam <= 0) {
        const dir: 1 | -1 = teamParam === 'l' ? -1 : teamParam === 'r' ? 1 : Math.random() < 0.5 ? 1 : -1;
        if (mode === 'port') planPortTeam();
        team = { t: 0, dir, dur: mode === 'port' ? 9 : 14, y: mode === 'port' ? portTeam.y : 0.16 + Math.random() * 0.06 };
        nextTeam = (teamParam ? 6 : 45) + Math.random() * 35;
      }
    }
    if (team) { team.t += dt; if (team.t > team.dur) team = null; }
    if (team) {
      nextBit -= dt;
      const sl = sleighPose(team, team.t);
      if (nextBit <= 0 && sl.alpha > 0.6) {
        const asleep = skyState.night < 0.5;
        const [hx, hy] = sl.at(asleep ? 0.44 : 0.56, asleep ? 0.08 : 0.5);
        if (asleep) bits.push({ x: hx, y: hy, vx: -team.dir * 18, vy: -46, t: 0, life: 2.6, kind: 0, spin: 0, a0: (Math.random() - 0.5) * 0.3 });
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

    // Christmas Eve: golden bursts over the fells (behind them, so the sparks settle out of sight)
    const eveInfo = { xmas: skyState.xmas, hour: skyState.hour, toCss: cssPt, fw: fw(), fh: fh(), scale: s, W, H };
    eve.step(dt, eveInfo);
    eve.draw(eveInfo);

    // reindeer + Santa's sleigh through the sky: behind the fells; on phones in front of the far forest, in
    // the open band under the title (planPortTeam)
    const teamFront = mode === 'port';
    if (team && !teamFront) drawTeam(team);
    if (!teamFront) drawBits();

    drawLayer('fells', { depth: 0.1 });
    stepSpiritVis(dt);
    if (spiritVis > 0.01) spiritDraw();
    drawLayer('forest', { depth: 0.2 });
    if (team && teamFront) drawTeam(team);
    if (teamFront) drawBits();
    critters.step(dt);
    drawSnow(0, 0.33);
    // the painted portrait ground has its own lake (no ice mask for it)
    drawLayer('lake', { ice: L().lake.key === 'port-ground' ? undefined : tex.ice, depth: 0.35 });
    critters.drawIgloo();
    critters.drawReindeer();
    // cabin: dark painting graded, lit painting through the window/bulb mask
    drawLayer('cabin', { lit: tex.cabin, depth: 0.45 }, 'cabin-dark');
    // chimney smoke
    const chim = at('cabin', 0.713, 0.03);
    drawPuff(chim, { life: 9, rise: 210, drift: 120, size: 70, color: skyState.night > 0.5 ? [0.55, 0.6, 0.72] : [0.92, 0.93, 0.96], opacity: 0.2 });
    // Ngọc: breathing (tiny vertical scale about the bench), gaze crossfade
    {
      const p = L().girl;
      const [x, y, w, h] = rectOf(p);
      const br = Math.sin(time * 1.6) * 0.004 - (gazeNod >= 0 ? Math.sin((gazeNod / 0.15) * Math.PI) * 0.012 : 0);
      const r = cssRect('girl', x, y - h * br, w, h * (1 + br));
      drawSprite({ tex: gaze ? tex['girl-gaze'] : tex.girl, rect: r, depth: 0.6, warm: 0.6 });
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

    // handoff: the canvas sits above the DOM stage and fades in over it once a full frame (same girl
    // frame, sky, cabin) is on screen; the DOM stage stays opaque underneath and is hidden only after
    // the fade, so nothing is ever drawn twice at half opacity
    if (firstFrame) {
      firstFrame = false;
      requestAnimationFrame(() => {
        if (!alive) return;
        canvas.style.opacity = '1';
        hero.dataset.gl = 'on';
        const hide = () => { if (alive) domStage.style.visibility = 'hidden'; };
        canvas.addEventListener('transitionend', hide, { once: true });
        window.setTimeout(hide, 1500);
      });
    }
    stats.mode = mode;
    stats.renderer = renderer;
    stats.phase = skyState.phase;
    stats.hour = Math.round(skyState.hour * 100) / 100;
    stats.xmas = skyState.xmas;
    stats.spirit = Math.round(spT * 10) / 10;
    stats.critters = critters.stats();
    stats.eve = eve.active;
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
  canvas.style.transitionDuration = '1.2s'; // slow enough that the aurora / stars / steam ease in
  domStage.after(canvas); // above the static stage (same z-index, later in the DOM)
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
      domStage.style.visibility = '';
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
    // the painted reins: mauve leather with a dark ink edge and a light top line
    c.fillStyle = '#4a2632'; c.fillRect(0, 0, 64, 8);
    c.fillStyle = '#a8606e'; c.fillRect(0, 1, 64, 6);
    c.fillStyle = '#c98a95'; c.fillRect(0, 2, 64, 2);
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
  out.gift1 = mk(64, 64, gift('#c8323f', '#3f8f6a', '#f0c24a'));
  out.gift2 = mk(64, 64, gift('#e3a93c', null, '#b3263a'));
  out.gift3 = mk(64, 64, gift('#f3efe6', '#d24a5a', '#2f6b4a'));
  return out;
}
