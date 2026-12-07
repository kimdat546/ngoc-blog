/** GLSL for the Lapland hero (WebGL2). Positions arrive in CSS px of the canvas. */

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
// gradient noise with a quintic fade: no visible cell grid (value noise left square cells / straight
// seams in the stretched aurora rays, feedback 07/12 #15)
vec2 grad2(vec2 i){ float a = hash(i) * 6.2831853; return vec2(cos(a), sin(a)); }
float gnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*f*(f*(f*6.-15.)+10.);
  float a = dot(grad2(i), f), b = dot(grad2(i+vec2(1,0)), f-vec2(1,0));
  float c = dot(grad2(i+vec2(0,1)), f-vec2(0,1)), d = dot(grad2(i+vec2(1,1)), f-vec2(1,1));
  return 0.5 + 0.7*mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<4;i++){ s += a*vnoise(p); p = p*2.03+vec2(1.7,9.2); a *= .5; } return s; }
`;

/**
 * Aurora curtains in frame-normalised coords q (x/fw·aspect, y/fh, y down).
 * Returns premultiplied additive colour. uXmas: taller, ×1.6, violet-pink crests.
 */
const AURORA = /* glsl */ `
uniform float uAurora, uXmas, uTime, uFrameAspect, uTop;
vec3 auroraAt(vec2 q){
  if (uAurora <= 0.001) return vec3(0);
  vec3 col = vec3(0);
  float t = uTime;
  for (int i = 0; i < 3; i++){
    float fi = float(i);
    // curtain base line (the bright lower hem), drifting slowly sideways
    float x = q.x + t*(0.010 + fi*0.004);
    float base = uTop + 0.17 + fi*0.055 + 0.05*sin(x*1.7 + fi*2.1 + t*0.05) + 0.035*(gnoise(vec2(x*1.4, fi*3.1 + t*0.03)) + 0.5*gnoise(vec2(x*2.9 + 4.1, fi*5.3 - t*0.05)) - .75);
    float height = (0.16 + 0.05*fi) * (1. + 0.55*uXmas);
    float d = base - q.y;                  // > 0 above the hem
    if (d < -0.03 || d > height*1.8) continue;
    float hem = smoothstep(-0.03, 0.006, d) * exp(-max(d, 0.)/height*2.2);
    // vertical rays: sines along x with phases warped by slow smooth noise (no cells, no seams), a soft
    // gradient-noise shimmer travelling up the rays; faded out smoothly at the top (no hard cut line)
    float w = gnoise(vec2(x*5. + fi*7., t*0.06)) * 3.;
    float r1 = sin(x*61. + fi*3. + w*2. + t*0.25);
    float r2 = sin(x*143. - fi*5. + w*3.5 - t*0.4);
    float r3 = sin(x*263. + w*5. + t*0.7);
    float rays = clamp(0.5 + 0.28*r1 + 0.16*r2 + 0.08*r3, 0., 1.);
    rays *= 0.75 + 0.5*clamp(gnoise(vec2(x*9. + fi*3., d*3. - t*0.2)), 0., 1.);
    rays = 0.35 + 0.95*pow(rays, 1.6);
    rays *= smoothstep(height*1.8, height*1.2, d);
    float breathe = 0.75 + 0.25*sin(t*0.35 + fi*1.9);
    float side = smoothstep(-0.05, 0.35, q.x) * smoothstep(uFrameAspect + 0.05, uFrameAspect - 0.4, q.x);
    float k = hem * rays * breathe * side * (1. - fi*0.22);
    float up = clamp(d/height, 0., 1.);
    vec3 green = vec3(0.36, 0.89, 0.65);
    vec3 violet = vec3(0.56, 0.48, 0.92);
    vec3 pink = vec3(0.95, 0.56, 0.72);
    vec3 c = mix(green, violet, smoothstep(0.35, 1.0, up));
    // Christmas night: waves of pink running along the upper edge
    float wave = smoothstep(0.55, 1.0, sin(x*3.0 - t*0.6 + fi)*0.5+0.5);
    c = mix(c, pink, uXmas * smoothstep(0.45, 0.95, up) * wave);
    col += c * k;
  }
  return col * uAurora * (1. + 0.6*uXmas) * 0.85;
}
`;

export const FULL_VS = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vPx;
uniform vec2 uRes;
void main(){ vPx = (aPos*0.5+0.5)*uRes; vPx.y = uRes.y - vPx.y; gl_Position = vec4(aPos, 0, 1); }
`;

