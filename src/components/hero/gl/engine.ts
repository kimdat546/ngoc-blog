/**
 * Hybrid hero: the hand-painted layers composited by one WebGL2 canvas.
 * Wind waves, grass parted by a spring grid, instanced cel blades, time of
 * day grading, a draggable sun, petals, dragon fly-bys and look-at micro
 * motion. The DOM stage stays underneath as the LCP-safe fallback and is only
 * hidden once the first GL frame is on screen.
 */
import assets from '../heroAssets.json';
import { L, Placement, aspect, FRAME } from '../layout';
import { SpringGrid } from './spring';
import { grade, vnHour, Grade, SUN, MOON } from './daycycle';
import { noise1, wobble, rand } from './noise';
import * as S from './shaders';

export interface HeroGLHandle { dispose(): void }
export interface HeroGLOptions {
  /** Fixed hour (dev ?t=HH:MM); null → real Asia/Ho_Chi_Minh time. */
  hour: number | null;
  /** Run even on software GL (testing). */
  force?: boolean;
  onFail?: () => void;
}

type V3 = [number, number, number];
type Mode = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
const MODE = { plain: 0, sky: 1, hills: 2, tree: 3, grass: 4, girl: 5, char: 6, sun: 7, dragon: 8} as const;
import groundJson from './ground.json';
import { spiritPose, spiritFrame, SPIRIT_SPAN_LANDSCAPE, SPIRIT_SPAN_PORTRAIT, type SpiritPose } from './walker';
import spiritFramesJson from './spiritFrames.json';

// optional walk-cycle sprite for the spirit (empty lists → single sprite)
// painted ground line under the spirit's walk (frame px), see scripts/spirit-ground.py
const GROUND = groundJson as { step: number; y: number[] };
const groundAt = (x: number) => {
  const f = Math.max(0, Math.min(GROUND.y.length - 1.001, x / GROUND.step));
  const i = Math.floor(f);
  return GROUND.y[i] + (GROUND.y[i + 1] - GROUND.y[i]) * (f - i);
};
const SPIRIT_SINK = 5; // feet sit just into the grass (frame px)
const SF = spiritFramesJson as { width: number; height: number; walk: string[]; idle: string[]; look: string[] };

const DEG = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

interface Tex { t: WebGLTexture; w: number; h: number }
interface Draw {
  tex: string;
  rect: [number, number, number, number];
  depth: number;
  mode: Mode;
  far: number; // 0 near … 1 far (grading strength)
  glowK: number;
  margin?: number;
  pivot?: [number, number];
  xf?: [number, number, number, number];
  mask?: [number, number, number, number];
  boil?: boolean;
  moon?: boolean;
  flip?: boolean;
  alpha?: number;
  /** screen-space pass: no parallax offset */
  screen?: boolean;
}

