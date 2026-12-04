/**
 * Shared WebGL2 hero runtime, used by every painted hero scene (forest,
 * Ladakh…): shader compile, image/texture loading, and the frame loop with its
 * budget — ≤60 fps on any display, 30 fps when the scene says it is idle and
 * there was no input for IDLE_MS, a latched 30 cap on slow machines, dynamic
 * resolution, and no rAF at all while off-screen or in a hidden tab.
 * A scene only supplies `step(dt)` + `idle()` and reacts to `onQuality`.
 */
export type Prog = ReturnType<typeof compile>;

export function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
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

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => i.decode().then(() => res(i), () => res(i));
    i.onerror = rej;
    i.src = src;
  });
}

export interface Tex { t: WebGLTexture; w: number; h: number }

/** Premultiplied, mipmapped, clamped texture from a decoded image. */
export function uploadTexture(gl: WebGL2RenderingContext, img: HTMLImageElement): Tex {
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { t, w: img.naturalWidth, h: img.naturalHeight };
}

/** Load + upload a set of images, yielding between uploads (no long task). */
export async function loadTextures(gl: WebGL2RenderingContext, files: Record<string, string>, alive: () => boolean) {
  const imgs = await Promise.all(Object.entries(files).map(async ([k, src]) => [k, await loadImage(src)] as const));
  const out: Record<string, Tex> = {};
  for (const [k, img] of imgs) {
    if (!alive()) return null;
    out[k] = uploadTexture(gl, img);
    await new Promise((r) => setTimeout(r, 0));
  }
  return out;
}

/** WebGL2 context, or null when missing / software-only (unless forced). */
export function createContext(canvas: HTMLCanvasElement, force: boolean, alpha = false) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  if (!force && /swiftshader|llvmpipe|software|basic render/i.test(renderer)) return null;
  return { gl, renderer };
}

export interface LoopStats {
  cap: number; idle: boolean; paused: boolean; lowPower: boolean;
  fps: number; ms: number; quality: number; inputAgo: number;
}

export interface FrameLoopOpts {
  /** Element observed for visibility (off-screen → no rAF). */
  observe: Element;
  /** Advance + draw one frame; dt in seconds (real time, clamped to 0.1). */
  step(dt: number, now: number): void;
  /** Scene-side idle (nothing moving that needs 60 fps). Combined with "no input for IDLE_MS". */
  idle(): boolean;
  /** Called when the dynamic resolution factor changes (0.5…1). */
  onQuality(q: number): void;
  stats: LoopStats;
}

export const IDLE_MS = 8000;

export function frameLoop(o: FrameLoopOpts) {
  let raf = 0, running = false, last = 0, due = 0, cap = 60, slowFor = 0, lowPower = false, disposed = false;
  let quality = 1, qualityCooldown = 0, goodFor = 0, fpsAcc = 0, fpsN = 0;
  // dev: ?q=1 pins full resolution (sharp screenshots on slow/headless runs)
  const pinQ = new URLSearchParams(window.location.search).get('q') === '1';
  let lastInput = performance.now();
  const frameTimes: number[] = [];
  const s = o.stats;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    // frame cap on an accumulated schedule (144 Hz → 60 averages out, no drift);
    // motion still uses the real dt so speed is unchanged.
    const idle = o.idle() && now - lastInput > IDLE_MS;
    const want = lowPower || idle ? 30 : 60;
    if (want !== cap) { cap = want; frameTimes.length = 0; if (cap === 60) due = now; }
    const interval = 1000 / cap;
    if (due && now < due - 2) return;
    due = now - due > interval ? now + interval : due + interval;
    const dtMs = last ? now - last : 16.7;
    last = now;
    const dt = Math.min(0.1, dtMs / 1000);
    s.cap = cap; s.idle = idle; s.lowPower = lowPower; s.inputAgo = Math.round((now - lastInput) / 1000);

    // stats + dynamic resolution (median of recent frame times; only at the 60 cap)
    if (cap === 60) frameTimes.push(dtMs);
    if (frameTimes.length > 30) frameTimes.shift();
    fpsAcc += dtMs; fpsN++;
    if (fpsAcc > 1000) { s.fps = Math.round((fpsN * 1000) / fpsAcc); fpsAcc = 0; fpsN = 0; }
    qualityCooldown -= dt;
    if (!pinQ && frameTimes.length === 30 && qualityCooldown <= 0) {
      const med = [...frameTimes].sort((a, b) => a - b)[15];
      s.ms = Math.round(med * 10) / 10;
      // can't hold 60 even at minimum resolution → stay at 30 (Low Power / weak GPU)
      slowFor = med > 20 && quality <= 0.5 ? slowFor + dt : 0;
      if (slowFor > 3 && !lowPower) { lowPower = true; frameTimes.length = 0; }
      if (med > 20 && quality > 0.5) {
        quality = Math.max(0.5, quality * 0.85);
        o.onQuality(quality);
        qualityCooldown = 1.5;
        goodFor = 0;
      } else if (med < 14 && quality < 1) {
        goodFor += dt;
        if (goodFor > 4) { quality = Math.min(1, quality * 1.1); o.onQuality(quality); goodFor = 0; qualityCooldown = 2; }
      }
    }
    s.quality = Math.round(quality * 100) / 100;
    o.step(dt, now);
  };

  const setRunning = (on: boolean) => {
    if (on === running || disposed) return;
    running = on;
    s.paused = !on;
    if (on) { last = 0; due = 0; raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf);
  };
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible && !document.hidden); });
  io.observe(o.observe);
  const onVis = () => setRunning(visible && !document.hidden);
  document.addEventListener('visibilitychange', onVis);

  return {
    start: () => setRunning(true),
    poke: () => { lastInput = performance.now(); },
    get quality() { return quality; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    },
  };
}

/** Dev `?t=HH:MM` → hour, else null (live clock). */
export function hourParam(search = window.location.search) {
  const m = new URLSearchParams(search).get('t')?.match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) + Number(m[2]) / 60 : null;
}