export const SKY_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vPx;
out vec4 o;
uniform sampler2D uDay, uNightTex;
uniform vec4 uSkyRect;      // sky placement (CSS px)
uniform vec4 uMap;          // frame→css: s, ox, oy, fw
uniform float uNight, uBlue, uStars, uFh;
uniform vec4 uShoot;        // shooting star: x0,y0 (frame norm), progress, alpha
uniform vec2 uShootDir;
${NOISE}
${AURORA}
void main(){
  vec2 uv = (vPx - uSkyRect.xy) / uSkyRect.zw;
  vec3 day = texture(uDay, uv).rgb;
  vec3 nig = texture(uNightTex, uv).rgb;
  // blue hour: deep cobalt / indigo with a rose-lavender band low on the sky
  float hy = clamp(uv.y, 0., 1.);
  vec3 blueSky = mix(vec3(0.13, 0.20, 0.45), vec3(0.32, 0.36, 0.66), smoothstep(0.0, 0.55, hy));
  blueSky = mix(blueSky, vec3(0.78, 0.58, 0.72), smoothstep(0.36, 0.62, hy) * 0.55);
  vec3 col = mix(day, blueSky, uBlue);
  col = mix(col, nig * 1.05 + vec3(0.0, 0.01, 0.03), uNight);
  // frame coords
  vec2 f = (vPx - uMap.yz) / uMap.x;           // frame px
  vec2 q = vec2(f.x / uFh, f.y / uFh);         // normalised by frame height
  // stars: two grids, twinkling, fewer near the horizon
  if (uStars > 0.01) {
    for (int l = 0; l < 2; l++){
      float sc = l == 0 ? 90. : 210.;
      vec2 g = q * sc; vec2 id = floor(g); vec2 fr = fract(g) - 0.5;
      float h = hash(id + float(l)*17.);
      if (h > (l == 0 ? 0.93 : 0.90)) {
        vec2 off = vec2(hash(id+3.1), hash(id+7.7)) - 0.5;
        float d = length(fr - off*0.7);
        float size = l == 0 ? 0.075 : 0.06;
        float tw = 0.6 + 0.4*sin(uTime*(1.5+h*3.) + h*40.);
        float s = smoothstep(size, 0., d) * tw * (l == 0 ? 1.0 : 0.6);
        col += vec3(0.95, 0.96, 1.0) * s * uStars * smoothstep(0.62, 0.25, q.y);
      }
    }
  }
  vec3 au = auroraAt(q);
  col += au;
  // soft glow of the aurora on the haze below it
  col += vec3(0.05, 0.16, 0.12) * uAurora * smoothstep(0.75, 0.45, q.y) * smoothstep(0.2, 0.5, q.y) * 0.5;
  // shooting star: a thin streak along uShootDir with a fading tail
  if (uShoot.w > 0.0) {
    vec2 head = uShoot.xy + uShootDir * uShoot.z;
    vec2 rel = q - head;
    float along = dot(rel, -uShootDir);
    float across = length(rel + uShootDir*along);
    float tail = 0.12;
    float k = smoothstep(0.0025, 0.0, across) * smoothstep(tail, 0.0, along) * step(0.0, along) ;
    col += vec3(1.0, 0.97, 0.9) * k * uShoot.w;
  }
  // ±½ LSB dither: no 8-bit banding in the dark sky gradients / soft aurora glow
  col += (hash(gl_FragCoord.xy + fract(uTime)*91.) - 0.5) / 255.;
  o = vec4(col, 1);
}
`;

/** Sprites: a strip mesh (columns) so the dragon can wave; rotation about a pivot. */
export const SPRITE_VS = /* glsl */ `#version 300 es
in vec2 aUv;
out vec2 vUv;
out vec2 vPx;
uniform vec2 uRes;
uniform vec4 uRect;      // x, y, w, h (CSS px), before rotation
uniform vec2 uPivot;     // pivot in uv
uniform float uAngle, uFlip;
uniform vec3 uWave;      // dragon body wave (as Ladakh/forest): amp (px), cycles along the body, speed; head at texture u 0.96
uniform float uTime;
void main(){
  vec2 uv = aUv;
  vec2 p = uRect.xy + uv * uRect.zw;
  // measured from the head in texture space (correct for flipped passes): head ~rigid, grows toward the tail
  float fromHead = abs((uFlip > 0.5 ? 1.0 - uv.x : uv.x) - 0.96);
  float w = uWave.x * sin(fromHead * uWave.y * 6.2831 - uTime * uWave.z) * smoothstep(0.06, 0.7, fromHead);
  p.y += w;
  vec2 piv = uRect.xy + uPivot * uRect.zw;
  float c = cos(uAngle), s = sin(uAngle);
  p = piv + mat2(c, s, -s, c) * (p - piv);
  vPx = p;
  vUv = vec2(uFlip > 0.5 ? 1.0 - uv.x : uv.x, uv.y);
  vec2 clip = p / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0, 1);
}
`;

export const SPRITE_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vPx;
out vec4 o;
uniform sampler2D uTex, uLit, uMask, uIce;
uniform float uAlpha, uLights, uMaskOn, uIceOn, uNight, uWarm, uFh, uShore;
uniform float uChase;   // Christmas Eve: fairy lights run a chase (eve.ts)
uniform vec3 uMul, uAdd;
uniform vec4 uMap;
${NOISE}
${AURORA}
void main(){
  vec4 c = texture(uTex, vUv);
  if (c.a < 0.003) discard;
  vec3 rgb = c.rgb;
  float lum = dot(rgb / max(c.a, 1e-3), vec3(0.3, 0.55, 0.15));
  // night/blue grade, aurora-green spill on bright snow
  vec3 g = rgb * uMul + uAdd * c.a;
  g += rgb * vec3(0.03, 0.14, 0.10) * uAurora * smoothstep(0.55, 0.95, lum);
  // warm cabin light on the characters in front of it
  g += rgb * vec3(0.30, 0.17, 0.04) * uWarm * uLights * uNight;
  if (uMaskOn > 0.5) {
    vec4 lit = texture(uLit, vUv);
    vec3 m = texture(uMask, vUv).rgb;
    float tw = 0.3 + 0.7 * (0.5 + 0.5 * sin(uTime * (2.2 + m.b * 2.5) + m.b * 40.0));
    float run = 0.5 + 0.5 * sin(vUv.x * 48.0 - uTime * 7.0);   // a light running along the garland
    tw = mix(tw, 0.15 + 0.85 * run * run, uChase);
    float k = clamp(m.r + m.g * tw, 0.0, 1.0) * uLights;
    g = mix(g, lit.rgb * (1.0 + 0.25 * uNight), k);
    float halo = textureLod(uMask, vUv, 4.5).r + textureLod(uMask, vUv, 3.0).g * 0.6;
    g += vec3(0.96, 0.75, 0.38) * halo * uLights * (0.2 + 0.8 * uNight) * 0.55 * c.a;
  }
  if (uIceOn > 0.5) {
    float ice = texture(uIce, vUv).r;
    if (ice > 0.01) {
      vec2 f = (vPx - uMap.yz) / uMap.x;
      vec2 q = f / uFh;
      // mirror about the far shore, rippled
      float shore = uShore;
      vec2 r = vec2(q.x + 0.004 * sin(q.y * 180.0 + uTime * 1.3), 2.0 * shore - q.y);
      vec3 au = auroraAt(r);
      g += au * ice * 0.55 * c.a;
      g += vec3(0.02, 0.05, 0.10) * ice * uNight * c.a;
    }
  }
  o = vec4(g, c.a) * uAlpha;
}
`;