function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`shader: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`link: ${gl.getProgramInfoLog(p)}`);
  const cache = new Map<string, WebGLUniformLocation | null>();
  const u = (n: string) => {
    if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n));
    return cache.get(n)!;
  };
  return { p, u };
}

const rectOf = (p: Placement): [number, number, number, number] => [p.x, p.y, p.w, p.w * aspect(p.key)];

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => i.decode().then(() => res(i), () => res(i));
    i.onerror = rej;
    i.src = src;
  });
}

export async function startHeroGL(scene: HTMLElement, stage: HTMLElement, opts: HeroGLOptions): Promise<HeroGLHandle | null> {
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const glc: WebGL2RenderingContext = gl;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  if (!opts.force && /swiftshader|llvmpipe|software|basic render/i.test(renderer)) return null;

  const mobile = window.matchMedia('(pointer: coarse)').matches;
  const DPR_CAP = mobile ? 2 : 1.6;
  const BUDGET = mobile ? 1.1e6 : 2.4e6;

  let layer: ReturnType<typeof compile>, blade: ReturnType<typeof compile>, petal: ReturnType<typeof compile>;
  try {
    layer = compile(gl, S.LAYER_VS, S.LAYER_FS);
    blade = compile(gl, S.BLADE_VS, S.BLADE_FS);
    petal = compile(gl, S.PETAL_VS, S.PETAL_FS);
  } catch (e) {
    console.warn('[hero-gl]', e);
    return null;
  }

  // ---------- geometry
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const layerVao = gl.createVertexArray();
  gl.bindVertexArray(layerVao);
  const aPos = gl.getAttribLocation(layer.p, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  // blades: one strip, instanced
  const SEG = 5;
  const strip: number[] = [];
  for (let i = 0; i <= SEG; i++) strip.push(i / SEG, -1, i / SEG, 1);
  const bladeVao = gl.createVertexArray();
  gl.bindVertexArray(bladeVao);
  const bladeGeo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bladeGeo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
  const aV = gl.getAttribLocation(blade.p, 'aV');
  gl.enableVertexAttribArray(aV);
  gl.vertexAttribPointer(aV, 2, gl.FLOAT, false, 0, 0);
  const bladeInst = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bladeInst);
  const aRoot = gl.getAttribLocation(blade.p, 'aRoot');
  const aSeed = gl.getAttribLocation(blade.p, 'aSeed');
  gl.enableVertexAttribArray(aRoot);
  gl.vertexAttribPointer(aRoot, 4, gl.FLOAT, false, 24, 0);
  gl.vertexAttribDivisor(aRoot, 1);
  gl.enableVertexAttribArray(aSeed);
  gl.vertexAttribPointer(aSeed, 2, gl.FLOAT, false, 24, 16);
  gl.vertexAttribDivisor(aSeed, 1);
  let bladeCount = 0;

  // petals
  const NP = mobile ? 16 : 28;
  const NF = mobile ? 18 : 30; // fireflies (night)
  const petalData = new Float32Array(NP * 5);
  const flyData = new Float32Array(NF * 5);
  const petalVao = gl.createVertexArray();
  gl.bindVertexArray(petalVao);
  const petalGeo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, petalGeo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pPos = gl.getAttribLocation(petal.p, 'aPos');
  gl.enableVertexAttribArray(pPos);
  gl.vertexAttribPointer(pPos, 2, gl.FLOAT, false, 0, 0);
  const petalInst = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, petalInst);
  gl.bufferData(gl.ARRAY_BUFFER, Math.max(petalData.byteLength, flyData.byteLength), gl.DYNAMIC_DRAW);
  const aP = gl.getAttribLocation(petal.p, 'aP');
  const aA = gl.getAttribLocation(petal.p, 'aA');
  gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, 20, 0);
  gl.vertexAttribDivisor(aP, 1);
  gl.enableVertexAttribArray(aA);
  gl.vertexAttribPointer(aA, 1, gl.FLOAT, false, 20, 16);
  gl.vertexAttribDivisor(aA, 1);
  gl.bindVertexArray(null);

  // ---------- brush (spring grid) texture
  const grid = new SpringGrid(64, 24);
  const brushTex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, brushTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, grid.nx, grid.ny, 0, gl.RGBA, gl.FLOAT, grid.out);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  // ---------- layout (CSS px)
  let W = 1, H = 1, st = { l: 0, t: 0, s: 1 }, portrait = false, visL = 0, visR = FRAME.w, pr = 1, quality = 1;
  const measure = () => {
    const cr = scene.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    W = Math.max(1, cr.width);
    H = Math.max(1, cr.height);
    st = { l: sr.left - cr.left, t: sr.top - cr.top, s: sr.width / FRAME.w };
    portrait = window.matchMedia('(orientation: portrait)').matches;
    visL = -st.l / st.s;
    visR = (W - st.l) / st.s;
  };
  measure();

  // ---------- textures
  const BASE = '/images/hero';
  const skyImg = stage.querySelector('img') as HTMLImageElement | null;
  const ext = skyImg?.currentSrc?.endsWith('.avif') ? 'avif' : 'webp';
  const texPR = Math.min(window.devicePixelRatio || 1, portrait ? 1.25 : DPR_CAP);
  const pick = (key: string, cssW: number) => {
    const ws = (assets.layers as Record<string, { widths: number[] }>)[key].widths;
    const need = cssW * texPR;
    return ws.find((w) => w >= need) ?? ws[ws.length - 1];
  };
  type AssetKey = keyof typeof assets.layers | 'sky-night';
  const fileFor: Record<string, [AssetKey, number]> = {
    sky: ['sky', L.sky.w], dragon: ['dragon', L.dragon.w], 'cloud-a': ['cloud-a', L.cloudA.w], hills: ['hills', L.hills.w],
    tree: ['tree', L.tree.w], 'cat-open': ['cat-open', L.cat.w], 'cat-closed': ['cat-closed', L.cat.w],
    girl: ['girl', L.girl.w], pup: ['pup', L.pup.w], grass: ['grass', L.grass.w], spirit: ['spirit', L.spirit.w],
  };
  // Painted night sky: used once the asset generator adds it to heroAssets.json.
  if ('sky-night' in assets.layers) fileFor['sky-night'] = ['sky-night', L.sky.w];
  const texs: Record<string, Tex> = {};
  let disposed = false;
  try {
    const imgs = await Promise.all(Object.entries(fileFor).map(async ([name, [key, fw]]) => {
      const w = pick(key, fw * st.s);
      return [name, await loadImage(`${BASE}/${key}-${w}.${ext}`)] as const;
    }));
    if (disposed) return null;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [name, img] of imgs) {
      upload(name, img);
      // yield between big uploads so no single long task blocks input
      await new Promise((r) => setTimeout(r, 0));
    }
  } catch (e) {
    console.warn('[hero-gl] textures', e);
    return null;
  }
  // spirit walk-cycle frames: small, loaded after the scene is up; until then (or if
  // missing) the single spirit sprite is used
  let spiritFramesReady = false;
  if (SF.walk.length) {
    const names = [...new Set([...SF.walk, ...SF.idle, ...SF.look])];
    Promise.all(names.map(async (n) => [n, await loadImage(`${BASE}/spirit-walk/${n}.webp`)] as const))
      .then((list) => {
        if (disposed) return;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        for (const [n, img] of list) upload(`spirit:${n}`, img);
        spiritFramesReady = true;
      })
      .catch((e) => console.warn('[hero-gl] spirit frames', e));
  }

  function upload(name: string, img: HTMLImageElement) {
    const gl = glc; // hoisted function: re-bind the (non-null) context
    {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      texs[name] = { t, w: img.naturalWidth, h: img.naturalHeight };
    }
  }

  // ---------- placements that depend on orientation
  const P = () => ({
    girl: portrait ? L.girlPortrait : L.girl,
    pup: portrait ? L.pupPortrait : L.pup,
    spirit: portrait ? L.spiritPortrait : L.spirit,
  });

  // ---------- blades (front edge + a sparse mid band), avoid covering faces
  const buildBlades = () => {
    const chars = Object.values(P()).map(rectOf);
    const span = visR - visL + 80;
    const n = Math.round(clamp(span * (mobile ? 1.2 : 0.85), 400, mobile ? 1200 : 2600));
    const out: number[][] = [];
    for (let i = 0; i < n; i++) {
      // 65 % big blades along the front edge, 35 % smaller ones up the meadow
      // (the shader drops any whose root is not on painted grass)
      const front = Math.random() < 0.65;
      const x = visL - 40 + Math.random() * span;
      const y = front ? rand(1460, 1610) : rand(1180, 1460);
      const k = front ? 1 : 0.35 + (y - 1180) / 280 * 0.4; // smaller further back
      let h = rand(70, 175) * (0.6 + 0.4 * Math.random()) * k;
      const w = rand(10, 19) * (front ? 1 : 0.55 + 0.4 * k);
      for (const [cx, cy, cw, ch] of chars) {
        if (x > cx - 10 && x < cx + cw + 10 && y - h < cy + ch * 0.8) h = Math.min(h, y - (cy + ch * 0.8));
      }
      if (h < (front ? 30 : 14)) continue;
      const lean = rand(-0.25, 0.3);
      out.push([x, y, h, w, Math.random(), lean]);
    }
    out.sort((a, b) => a[1] - b[1]);
    bladeCount = out.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, bladeInst);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out.flat()), gl.STATIC_DRAW);
  };

  // ---------- fireflies (night): wander around anchors in the meadow / under the tree
  const flies = Array.from({ length: NF }, (_, i) => ({ ax: 0, ay: 0, seed: i * 7.31 + Math.random() * 3, s: rand(9, 15) }));
  const placeFlies = () => flies.forEach((f, i) => {
    f.ax = rand(visL + 20, visR - 20);
    f.ay = i % 3 === 0 ? rand(760, 1060) : rand(1080, 1420);
  });

  // ---------- canvas sizing with a pixel budget + dynamic quality
  const resizeCanvas = () => {
    const dpr = window.devicePixelRatio || 1;
    pr = Math.min(dpr, DPR_CAP, Math.sqrt(BUDGET / (W * H))) * quality;
    canvas.width = Math.round(W * pr);
    canvas.height = Math.round(H * pr);
  };
  const onResize = () => {
    measure();
    resizeCanvas();
    buildBlades();
    placeFlies();
  };
  onResize();
  stage.after(canvas);

  // ---------- time of day
  // Hours are kept unwrapped (may exceed 24) so the clock can run through midnight.
  const real = () => vnHour();
  const near = (h: number, ref: number) => h + 24 * Math.round((ref - h) / 24);
  let target = opts.hour != null ? opts.hour : real();
  if (target < 6) target += 24; // small hours: replay from the evening
  const introFrom = target >= 18 ? Math.max(6, target - 12) : 6;
  let hour = introFrom;
  let introT = 0;
  const INTRO = 2.6;
  let dragging = false;
  let dragged = false;
  let nextClock = 30;

  // ---------- input
  const ptr = { x: -1e4, y: -1e4, px: -1e4, py: -1e4, vx: 0, vy: 0, last: -1, down: false, has: false };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let clock = 0;
  const local = (cx: number, cy: number) => {
    const r = scene.getBoundingClientRect();
    return [cx - r.left, cy - r.top];
  };
  const feed = (cx: number, cy: number) => {
    const [x, y] = local(cx, cy);
    ptr.x = x;
    ptr.y = y;
    ptr.last = clock;
    ptr.has = true;
  };
  // ---------- frame cap: ≤60 fps always; ~30 fps when idle (no input ~8 s, grass
  // settled, no dragon) or on slow / Low Power machines (frames >20 ms for a while).
  let lastInput = performance.now();
  function poke() { lastInput = performance.now(); }
  const sunPos = { x: 0, y: 0, r: 30, vis: 1 };
  const moonPos = { x: 0, y: 0, r: 26, vis: 0 };
  const arcBox = { x0: 0, x1: 1, yTop: 0, yLow: 1 };
  const overBody = (x: number, y: number) =>
    (sunPos.vis > 0.3 && Math.hypot(x - sunPos.x, y - sunPos.y) < sunPos.r * 1.8 && 'sun') ||
    (moonPos.vis > 0.3 && Math.hypot(x - moonPos.x, y - moonPos.y) < moonPos.r * 1.9 && 'moon') || null;
  let dragBody: 'sun' | 'moon' = 'sun';
  const onMove = (e: PointerEvent) => {
    poke();
    if (e.pointerType === 'touch') return;
    feed(e.clientX, e.clientY);
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    if (dragging) setHourFromX(ptr.x);
    else canvas.style.cursor = overBody(ptr.x, ptr.y) ? 'grab' : '';
  };
  /** Dragging along the arc: sun maps x → 06–18 h, moon (rises right) x → 18:30–05:30. */
  const setHourFromX = (x: number) => {
    const a = clamp((x - arcBox.x0) / (arcBox.x1 - arcBox.x0), 0, 1);
    const h = dragBody === 'sun' ? SUN[0] + a * (SUN[1] - SUN[0]) : MOON[0] + (1 - a) * (MOON[1] - MOON[0]);
    hour = target = near(h, hour);
    introT = INTRO;
    dragged = true;
  };
  // Listen on window so the sun can be grabbed even behind the headline.
  const onDown = (e: PointerEvent) => {
    poke();
    if ((e.target as Element | null)?.closest?.('a, button, input, textarea, select, nav, header')) return;
    const [x, y] = local(e.clientX, e.clientY);
    const body = overBody(x, y);
    if (body) {
      e.preventDefault(); // no text selection while dragging
      dragBody = body;
      dragging = true;
      canvas.style.cursor = 'grabbing';
      setHourFromX(x);
    }
  };
  const onDragMove = (e: PointerEvent) => {
    if (dragging && e.pointerType === 'touch') setHourFromX(local(e.clientX, e.clientY)[0]);
  };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = 'grab';
  };
  const onTouch = (e: TouchEvent) => {
    poke();
    const t = e.touches[0];
    if (!t) return;
    if (e.type === 'touchstart') { ptr.px = ptr.py = -1e4; }
    ptr.down = true;
    feed(t.clientX, t.clientY);
  };
  const onTouchEnd = () => { ptr.down = false; poke(); };
  const hero = scene.parentElement ?? scene;
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', poke, { passive: true });
  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onDragMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  hero.addEventListener('touchstart', onTouch, { passive: true });
  hero.addEventListener('touchmove', onTouch, { passive: true });
  hero.addEventListener('touchend', onTouchEnd, { passive: true });
  hero.addEventListener('touchcancel', onTouchEnd, { passive: true });

  // ---------- gusts: fronts that roll across the meadow
  const gusts = [0, 1].map(() => ({ x: 0, v: 0, hw: 1, amp: 0, life: 0, dur: 0 }));
  let nextGust = 1.5;

  // ---------- petals
  const petals = Array.from({ length: NP }, () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, s: 1, a: 0, age: 0, ph: 0, wait: 0 }));
  const treeR = rectOf(L.tree);
  const spawnPetal = (p: typeof petals[number], initial: boolean) => {
    const l = Math.max(visL + 20, treeR[0] + treeR[2] * 0.22);
    const r = Math.min(visR - 10, treeR[0] + treeR[2] * 0.98);
    p.x = r > l ? rand(l, r) : rand(visL, visR);
    p.y = rand(90, 640);
    p.vx = rand(-10, 5);
    p.vy = rand(12, 26);
    p.r = rand(0, Math.PI * 2);
    p.vr = rand(-1.6, 1.6);
    p.s = rand(8, 13);
    p.age = 0;
    p.ph = rand(0, 10);
    p.wait = initial ? rand(0, 9) : rand(0, 2.5);
  };
  petals.forEach((p) => spawnPetal(p, true));

  // ---------- dragon fly-by: a near-straight, gently undulating line, either direction
  // dev: ?dragon=l|r forces an early fly-by in that direction
  const forceDragon = new URLSearchParams(window.location.search).get('dragon');
  // the dragon is hidden on the owner's request (feedback 07/12): no fly-bys unless forced with ?dragon=l|r
  let nextDragon = forceDragon ? 1 : Infinity;
  let dragon: { t0: number; dur: number; x0: number; x1: number; y0: number; y1: number; dir: number; ph: number } | null = null;

  // ---------- cat blink
  let blinkUntil = 0, nextBlink = 2.5, doubleAt = -1;

  // ---------- loop state
  let raf = 0, running = false, last = 0, shown = false;
  let due = 0, cap = 60, slowFor = 0, lowPower = false, idle = false;
  const shadowData = new Float32Array(5);
  let spirit: SpiritPose = spiritPose(0, SPIRIT_SPAN_LANDSCAPE);
  const spiritFoot = [0, 0, 0];
  const IDLE_MS = 8000;
  const frameTimes: number[] = [];
  let qualityCooldown = 0, goodFor = 0, lastNight = -1;
  const stats = { cap: 60, idle: false, dragon: false, settled: true, inputAgo: 0, paused: false, lowPower: false, fps: 0, ms: 0, quality: 1, pr: 0, w: 0, h: 0, blades: 0, renderer, hour: 0, sun: [0, 0], moon: [0, 0], grid: 0, night: 0, spirit: [0, 0] };
  (window as unknown as { __heroGL?: typeof stats }).__heroGL = stats;
  let fpsAcc = 0, fpsN = 0;

  const windCPU = (x: number, y: number) => {
    let g = 0;
    for (const q of gusts) { const d = (x + (y - 1200) * 0.35 - q.x) / q.hw; g += q.amp * Math.exp(-d * d); }
    return 0.2 + 0.5 * noise1(x * 0.0016 - clock * 0.33) + g;
  };

  const off = (d: number): [number, number] => {
    const sy = Math.min(window.scrollY, window.innerHeight);
    return [-mouse.x * d * 28, -mouse.y * d * 10 + sy * (1 - d) * 0.35];
  };

  const toFrame = (x: number, y: number, d: number) => {
    const [ox, oy] = off(d);
    return [(x - st.l - ox) / st.s, (y - st.t - oy) / st.s];
  };

  const step = (now: number) => {
    raf = requestAnimationFrame(step);
    // ---- frame cap on an accumulated schedule (144 Hz → 60 averages out, no drift);
    // motion still uses the real dt so speed is unchanged.
    idle = !dragging && !dragon && (grid.settled || now - lastInput > IDLE_MS + 2000) && introT >= INTRO && now - lastInput > IDLE_MS;
    const want = lowPower || idle ? 30 : 60;
    if (want !== cap) { cap = want; frameTimes.length = 0; if (cap === 60) due = now; }
    const interval = 1000 / cap;
    if (due && now < due - 2) return;
    due = now - due > interval ? now + interval : due + interval;
    const dtMs = last ? now - last : 16.7;
    last = now;
    const dt = Math.min(0.1, dtMs / 1000);
    clock += dt;
    stats.cap = cap; stats.idle = idle; stats.lowPower = lowPower;
    stats.dragon = !!dragon; stats.settled = grid.settled; stats.inputAgo = Math.round((now - lastInput) / 1000);

    // ---- stats + dynamic resolution (median of recent frame times; only at the 60 cap)
    if (cap === 60) frameTimes.push(dtMs);
    if (frameTimes.length > 30) frameTimes.shift();
    fpsAcc += dtMs; fpsN++;
    if (fpsAcc > 1000) { stats.fps = Math.round((fpsN * 1000) / fpsAcc); fpsAcc = 0; fpsN = 0; }
    qualityCooldown -= dt;
    if (frameTimes.length === 30 && qualityCooldown <= 0) {
      const med = [...frameTimes].sort((a, b) => a - b)[15];
      stats.ms = Math.round(med * 10) / 10;
      // can't hold 60 even at minimum resolution → stay at 30 (Low Power / weak GPU)
      slowFor = med > 20 && quality <= 0.5 ? slowFor + dt : 0;
      if (slowFor > 3 && !lowPower) { lowPower = true; frameTimes.length = 0; }
      if (med > 20 && quality > 0.5) {
        quality = Math.max(0.5, quality * 0.85);
        resizeCanvas();
        qualityCooldown = 1.5;
        goodFor = 0;
      } else if (med < 14 && quality < 1) {
        goodFor += dt;
        if (goodFor > 4) { quality = Math.min(1, quality * 1.1); resizeCanvas(); goodFor = 0; qualityCooldown = 2; }
      }
    }
    stats.quality = Math.round(quality * 100) / 100;
    stats.pr = Math.round(pr * 100) / 100;
    stats.w = canvas.width; stats.h = canvas.height; stats.blades = bladeCount;

    // ---- time of day: intro fast-forward, live clock, drag
    if (!dragged && opts.hour == null && clock > nextClock) { target = near(real(), hour); nextClock = clock + 30; }
    if (introT < INTRO && !dragging) {
      introT = Math.min(INTRO, introT + dt);
      const u = introT / INTRO;
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      hour = lerp(introFrom, target, e);
    } else if (!dragging) {
      hour = lerp(hour, target, Math.min(1, dt * 2));
    }
    const g: Grade = grade(hour);

    // ---- parallax smoothing
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 4);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 4);

    // ---- gusts
    nextGust -= dt;
    for (const q of gusts) {
      if (q.dur > 0) {
        q.life += dt;
        q.x += q.v * dt;
        q.amp = Math.sin(Math.PI * clamp(q.life / q.dur, 0, 1)) * q.hw / 400 * 1.1;
        if (q.life >= q.dur) { q.dur = 0; q.amp = 0; }
      } else if (nextGust <= 0) {
        const span = visR - visL;
        q.dur = rand(3.5, 6.5);
        q.x = visL - 500;
        q.v = (span + 1000) / q.dur;
        q.hw = rand(260, 480);
        q.life = 0;
        nextGust = rand(4, 10);
      }
    }

    // ---- the spirit's stroll (walker.ts): pose for this frame + grass parting at its feet
    {
      const span = portrait ? SPIRIT_SPAN_PORTRAIT : SPIRIT_SPAN_LANDSCAPE;
      spirit = spiritPose(clock, span, spiritFramesReady);
      // ground the feet on the painted ground line (ground.json, sampled from the grass
      // layer) instead of the route's straight slope; keep only the walker's settle
      const sp = portrait ? L.spiritPortrait : L.spirit;
      const settle = spirit.dy - span[1] * (spirit.dx / (span[0] || 1));
      const footX = sp.x + sp.w / 2 + spirit.dx;
      const base = sp.y + sp.w * aspect('spirit');
      spirit.dy = groundAt(footX) + SPIRIT_SINK - base + settle;
    }
    {
      const sp = portrait ? L.spiritPortrait : L.spirit;
      const sw = sp.w * spirit.scale;
      spiritFoot[0] = st.l + (sp.x + sp.w / 2 + spirit.dx) * st.s;
      spiritFoot[1] = st.t + (sp.y + sp.w * aspect('spirit') + spirit.dy + spirit.stepLift * 7) * st.s;
      spiritFoot[2] = sw * st.s;
    }

    // ---- brush grid
    const gy0 = clamp(st.t + 1000 * st.s + off(0.95)[1], 0, H - 40);
    const gRect = [0, gy0, W, H - gy0 + 4];
    const cellW = gRect[2] / grid.nx, cellH = gRect[3] / grid.ny;
    const active = ptr.has && (ptr.down || clock - ptr.last < 0.12);
    if (active) {
      const R = (mobile ? 110 : 130);
      const sx = ptr.px < -1e3 ? ptr.x : ptr.px, sy = ptr.py < -1e3 ? ptr.y : ptr.py;
      const dx = ptr.x - sx, dy = ptr.y - sy;
      const vx = dx / Math.max(dt, 1 / 120), vy = dy / Math.max(dt, 1 / 120);
      ptr.vx = lerp(ptr.vx, vx, 0.5); ptr.vy = lerp(ptr.vy, vy, 0.5);
      const speed = Math.hypot(ptr.vx, ptr.vy);
      const r = (R * (1 + Math.min(0.3, speed / 4000))) / cellW;
      const len = Math.hypot(dx, dy);
      const n = Math.max(1, Math.ceil(len / (R * 0.35)));
      for (let i = 1; i <= n; i++) {
        const px = sx + (dx * i) / n, py = sy + (dy * i) / n;
        if (py < gy0 - R) continue;
        grid.brush(px / cellW, (py - gy0) / cellH, clamp(ptr.vx * 0.0007, -0.9, 0.9), Math.min(0.45, speed * 0.00025), r);
      }
      ptr.px = ptr.x; ptr.py = ptr.y;
    } else {
      ptr.px = ptr.py = -1e4;
      ptr.vx *= 0.8; ptr.vy *= 0.8;
    }
    if (spirit.moving && spiritFoot[1] > gy0) {
      // small soft stamp under its feet, a little sweep in the walking direction
      grid.brush(spiritFoot[0] / cellW, (spiritFoot[1] - gy0) / cellH, spirit.dir * 0.35, 0.06, Math.max(1.2, (spiritFoot[2] * 0.9) / cellW), false); // no glowing trail at its feet
    }
    if (grid.step(dt, cellH / cellW)) {
      let mx = 0;
      for (let i = 0; i < grid.out.length; i += 4) mx = Math.max(mx, Math.abs(grid.out[i]));
      stats.grid = Math.round(mx * 100) / 100;
      gl.bindTexture(gl.TEXTURE_2D, brushTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid.nx, grid.ny, gl.RGBA, gl.FLOAT, grid.out);
    }

    // ---- petals
    const [pfx, pfy] = toFrame(ptr.x, ptr.y, 0.6);
    const pvx = ptr.vx / st.s, pvy = ptr.vy / st.s;
    const blow = active || clock - ptr.last < 0.2;
    petals.forEach((p, i) => {
      if (p.wait > 0) { p.wait -= dt; petalData[i * 5 + 4] = 0; return; }
      p.age += dt;
      const w = windCPU(p.x, p.y);
      p.vx += (w * 60 - 12 - p.vx) * Math.min(1, dt * 1.4);
      p.vy += (rand(20, 34) + Math.sin(clock * 1.7 + p.ph) * 10 - p.vy) * Math.min(1, dt * 1.2);
      if (blow) {
        const d = Math.hypot(p.x - pfx, p.y - pfy);
        const R = 230;
        if (d < R) {
          const f = (1 - d / R) ** 2;
          p.vx += (pvx * 0.9 + (p.x - pfx) * 2) * f * dt * 3;
          p.vy += (pvy * 0.6 - 60) * f * dt * 3;
          p.vr += (Math.random() - 0.5) * f * 12 * dt;
        }
      }
      p.vx = clamp(p.vx, -900, 900); p.vy = clamp(p.vy, -600, 400);
      p.x += (p.vx + Math.sin(clock * 2.3 + p.ph) * 22) * dt;
      p.y += p.vy * dt;
      p.r += (p.vr + Math.sin(clock * 1.9 + p.ph) * 1.2) * dt;
      const ground = 1380;
      const fade = Math.min(1, p.age / 0.8) * clamp((ground - p.y) / 160, 0, 1);
      p.a = fade * 0.95;
      if (p.y > ground || p.x < visL - 150 || p.x > visR + 150 || p.y < -200) spawnPetal(p, false);
      const o = i * 5;
      petalData[o] = p.x; petalData[o + 1] = p.y; petalData[o + 2] = p.r;
      petalData[o + 3] = p.s * (0.75 + 0.25 * Math.abs(Math.cos(clock * 2.1 + p.ph))); // tumbling
      petalData[o + 4] = p.a;
    });

    // ---- dragon: spawn off one side, cross on a near-straight line
    if (!dragon && clock >= nextDragon) {
      const dir = forceDragon === 'l' ? -1 : forceDragon === 'r' ? 1 : Math.random() < 0.5 ? -1 : 1; // −1 = right→left (art faces right → flipped)
      // Clearly below the header (its bottom + the dragon's half height + a gap),
      // in the band above the cloud banks; contrast comes from its contour.
      const hb = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 72) - scene.getBoundingClientRect().top;
      const dh = L.dragon.w * aspect('dragon');
      const yMin = (Math.max(hb, 0) + 28 - st.t) / st.s + dh * 0.6;
      const ys = portrait ? [yMin, yMin + 160] : [Math.max(yMin, 250), Math.max(yMin, 250) + 200];
      const y0 = rand(ys[0], ys[1]);
      const half = L.dragon.w / 2 + 80;
      const a = visR + half, b = visL - half;
      const [x0, x1] = dir < 0 ? [a, b] : [b, a];
      dragon = { t0: clock, dur: clamp(Math.abs(x1 - x0) / 140, 10, 18), x0, x1, y0, y1: clamp(y0 + rand(-60, 60), ys[0], ys[1] + 40), dir, ph: rand(0, 10) };
      nextDragon = clock + rand(25, 35);
    }

    // ---- cat blink
    if (clock > nextBlink) {
      blinkUntil = clock + 0.14;
      if (Math.random() < 0.25) doubleAt = clock + 0.3;
      nextBlink = clock + rand(2.2, 6.5);
    }
    if (doubleAt > 0 && clock > doubleAt) { blinkUntil = clock + 0.12; doubleAt = -1; }

    // ---- sun / moon arc: through open sky — below the header, right of the
    // headline (landscape) or below it (portrait), above the hills.
    const horizon = st.t + 930 * st.s;
    const R = clamp(Math.min(W, H) * 0.04, 20, 44);
    sunPos.r = R;
    moonPos.r = R * 0.85;
    // Open-sky box in frame px (from the painting's landmarks): landscape =
    // right of the headline text, left of the wisteria crown (x ≲ 1930),
    // above the long branch (y ≲ 640); portrait = the band between the branch
    // and the hill tops (y 770–905). Then mapped to CSS px.
    const sr = scene.getBoundingClientRect();
    const headerB = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 72) - sr.top;
    const fx = (x: number) => (x - st.l) / st.s, fy = (y: number) => (y - st.t) / st.s;
    const cx = (x: number) => st.l + x * st.s, cy = (y: number) => st.t + y * st.s;
    const Rf = R / st.s;
    let bx0: number, bx1: number, byTop: number, byLow: number;
    if (!portrait) {
      let textR = W * 0.4;
      const copy = scene.parentElement?.querySelector('.hero-copy');
      if (copy) {
        const rg = document.createRange();
        textR = 0;
        // only text that sits in the open sky (above the branch line) pushes the arc right
        const skyLow = cy(640);
        for (const n of Array.from(copy.querySelectorAll('h1, p'))) {
          rg.selectNodeContents(n);
          const r = rg.getBoundingClientRect();
          if (r.top - sr.top < skyLow) textR = Math.max(textR, r.right - sr.left);
        }
      }
      bx1 = Math.min(1930 - Rf * 1.3, fx(W) - Rf * 2);
      bx0 = textR > 0 ? Math.min(fx(textR) + Rf * 2, bx1 - Rf * 4) : Math.min(Math.max(fx(0) + Rf * 3, 260), bx1 - Rf * 4);
      byTop = Math.max(fy(headerB) + Rf * 2, 120);
      byLow = 640 - Rf * 1.1;
    } else {
      // right of the hanging racemes under the branch (x ≳ 1545), left of the crown
      bx1 = Math.min(1930 - Rf, fx(W) - Rf * 1.6);
      bx0 = Math.min(Math.max(1545 + Rf, fx(0) + Rf * 1.6), bx1 - Rf * 3);
      byTop = 790 + Rf; // below the cat's tail
      byLow = 905 - Rf * 1.1;
    }
    arcBox.x0 = cx(bx0); arcBox.x1 = cx(bx1);
    arcBox.yTop = cy(byTop); arcBox.yLow = Math.max(cy(byLow), arcBox.yTop + R * 0.5);
    const place = (o: typeof sunPos, a: number, lift: number) => {
      const ac = clamp(a, 0, 1);
      o.x = lerp(arcBox.x0, arcBox.x1, ac);
      o.y = arcBox.yLow - (arcBox.yLow - arcBox.yTop - lift) * Math.sin(Math.PI * ac);
      const out = a < 0 ? -a : a > 1 ? a - 1 : 0; // before rise / after set: sink + fade
      o.y += out * 30 * R;
      o.vis = clamp(1 - out * 20, 0, 1);
    };
    place(sunPos, g.arc, 0);
    place(moonPos, 1 - g.moonArc, (arcBox.yLow - arcBox.yTop) * 0.12); // rises on the right, a little lower
    if (g.moonArc < 0 || g.moonArc > 1) moonPos.vis = 0;

    // ---- fireflies
    flies.forEach((f, i) => {
      const t = clock * 0.18 + f.seed;
      const x = f.ax + noise1(t) * 90 + noise1(t * 2.3 + 5) * 25;
      const y = f.ay + noise1(t + 31) * 45 + noise1(t * 2.1 + 9) * 15;
      const pulse = clamp((noise1(clock * 0.7 + f.seed * 3) + 0.15) * 2.2, 0, 1);
      const o = i * 5;
      flyData[o] = x; flyData[o + 1] = y; flyData[o + 2] = 0; flyData[o + 3] = f.s;
      flyData[o + 4] = pulse * clamp((g.night - 0.3) / 0.5, 0, 1);
    });
    // the spirit carries a faint light at night only: the last firefly sits at its chest, large, dim and steady
    {
      const o = (NF - 1) * 5;
      const sp = portrait ? L.spiritPortrait : L.spirit; // frame px, like the fireflies
      const h = sp.w * aspect('spirit') * spirit.scale;
      flyData[o] = sp.x + sp.w / 2 + spirit.dx;
      flyData[o + 1] = sp.y + sp.w * aspect('spirit') + spirit.dy - h * 0.3; // chest, below the mask
      flyData[o + 2] = 1; // soft: halo only, no hot core
      flyData[o + 3] = 34 + Math.sin(clock * 0.8) * 2; // big and soft
      flyData[o + 4] = 0.3 * clamp((g.night - 0.3) / 0.5, 0, 1); // faint, night only
    }

    // headline contrast: a darker shade behind the copy at night (CSS var)
    const nv = Math.round(g.night * 50) / 50;
    if (nv !== lastNight) { lastNight = nv; scene.style.setProperty('--night', String(nv)); }

    stats.hour = Math.round(hour * 100) / 100;
    stats.spirit = [Math.round(spiritFoot[0]), Math.round(spiritFoot[1])]; // feet, canvas css px
    stats.sun = [Math.round(sunPos.x), Math.round(sunPos.y)];
    stats.moon = [Math.round(moonPos.x), Math.round(moonPos.y)];
    stats.night = Math.round(g.night * 100) / 100;
    stats.hour = Math.round((((hour % 24) + 24) % 24) * 100) / 100;
    draw(g, horizon);

    if (!shown) {
      shown = true;
      canvas.style.opacity = '1';
      window.setTimeout(() => {
        if (disposed) return;
        stage.style.visibility = 'hidden';
        scene.dataset.gl = 'true';
      }, 800);
    }
  };

  // ---------- drawing
  const setGrade = (u: (n: string) => WebGLUniformLocation | null, g: Grade, far: number, glowK: number) => {
    gl.uniform3fv(u('uMul'), lerp3(g.nearMul, g.farMul, far));
    gl.uniform3fv(u('uAdd'), lerp3(g.nearAdd, g.farAdd, far));
    gl.uniform1f(u('uSat'), lerp(g.nearSat, g.farSat, far));
    gl.uniform1f(u('uGlowK'), glowK);
  };
  const common = (prog: ReturnType<typeof compile>, g: Grade, depth: number) => {
    const { u } = prog;
    const [ox, oy] = off(depth);
    gl.uniform3f(u('uStage'), st.l, st.t, st.s);
    gl.uniform2f(u('uRes'), W, H);
    gl.uniform2f(u('uOff'), ox, oy);
    gl.uniform1f(u('uTime'), clock);
    gl.uniform4fv(u('uGust[0]'), gusts.flatMap((q) => [q.x, q.hw, q.amp, 0]));
    const lit = g.night > 0.5 && moonPos.vis > 0 ? moonPos : sunPos;
    gl.uniform4f(u('uSun'), lit.x, lit.y, Math.max(W, H) * 0.42, g.glowStr);
    gl.uniform1f(u('uNight'), g.night);
    gl.uniform3f(u('uTouchGlow'), 0.35, 0.95, 0.75);
    gl.uniform3fv(u('uGlowCol'), g.glow);
  };

  const nightMix = (g: Grade) => (texs['sky-night'] ? clamp((g.night - 0.2) / 0.6, 0, 1) : 0);
  const draw = (g: Grade, horizon: number) => {
    const headerBottom = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 72) - scene.getBoundingClientRect().top;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.18, 0.37, 0.56, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const p = P();
    const look = (cx: number) => (ptr.has ? clamp((ptr.x - (st.l + cx * st.s)) / (W * 0.5), -1, 1) : 0);
    const lookY = (cy: number) => (ptr.has ? clamp((ptr.y - (st.t + cy * st.s)) / (H * 0.5), -1, 1) : 0);
    const catR = rectOf(L.cat), pupR = rectOf(p.pup);
    const sp0 = rectOf(p.spirit);
    const frame = spiritFramesReady ? spiritFrame(spirit, SF) : null;
    // drawn frames keep the sprite's width and baseline; height follows their own aspect
    const spH = frame && SF.width ? (sp0[2] * SF.height) / SF.width : sp0[3];
    const spR: [number, number, number, number] = [
      sp0[0] + spirit.dx + (sp0[2] * (1 - spirit.scale * (2 - spirit.squash))) / 2, sp0[1] + sp0[3] - spH * spirit.scale * spirit.squash + spirit.dy,
      sp0[2] * spirit.scale * (2 - spirit.squash), spH * spirit.scale * spirit.squash];
    const w0 = windCPU(spR[0], spR[1]);
    const pupBob = wobble(clock * 0.45, 1) * 16;
    const draws: (Draw | 'petals' | 'blades' | 'flies' | 'shadow')[] = [
      { tex: 'sky', rect: rectOf(L.sky), depth: 0.04, mode: MODE.sky, far: 1, glowK: 1 },
      // the loose cloud is cut from the day sky → fade it out once the painted night sky takes over
      { tex: 'cloud-a', rect: rectOf(L.cloudA), depth: 0.14, mode: MODE.plain, far: 0.95, glowK: 0.9, xf: [wobble(clock * 0.02, 4) * 90, 0, 0, 1], alpha: 1 - nightMix(g) },
      // sun / moon in front of the small cloud so they're never hidden at their arc
      { tex: 'sky', rect: [0, 0, 1, 1], depth: 0.04, mode: MODE.sun, far: 1, glowK: 0, moon: true, alpha: moonPos.vis },
      { tex: 'sky', rect: [0, 0, 1, 1], depth: 0.04, mode: MODE.sun, far: 1, glowK: 0, alpha: sunPos.vis },
    ];
    if (dragon) {
      const u = (clock - dragon.t0) / dragon.dur;
      if (u >= 1) dragon = null;
      else {
        const x = lerp(dragon.x0, dragon.x1, u);
        const y = lerp(dragon.y0, dragon.y1, u) + 28 + Math.sin(clock * 0.55 + dragon.ph) * 18 + wobble(clock * 0.3, 3) * 10;
        const vy = (dragon.y1 - dragon.y0) / (dragon.x1 - dragon.x0) + Math.cos(clock * 0.55 + dragon.ph) * 0.004;
        const r = rectOf(L.dragon);
        const rot = clamp(Math.atan(vy) * 0.6, -0.12, 0.12);
        draws.push({ tex: 'dragon', rect: [x - r[2] / 2, y - r[3] / 2, r[2], r[3]], depth: 0.1, mode: MODE.dragon, far: lerp(0.55, 0.12, g.night), glowK: 0.6,
          pivot: [0.5, 0.5], xf: [0, 0, rot, 1], flip: dragon.dir < 0, margin: 20 });
      }
    }
    draws.push(
      { tex: 'hills', rect: rectOf(L.hills), depth: 0.3, mode: MODE.hills, far: 0.8, glowK: 0.7 },
      { tex: 'tree', rect: treeR, depth: 0.55, mode: MODE.tree, far: 0.45, glowK: 0.45, margin: 30 },
      { tex: clock < blinkUntil ? 'cat-closed' : 'cat-open', rect: catR, depth: 0.55, mode: MODE.char, far: 0.4, glowK: 0.35, boil: true,
        pivot: [640 / 1183, 375 / 1037], xf: [0, 0, (-2 + look(catR[0] + catR[2] * 0.8) * 4 + lookY(catR[1]) * 1.5 + wobble(clock * 0.2, 6) * 1) * DEG, 1] },
      'petals',
      { tex: 'pup', rect: pupR, depth: 0.7, mode: MODE.char, far: 0.35, glowK: 0.3, boil: true, pivot: [0.5, 0.7],
        xf: [0, pupBob, (wobble(clock * 0.3, 2) * 3 + look(pupR[0] + pupR[2] / 2) * 6) * DEG, 1] },
      { tex: 'girl', rect: rectOf(p.girl), depth: 0.7, mode: MODE.girl, far: 0.3, glowK: 0.3, boil: true, margin: 8 },
      { tex: 'grass', rect: rectOf(L.grass), depth: 0.95, mode: MODE.grass, far: 0.25, glowK: 0.3, margin: 40 },
      'shadow',
      { tex: frame ? `spirit:${frame}` : 'spirit', rect: spR, depth: 0.95, mode: MODE.char, far: 0.3, glowK: 0.3, boil: true, pivot: [0.5, 1],
        xf: [0, 0, (spirit.rot + (spirit.moving ? 0 : look(spR[0] + spR[2] / 2) * 8) - w0 * 2 + wobble(clock * 0.4, 7) * 1.5) * DEG, 1], flip: spirit.flip },
      // (no grass tuft over the spirit's feet: the soft-masked grass overdraw read as a pale haze; the crisp blades cover its toes)
      'blades',
      'flies',
    );

    const gy0 = clamp(st.t + 1000 * st.s + off(0.95)[1], 0, H - 40);
    for (const d of draws) {
      if (d === 'shadow') { // soft contact shadow under the spirit's feet (fades at night)
        const k = 0.42 * (1 - g.night * 0.85);
        if (k < 0.02) continue;
        shadowData[0] = spR[0] + spR[2] / 2; shadowData[1] = spR[1] + spR[3] - 1.5; shadowData[2] = 0;
        shadowData[3] = spR[2] * 0.62; shadowData[4] = k;
        gl.useProgram(petal.p);
        common(petal, g, 0.95);
        setGrade(petal.u, g, 0.35, 0.4);
        gl.uniform1f(petal.u('uKind'), 2);
        gl.bindBuffer(gl.ARRAY_BUFFER, petalInst);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, shadowData);
        gl.bindVertexArray(petalVao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
        continue;
      }
      if (d === 'petals' || d === 'flies') {
        const fly = d === 'flies';
        if (fly && g.night < 0.3) continue;
        gl.useProgram(petal.p);
        common(petal, g, fly ? 0.8 : 0.6);
        setGrade(petal.u, g, 0.35, 0.4);
        gl.uniform1f(petal.u('uKind'), fly ? 1 : 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, petalInst);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, fly ? flyData : petalData);
        gl.bindVertexArray(petalVao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, fly ? NF : NP);
        continue;
      }
      if (d === 'blades') {
        gl.useProgram(blade.p);
        common(blade, g, 0.95);
        setGrade(blade.u, g, 0.2, 0.3);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texs.grass.t);
        gl.uniform1i(blade.u('uTex'), 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, brushTex);
        gl.uniform1i(blade.u('uBrush'), 1);
        gl.uniform4fv(blade.u('uGrassRect'), rectOf(L.grass));
        gl.uniform4f(blade.u('uBrushRect'), 0, gy0, W, H - gy0 + 4);
        gl.uniform1f(blade.u('uRim'), g.rim);
        gl.bindVertexArray(bladeVao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, bladeCount);
        continue;
      }
      const { u } = layer;
      gl.useProgram(layer.p);
      common(layer, g, d.depth);
      setGrade(u, g, d.far, d.glowK);
      const tx = texs[d.tex];
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tx.t);
      gl.uniform1i(u('uTex'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, brushTex);
      gl.uniform1i(u('uBrush'), 1);
      let rect = d.rect;
      if (d.screen) gl.uniform2f(u('uOff'), 0, 0);
      if (d.mode === MODE.sun) {
        // a square around the sun, in frame px (sun is placed in CSS px)
        const [ox, oy] = off(0.04);
        const body = d.moon ? moonPos : sunPos;
        if ((d.alpha ?? 1) <= 0.001) continue;
        const R = body.r * 9;
        rect = [(body.x - R - st.l - ox) / st.s, (body.y - R - st.t - oy) / st.s, (2 * R) / st.s, (2 * R) / st.s];
        gl.uniform3fv(u('uSunCol'), d.moon ? [0.9, 0.93, 1] : lerp3(g.glow, [1, 0.97, 0.88], 0.35));
        gl.uniform1f(u('uSunR'), body.r);
        // the sun body is drawn in its own colours; centre uSun on it so the halo is right
        gl.uniform4f(u('uSun'), body.x, body.y, Math.max(W, H) * 0.42, g.glowStr);
        gl.uniform3fv(u('uGlowCol'), d.moon ? [0.6, 0.7, 1] : g.glow);
      }
      gl.uniform4fv(u('uRect'), rect);
      gl.uniform4fv(u('uXf'), d.xf ?? [0, 0, 0, 1]);
      gl.uniform2fv(u('uPivot'), d.pivot ?? [0.5, 0.5]);
      gl.uniform1f(u('uMargin'), d.margin ?? 0);
      gl.uniform1i(u('uMode'), d.mode);
      gl.uniform2f(u('uTexel'), 1 / tx.w, 1 / tx.h);
      gl.uniform1f(u('uWindAmp'), 14);
      gl.uniform4f(u('uBrushRect'), 0, gy0, W, H - gy0 + 4);
      gl.uniform2f(u('uBrushPx'), mobile ? 18 : 28, 12);
      gl.uniform3fv(u('uSkyTop'), g.skyTop);
      gl.uniform3fv(u('uSkyHor'), g.skyHor);
      gl.uniform1f(u('uSkyMix'), g.skyMix);
      gl.uniform2f(u('uSkyBand'), Math.min(0, st.t), horizon);
      gl.uniform1f(u('uShadow'), g.shadow);
      gl.uniform1f(u('uBoil'), d.boil ? 0.9 : 0);
      gl.uniform1f(u('uAlpha'), d.alpha ?? 1);
      gl.uniform1f(u('uMoon'), d.moon ? 1 : 0);
      gl.uniform1f(u('uFlip'), d.flip ? 1 : 0);
      gl.uniform4f(u('uWave'), 9, 1.4, 4.2, 0.96); // head at the right end of the art
      const nt = texs['sky-night'];
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, (nt ?? tx).t);
      gl.uniform1i(u('uNightTex'), 2);
      gl.uniform1f(u('uNightMix'), d.mode === MODE.sky ? nightMix(g) : 0);
      // moonlight rim: direction from this layer toward the moon, in texture space
      {
        const mx = moonPos.x - (st.l + (d.rect[0] + d.rect[2] / 2) * st.s), my = moonPos.y - (st.t + (d.rect[1] + d.rect[3] / 2) * st.s);
        const ml = Math.hypot(mx, my) || 1;
        const k = g.night * Math.max(moonPos.vis, 0.5) * (d.mode === MODE.dragon ? 1.6 : 1);
        gl.uniform3f(u('uMoonRim'), (mx / ml) * (d.flip ? -1 : 1), my / ml, k);
      }
      gl.uniform1f(u('uOutline'), d.mode === MODE.dragon ? 0.55 : 0);
      gl.uniform1f(u('uStarTop'), headerBottom);
      gl.uniform4fv(u('uMask'), d.mask ?? [0, 0, 0, 0]);
      gl.bindVertexArray(layerVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };

  // ---------- run / pause
  const setRunning = (on: boolean) => {
    if (on === running || disposed) return;
    running = on;
    stats.paused = !on;
    if (on) { last = 0; due = 0; raf = requestAnimationFrame(step); } else cancelAnimationFrame(raf);
  };
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible && !document.hidden); });
  io.observe(scene);
  const onVis = () => setRunning(visible && !document.hidden);
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => onResize());
  ro.observe(scene);
  const onLost = (e: Event) => { e.preventDefault(); dispose(); opts.onFail?.(); };
  canvas.addEventListener('webglcontextlost', onLost);
  setRunning(true);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', poke);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    hero.removeEventListener('touchstart', onTouch);
    hero.removeEventListener('touchmove', onTouch);
    hero.removeEventListener('touchend', onTouchEnd);
    hero.removeEventListener('touchcancel', onTouchEnd);
    stage.style.visibility = '';
    delete scene.dataset.gl;
    canvas.remove();
    gl!.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return { dispose };
}
