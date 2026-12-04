import { compile } from '@/components/hero/gl/core';

/**
 * Christmas Eve surprise (24/12 18:00 – 25/12 05:30 VN, on top of the special aurora): a short show of
 * soft, distant golden bursts over the fells whose sparks drift down as glittering snow, and the cabin's
 * fairy lights run a chase meanwhile. Plays once a few seconds after load during the window and again at
 * midnight. `?eve=1` plays it at any hour (1.5 s after start, then every 25 s) for testing.
 *
 * GPU-cheap: one draw of 8 × 64 points, all motion in the vertex shader, additive (alpha 0 output).
 * Self-contained so engine.ts only calls step / draw / chase.
 */

const BURSTS = 8;
const SPARKS = 80;
const LIFE = 5.2; // seconds a burst lives (pop → drift → fade)

const VS = /* glsl */ `#version 300 es
in vec4 aP;               // burst index, angle 0..1, speed rand, sparkle rand
out float vA;
out vec3 vC;
uniform vec4 uB[${BURSTS}];  // centre (CSS px), age (s, <0 = idle), tint 0 gold … 1 rose
uniform vec2 uRes;
uniform float uScale;     // CSS px per frame px
void main(){
  vec4 b = uB[int(aP.x)];
  float t = b.z;
  if (t < 0.0 || t > ${LIFE.toFixed(1)}) { gl_Position = vec4(2.0); gl_PointSize = 0.0; vA = 0.0; vC = vec3(0); return; }
  float ang = aP.y * 6.2831 + aP.w * 0.2;
  float sp = (0.55 + 0.45 * sqrt(aP.z)) * 230.0;                 // frame px radius
  float e = 1.0 - exp(-t * 2.6);                                  // fast pop, then hang
  vec2 d = vec2(cos(ang), sin(ang) * 0.85);
  // after the pop the sparks fall slowly and sway: golden snow
  float fall = max(0.0, t - 0.6);
  vec2 off = d * sp * e + vec2(sin(t * 1.4 + aP.w * 20.0) * 7.0 * fall, 16.0 * fall + 4.0 * fall * fall);
  vec2 p = b.xy + off * uScale;
  float fade = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(2.2, ${LIFE.toFixed(1)}, t));
  float tw = 0.5 + 0.5 * sin(t * (11.0 + aP.w * 9.0) + aP.w * 60.0);
  // brief bloom at the pop, then the twinkling fall
  vA = fade * mix(1.0, tw * tw, smoothstep(0.5, 1.3, t)) * (0.6 + 0.4 * aP.z) * (1.0 + 1.2 * (1.0 - smoothstep(0.0, 0.5, t)));
  vC = mix(vec3(1.0, 0.83, 0.48), vec3(1.0, 0.70, 0.74), b.w * step(0.5, aP.w));
  gl_PointSize = max(2.0, mix(7.0, 3.6, smoothstep(0.0, 2.5, t)) * clamp(uScale * 1.8, 0.9, 2.4));
  vec2 clip = p / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0, 1);
}`;

const FS = /* glsl */ `#version 300 es
precision mediump float;
in float vA;
in vec3 vC;
out vec4 o;
void main(){
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float k = smoothstep(1.0, 0.0, r);
  k = k * k + smoothstep(0.35, 0.0, r) * 0.8;                     // soft glow + bright core
  o = vec4(vC * k * vA, 0.0);                               // additive
}`;

export interface EveInfo {
  /** Christmas Eve window active (sky.xmas) */
  xmas: boolean;
  /** VN hour of the sky (0..24) */
  hour: number;
  /** frame px → CSS px */
  toCss: (x: number, y: number) => [number, number];
  /** frame width / height (frame px) */
  fw: number;
  fh: number;
  scale: number;
  W: number;
  H: number;
}

export function createEve(gl: WebGL2RenderingContext, force: boolean) {
  const prog = compile(gl, VS, FS);
  const seeds = new Float32Array(BURSTS * SPARKS * 4);
  for (let b = 0; b < BURSTS; b++) for (let i = 0; i < SPARKS; i++) seeds.set([b, (i + Math.random() * 0.6) / SPARKS, Math.random(), Math.random()], (b * SPARKS + i) * 4);
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const aP = gl.getAttribLocation(prog.p, 'aP');
  gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // bursts in frame px; age < 0 = waiting
  const bursts = Array.from({ length: BURSTS }, () => ({ x: 0, y: 0, t: -1e9, tint: 0 }));
  let time = 0, showEnd = -1, chase = 0;
  let nextAuto = force ? 1.5 : 4;     // the "few seconds after load" show
  let autoDone = false;
  // sky hour advanced by wall time (frame dt is clamped/paused; a fixed ?t= still reaches midnight)
  let clock = -1, startHour = 0;
  const t0 = performance.now();
  let midnightDone = false;

  const play = (fw: number, fh: number) => {
    // 8 bursts over ~7 s, spread over the sky above the fells, never two on the same spot
    for (let i = 0; i < BURSTS; i++) {
      const b = bursts[i];
      // landscape: right of the headline; portrait: under the headline, above the fells
      const port = fw < fh;
      const u = (i * 0.618 + Math.random() * 0.2) % 1;
      b.x = fw * (port ? 0.2 + 0.6 * u : 0.3 + 0.62 * u);
      b.y = fh * (port ? 0.27 + Math.random() * 0.06 : 0.2 + Math.random() * 0.1);
      b.t = -(i * 0.85 + Math.random() * 0.4);
      b.tint = i % 3 === 2 ? 1 : 0;
    }
    showEnd = time + BURSTS * 0.85 + LIFE;
  };

  return {
    get chase() { return chase; },
    get active() { return time < showEnd; },
    step(dt: number, k: EveInfo) {
      time += dt;
      for (const b of bursts) b.t += dt;
      if (clock < 0) clock = startHour = k.hour;
      const prev = clock;
      clock = (startHour + (performance.now() - t0) / 3.6e6) % 24;
      if (force) {
        nextAuto -= dt;
        if (nextAuto <= 0) { play(k.fw, k.fh); nextAuto = 25; }
      } else if (k.xmas) {
        if (!autoDone) { nextAuto -= dt; if (nextAuto <= 0) { autoDone = true; play(k.fw, k.fh); } }
        if (!midnightDone && prev > clock) { midnightDone = true; play(k.fw, k.fh); }
      }
      // fairy-light chase eases in/out with the show
      const target = time < showEnd ? 1 : 0;
      chase += (target - chase) * Math.min(1, dt * 1.5);
    },
    draw(k: EveInfo) {
      if (time >= showEnd) return;
      gl.useProgram(prog.p);
      gl.bindVertexArray(vao);
      gl.uniform2f(prog.u('uRes'), k.W, k.H);
      gl.uniform1f(prog.u('uScale'), k.scale);
      const v = new Float32Array(BURSTS * 4);
      bursts.forEach((b, i) => { const [cx, cy] = k.toCss(b.x, b.y); v.set([cx, cy, b.t, b.tint], i * 4); });
      gl.uniform4fv(prog.u('uB'), v);
      gl.drawArrays(gl.POINTS, 0, BURSTS * SPARKS);
    },
  };
}