/** Snow: points, all motion in the vertex shader (no CPU update). */
export const SNOW_VS = /* glsl */ `#version 300 es
in vec4 aSeed;        // x, y, depth (0 far … 1 near), phase
out float vA;
out float vNear;
uniform vec2 uRes;
uniform float uTime, uScale, uDepthLo, uDepthHi, uWind;
uniform vec4 uText;   // headline box (CSS px): fewer flakes there
uniform vec2 uPar;    // parallax (CSS px at depth 1)
void main(){
  float d = aSeed.z;
  if (d < uDepthLo || d >= uDepthHi) { gl_Position = vec4(2.0); gl_PointSize = 0.0; vA = 0.0; return; }
  float fall = mix(15.0, 8.0, d);                        // seconds top→bottom
  float y = fract(aSeed.y + uTime / fall);
  float sway = sin(uTime * (0.4 + aSeed.w * 0.5) + aSeed.w * 30.0) * mix(8.0, 20.0, d) * uScale;
  float x = fract(aSeed.x + uWind * uTime * mix(0.002, 0.008, d)) * (uRes.x + 60.0) - 30.0 + sway + uPar.x * d;
  float py = y * (uRes.y + 40.0) - 20.0 + uPar.y * d;
  vec2 p = vec2(x, py);
  float inText = step(uText.x, p.x) * step(p.x, uText.z) * step(uText.y, p.y) * step(p.y, uText.w);
  vA = mix(0.55, 0.9, aSeed.w) * mix(1.0, 0.25, inText) * mix(0.8, 0.65, d);
  vNear = d;
  gl_PointSize = mix(2.2, 9.0, d * d) * uScale;
  vec2 clip = p / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0, 1);
}
`;

export const SNOW_FS = /* glsl */ `#version 300 es
precision mediump float;
in float vA;
in float vNear;
out vec4 o;
uniform float uNight;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float r = length(p);
  float soft = mix(0.32, 0.18, vNear);
  float a = smoothstep(0.5, soft, r) * vA;
  vec3 c = mix(vec3(1.0), vec3(0.78, 0.86, 1.0), uNight);
  o = vec4(c * a, a);
}
`;

/** Puffs (chimney smoke, mug steam, breath): particles from one emitter, procedural. */
export const PUFF_VS = /* glsl */ `#version 300 es
in vec2 aSeed;        // index fraction, random
out float vA;
uniform vec2 uRes;
uniform float uTime, uLife, uScale, uRise, uDrift, uSize, uOn, uBurst;
uniform vec2 uEmit;   // CSS px
void main(){
  float age = fract(uTime / uLife + aSeed.x);
  // burst mode (breath): only the first part of each cycle emits
  float alive = uBurst > 0.0 ? step(age, uBurst) : 1.0;
  float a = uBurst > 0.0 ? age / uBurst : age;
  vec2 p = uEmit + vec2(uDrift * a * a + sin(a * 4.0 + aSeed.y * 6.28) * (4.0 + 26.0 * a) * (uSize > 30.0 ? 1.0 : 0.25), -uRise * a) * uScale;
  vA = smoothstep(0.0, 0.12, a) * smoothstep(1.0, 0.45, a) * alive * uOn;
  gl_PointSize = uSize * uScale * (0.35 + 1.4 * a) * (0.8 + 0.4 * aSeed.y);
  vec2 clip = p / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0, 1);
}
`;

export const PUFF_FS = /* glsl */ `#version 300 es
precision mediump float;
in float vA;
out vec4 o;
uniform vec3 uColor;
uniform float uOpacity;
void main(){
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, r) * vA * uOpacity;
  o = vec4(uColor * a, a);
}
`;
