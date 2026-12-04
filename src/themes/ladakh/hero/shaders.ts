/* GLSL for the Ladakh hero. Layers are positioned in frame px of the
   2752×1600 painting (the background is drawn twice: as sky/mountains and,
   masked to the water by bg-mask R, as the Pangong lake) (uStage maps to CSS px, uOff adds parallax); prayer flags
   are instanced cloth quads in CSS px. Shared chunks come from the forest hero. */
import { NOISE, MAP, GRADE, LAYER_VS } from '@/components/hero/gl/shaders';

export { LAYER_VS };

export const LAYER_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; in vec2 vFrame; in vec2 vCss;
uniform sampler2D uTex;
uniform int uMode;      // 0 plain, 1 sky (background), 2 lake (background, masked), 4 dragon, 5 character
uniform vec2 uTexel;
uniform float uTime; uniform float uWind; // 0 calm … ~2 strong
uniform vec3 uSkyTop, uSkyHor; uniform float uSkyMix; uniform vec2 uSkyBand;
uniform float uAlpha; uniform vec4 uRect; uniform vec3 uStage;
uniform float uNight;
uniform sampler2D uNightTex; uniform float uNightMix;
uniform float uFlip; uniform vec4 uWave; uniform float uOutline;
uniform vec3 uMoonRim;
uniform sampler2D uHairTex; uniform vec2 uHair; // hair weight field (girl), tip displacement in frame px
uniform vec2 uSkyShift;        // extra parallax for open-sky pixels (frame px)
uniform vec4 uRipple[6];        // frame x, y, age (s), strength (0 = off)
uniform vec2 uLake;             // frame y of the far shore, of the near shore
uniform float uSpark;           // sun sparkle strength on the water
// lake reflection: the background (mountains + sky, + night version) mirrored
// about the far shore; mask R = lake, G = open sky (same rect as the background)
uniform sampler2D uSkyTex, uMaskTex;
uniform vec4 uSkyRect;          // frame px
uniform float uRefNight;        // night-sky cross-fade for the reflection
${NOISE}
${GRADE}
out vec4 o;

vec4 tex(vec2 uv, vec2 uv0){
  vec4 c = textureGrad(uTex, uv, dFdx(uv0), dFdy(uv0));
  vec2 e = smoothstep(vec2(0), uTexel, uv) * smoothstep(vec2(0), uTexel, 1. - uv);
  return c * e.x * e.y;
}
float stars(vec2 css, float cellPx, float thresh, float t){
  vec2 cell = floor(css / cellPx);
  float h = hash12(cell);
  if (h < thresh) return 0.;
  vec2 sc = (cell + .5 + (vec2(hash12(cell+3.1), hash12(cell+7.7)) - .5)*.7) * cellPx;
  float sz = .5 + .45*hash12(cell+1.3);
  float d = length(css - sc);
  float tw = pow(.5 + .5*sin(t*(.8 + fract(h*37.)*2.2) + h*91.), 2.);
  return exp(-d*d/(2.*sz*sz)) * (.35 + .9*tw);
}

vec4 rect(sampler2D s, vec4 r, vec2 f){
  vec2 u = (f - r.xy) / r.zw;
  vec4 c = textureLod(s, u, 0.);
  float in_ = step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.);
  return c * in_;
}
// slow fine water height in lake-plane coordinates (x across, z away)
float wh(vec2 p, float t){
  return vnoise(p * vec2(5., 9.) + vec2(t * .05, t * .22)) * .6
       + vnoise(p * vec2(13., 22.) + vec2(-t * .09, t * .4)) * .3
       + vnoise(p * vec2(31., 50.) + vec2(t * .15, t * .7)) * .1;
}

void main(){
  if (uMode == 7) { // teleport magic (additive, ungraded: stays bright at night), clipped off the open sky
    vec2 q = vUv * 2. - 1.;
    float r = length(q), a = 0.;
    vec3 col = vec3(.25, .95, .9);
    if (uWave.x < .5) { // magic circle (quad already squashed into the snow plane)
      float ang = atan(q.y, q.x);
      float ring = exp(-pow((r - .93) / .03, 2.)) + .8 * exp(-pow((r - .7) / .022, 2.));
      float ra = ang + uWave.y;                       // rune band rotates
      float cell = fract(ra * 18. / 6.2832);
      float runes = smoothstep(.04, 0., abs(r - .815) - .045) * step(.25, cell) * step(cell, .75)
                  * (.55 + .45 * step(.5, fract(floor(ra * 18. / 6.2832) * .37)));
      float star = 0.;
      for (int i = 0; i < 6; i++) {
        float th = float(i) * 1.0472 - uWave.y * .6;
        star = max(star, exp(-pow((dot(q, vec2(cos(th), sin(th))) - .35) / .02, 2.)));
      }
      star *= step(r, .7);
      a = (ring + runes * .85 + star * .6 + exp(-r * r * 5.) * .35) * (1. + uWave.w) + uWave.z * exp(-r * r * 2.5);
    } else if (uWave.x < 1.5) { // light column, bright at the foot, fading upward
      a = exp(-q.x * q.x * 7.) * pow(vUv.y, 1.6) * 1.3 + exp(-q.x * q.x * 60.) * vUv.y * .8;
    } else { // sparkle: soft dot + 4-point glint
      float c = cos(uWave.y), s = sin(uWave.y);
      vec2 p = mat2(c, -s, s, c) * q;
      a = exp(-r * r * 9.) + .7 * (exp(-abs(p.x) * 14.) + exp(-abs(p.y) * 14.)) * max(0., 1. - r);
    }
    a *= 1. - smoothstep(.12, .5, texture(uMaskTex, clamp((vFrame - uSkyRect.xy) / uSkyRect.zw, 0., 1.)).g);
    a *= uAlpha;
    if (a <= .002) discard;
    vec3 rgb = mix(col, vec3(1), clamp(a - .8, 0., 1.) * .7) * min(a, 1.8);
    o = vec4(rgb, min(a, 1.) * (uWave.x < .5 ? .5 : .35)); // a little cover so the teal reads on white snow, rest additive
    return;
  }
  vec2 uv = vUv;
  vec2 dpx = vec2(0);
  float lakeLight = 0.;
  if (uFlip > .5) uv.x = 1. - uv.x;

  if (uMode == 4) { // dragon: small wave from the head down to the tail
    float fromHead = abs(uv.x - uWave.w);
    float wgt = smoothstep(.06, .7, fromHead);
    dpx.y += sin(fromHead * uWave.y * 6.2832 - uTime * uWave.z) * uWave.x * wgt;
  } else if (uMode == 2) { // Pangong: shimmer + touch ripples, bigger toward the viewer
    float near = smoothstep(uLake.x, uLake.y, vFrame.y);
    float k = .25 + near;
    float t = uTime;
    float sh = vnoise(vec2(vFrame.x*.0045 - t*.18, vFrame.y*.03 - t*.55)) - .5;
    float sh2 = vnoise(vec2(vFrame.x*.011 + t*.25, vFrame.y*.06 + t*.3)) - .5;
    dpx += vec2(sh2 * .8, sh * 1.4) * k;
    for (int i = 0; i < 6; i++) {
      vec4 r = uRipple[i];
      if (r.w <= 0.) continue;
      vec2 d = (vFrame - r.xy) * vec2(1., 3.4); // perspective: flat ellipses
      float dist = length(d);
      float front = r.z * 230.;
      float ring = exp(-pow((dist - front) / 55., 2.)) * exp(-r.z * 1.1) * r.w;
      float wave = sin(dist * .075 - r.z * 7.);
      dpx += normalize(d + 1e-3) * vec2(1., .3) * wave * ring * 9.;
      lakeLight += wave * ring * .14;
    }
  }

  if (uMode == 5 && uHair != vec2(0)) { // hair blown right: smooth (blurred) weight field, so no tearing
    float hw = texture(uHairTex, clamp(uv, 0., 1.)).r;
    dpx += uHair * hw;
  }
  if (uMode == 1) dpx += uSkyShift * smoothstep(.3, .9, texture(uMaskTex, vUv).g);
  vec2 uv0 = vUv;
  uv -= dpx / uRect.zw;
  vec4 c = tex(uv, uv0);
  vec4 msk = uMode <= 2 ? texture(uMaskTex, uv0) : vec4(0);
  if (uMode == 4) c *= smoothstep(.35, .85, texture(uMaskTex, clamp((vFrame - uSkyRect.xy) / uSkyRect.zw, 0., 1.)).g); // only over open sky
  if (uMode == 2) c *= msk.r;
  if (uMode == 6) c *= 1. - smoothstep(.12, .5, texture(uMaskTex, clamp((vFrame - uSkyRect.xy) / uSkyRect.zw, 0., 1.)).g); // skier: never over open sky
  if (uOutline != 0.) {  // > 0: dark ink outline, < 0: pale rim (black cat on the dark bike)
    float an = 0.;
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * .7854;
      an = max(an, tex(uv + vec2(cos(ang), sin(ang)) * uTexel * 2.5, uv0).a);
    }
    float ol = an * (1. - c.a) * abs(uOutline);
    c += vec4((uOutline > 0. ? vec3(.12, .2, .26) : vec3(.93, .9, .82)) * ol, ol);
  }
  float rim = 0.;
  if (uMoonRim.z > 0. && (uMode == 4 || uMode == 5 || uMode == 6)) {
    float ahead = tex(uv + uMoonRim.xy * uTexel * 3.5, uv0).a;
    rim = clamp(c.a - ahead, 0., 1.) * uMoonRim.z;
  }
  if (c.a <= .002) discard;

  vec3 rgb = c.rgb / c.a;
  vec3 add = vec3(0);
  if (uMode == 1) {
    float t = clamp((vCss.y - uSkyBand.x) / (uSkyBand.y - uSkyBand.x), 0., 1.);
    vec3 g = mix(uSkyTop, uSkyHor, t*t*(3.-2.*t));
    float l = dot(rgb, vec3(.299,.587,.114));
    // only the open sky (mask G) takes the gradient; mountains keep their paint
    rgb = mix(rgb, g * (.45 + .75*l), uSkyMix * msk.g);
    if (uNight > .01) add += vec3(.85, .9, 1.) * stars(vCss, 14., .975, uTime) * uNight * msk.g * .6;
  }
  if (uMode == 2) {
    // Pangong as a near-mirror: the sky + hills reflected about the far shore,
    // distorted by fine slow ripples that shrink with distance; turquoise
    // shallows to deep blue, Fresnel-ish mix, glints only along the sun/moon path,
    // wavelets lapping on the pebble shore.
    if (uNightMix > 0.) {
      vec4 nb = textureGrad(uNightTex, uv, dFdx(uv0), dFdy(uv0));
      rgb = mix(rgb, nb.rgb, uNightMix);
    }
    vec2 f = vFrame;
    float hz = uLake.x;
    float yy = max(f.y - hz, 1.5);
    float near = smoothstep(uLake.x, uLake.y, f.y);
    float t = uTime;
    // lake-plane coords: x / depth, z = 1/depth (perspective)
    vec2 P = vec2((f.x - 1376.) / yy, 700. / yy) * .02;
    float fine = smoothstep(2., 14., yy);              // far rows: ripples below a pixel fade out
    float e = .004;
    float h0 = wh(P, t);
    vec2 n = vec2(wh(P + vec2(e, 0.), t) - h0, wh(P + vec2(0., e), t) - h0) / e;
    n *= fine * (.8 + .4 * uWind);
    // touch ripples bend the mirror too
    for (int i = 0; i < 6; i++) {
      vec4 r = uRipple[i];
      if (r.w <= 0.) continue;
      vec2 d = (f - r.xy) * vec2(1., 3.4);
      float dist = length(d);
      float ring = exp(-pow((dist - r.z * 230.) / 55., 2.)) * exp(-r.z * 1.1) * r.w;
      n += normalize(d + 1e-3) * cos(dist * .075 - r.z * 7.) * ring * 1.6;
    }
    // reflection lookup: mirrored row + small offsets, larger toward the viewer
    float amp = mix(.5, 8., near * near);
    vec2 rf = vec2(f.x + n.x * amp * .6, 2. * hz - f.y - n.y * amp - 4.);
    vec4 sc = rect(uSkyTex, uSkyRect, rf);
    vec3 sky = sc.rgb / max(sc.a, .001);
    vec2 su = (rf - uSkyRect.xy) / uSkyRect.zw;
    float rcss = uStage.y + rf.y * uStage.z;
    {
      float tt = clamp((rcss - uSkyBand.x) / (uSkyBand.y - uSkyBand.x), 0., 1.);
      vec3 gcol = mix(uSkyTop, uSkyHor, tt*tt*(3.-2.*tt));
      float l = dot(sky, vec3(.299,.587,.114));
      float open = rect(uMaskTex, uSkyRect, rf).g;
      sky = mix(sky, gcol * (.45 + .75*l), uSkyMix * open);
    }
    if (uRefNight > 0.) {
      vec4 nc = rect(uNightTex, uSkyRect, rf);
      sky = mix(sky, nc.rgb / max(nc.a, .001), uRefNight);
    }
    vec3 refl = sky;
    // water body: painted lake pulled toward turquoise shallows / deep blue
    vec3 deep = vec3(.06, .24, .5), shallow = vec3(.17, .6, .64);
    // keep the painted sapphire: only a light pull to deep / shallow, a faint mirror
    vec3 body = mix(rgb, mix(deep, shallow, pow(near, 1.1)), .15);
    float fres = mix(.3, .06, pow(near, .6));
    vec3 water = mix(body, mix(refl, body, .35) * vec3(.78, .88, 1.), fres);
    // the shimmer: tilted facets catch a bit more sky / a bit more depth
    water *= 1. + (n.y * .05 + n.x * .02) * mix(.4, 1., near);
    // glints only along the sun (day) / moon (night) path
    float sx = (uSun.x - uStage.x) / uStage.z;
    float path = exp(-pow((f.x - sx) / mix(60., 260., near), 2.));
    float crest = smoothstep(.62, .95, h0 + n.y * .04);
    vec2 cell = floor(vCss / vec2(3., 2.));
    float fl = step(.93, hash12(cell + floor(t * 2.5)));
    float spark = crest * fl * path * fine;
    vec3 glCol = mix(vec3(1., .95, .82), vec3(.75, .85, 1.), uNight);
    add += glCol * spark * uSpark * mix(1., .5, uNight);
    water += glCol * path * crest * .06 * uSpark * fine;
    // night: reflected stars, wobbling with the ripples
    if (uNight > .01) {
      vec2 scss = vec2(vCss.x + n.x * amp * .6 * uStage.z, rcss);
      add += vec3(.8, .88, 1.) * stars(scss, 14., .975, t) * uNight * rect(uMaskTex, uSkyRect, rf).g * (1. - near * .5) * .5;
    }
    // shore: distance (frame px) down to the beach, from the lake mask
    float dsh = 60.;
    for (int i = 6; i >= 1; i--) {
      float k = float(i) * float(i) * 1.6;
      if (rect(uMaskTex, uSkyRect, f + vec2(0., k)).r < .5) dsh = k;
    }
    float lap = 7. + 6. * sin(t * .75 + f.x * .0035 + vnoise(vec2(f.x * .01, t * .2)) * 2.);
    float shore = 1. - smoothstep(0., 46., dsh);
    float foamN = vnoise(vec2(f.x * .06, dsh * .25 - t * .6));
    float foam = smoothstep(lap + 3., lap - 2., dsh) * smoothstep(.35, .7, foamN);
    float wavelet = smoothstep(.75, 1., sin(dsh * .45 - t * 1.6 + vnoise(vec2(f.x * .02, t * .1)) * 3.)) * shore * .5;
    water = mix(water, water * vec3(.82, .9, .92) + vec3(.02, .05, .05), shore * .5); // wet, shallow edge
    water += vec3(.9, .95, .95) * (foam * .55 + wavelet * .18) * (1. - .55 * uNight);
    rgb = water + lakeLight;
  }
  rgb = grade(rgb, 1., vCss);
  if (uMode == 1 && uNightMix > 0.) {
    vec4 n = textureGrad(uNightTex, uv, dFdx(uv0), dFdy(uv0));
    rgb = mix(rgb, n.rgb / max(n.a, .001) * 1.05, uNightMix);
  }
  rgb += add;
  rgb += vec3(.55, .72, 1.) * rim * .5;
  o = vec4(rgb * c.a, c.a) * uAlpha;
}`;

/* Lungta prayer flags: instanced cloth quads (a small grid each), CSS px.
   Attached flags hang from the rope and blow out with the wind; released ones
   tumble freely. Colour order blue, white, red, green, yellow. */
export const FLAG_VS = /* glsl */ `#version 300 es
in vec2 aV;          // u across (0..1), v down (0..1)
in vec4 aA;          // anchor css x, y; rope tangent angle; blow angle (0 = hanging, ~1.5 = streaming)
in vec4 aB;          // width, height, colour index, phase
in vec2 aC;          // alpha, wind strength
uniform float uTime;
uniform vec2 uRes;
out vec2 vUv; out float vShade; out float vA; out float vCol; out vec2 vCss; out float vPh;
void main(){
  vec2 tg = vec2(cos(aA.z), sin(aA.z));
  float th = aA.w;
  vec2 d = vec2(sin(th), cos(th));              // down, rotated toward +x by the wind
  vec2 n = vec2(-d.y, d.x);
  float u = aV.x, v = aV.y;
  float w = aC.y;
  // travelling wave down the cloth, growing away from the rope
  float ph = v * 4.2 + u * 1.3 - uTime * (4. + 3.*w) + aB.w;
  float amp = aB.y * (.05 + .07*w) * v;
  vec2 p = aA.xy + tg * u * aB.x + d * v * aB.y + n * sin(ph) * amp;
  p.y += sin(u * 3.1 + uTime*2. + aB.w) * aB.y * .03 * v; // small cross ripple
  vCss = p;
  vec2 c = p / uRes * 2. - 1.;
  gl_Position = vec4(c.x, -c.y, 0., 1.);
  vUv = aV; vShade = cos(ph) * (.4 + .6*v); vA = aC.x; vCol = aB.z; vPh = aB.w;
}`;

export const FLAG_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; in float vShade; in float vA; in float vCol; in vec2 vCss; in float vPh;
uniform float uGradeK;  // 0 page flags (paper isn't graded) … 1 flags inside the painting
uniform float uNight;
${NOISE}
${GRADE}
out vec4 o;
vec3 pal(float i){
  return i < .5 ? vec3(.23,.43,.69) : i < 1.5 ? vec3(.96,.95,.9) : i < 2.5 ? vec3(.74,.25,.21) : i < 3.5 ? vec3(.25,.5,.29) : vec3(.92,.76,.3);
}
void main(){
  vec2 q = vUv;
  // frayed, slightly irregular bottom + side edges
  float fray = .9 + .1 * vnoise(vec2(q.x * 26. + vPh*7., 1.));
  if (q.y > fray) discard;
  float side = min(q.x, 1. - q.x);
  float a = smoothstep(0., .025, side) * vA;
  if (a < .003) discard;
  vec3 c = pal(vCol);
  // block print: a faded square + a few lines of script, never legible text
  vec2 m = abs(q - vec2(.5, .48));
  float frame = step(max(m.x, m.y * .8), .3) * (1. - step(max(m.x, m.y * .8), .27));
  float lines = step(.3, fract(q.y * 7.)) * (1. - step(.42, fract(q.y * 7.))) * step(.62, vnoise(vec2(q.x * 30. + vPh, floor(q.y * 7.))));
  float ink = max(frame * .9, lines * step(m.x, .36) * step(.12, q.y) * step(q.y, .82));
  c = mix(c, c * .45, ink * .35);
  // cloth: weave + light from the wave
  c *= .9 + .06 * vnoise(q * vec2(80., 60.)) + vShade * .12;
  c *= 1. - .1 * smoothstep(.6, 1., q.y); // weathered hem
  vec3 g = grade(c, 1., vCss);
  c = mix(c * (1. - .15 * uNight), g, uGradeK);
  o = vec4(c * a, a);
}`;

/* The rope the flags hang from: a thin strip along a polyline (CPU-built). */
export const ROPE_VS = /* glsl */ `#version 300 es
in vec2 aPos; // css
uniform vec2 uRes;
void main(){ vec2 c = aPos / uRes * 2. - 1.; gl_Position = vec4(c.x, -c.y, 0., 1.); }`;
export const ROPE_FS = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uCol;
out vec4 o;
void main(){ o = vec4(uCol.rgb * uCol.a, uCol.a); }`;

export { MAP };


/* Hand-drawn wind: a thin pen line along a CPU-built strip (CSS px). uSpan =
   (head, tail) in arc length: drawn on from the start, erased from the start. */
export const STROKE_VS = /* glsl */ `#version 300 es
in vec2 aPos; in vec2 aS; // arc length 0…1, signed half-width (px)
uniform vec2 uRes;
out vec2 vS;
void main(){ vS = aS; vec2 c = aPos / uRes * 2. - 1.; gl_Position = vec4(c.x, -c.y, 0., 1.); }`;
export const STROKE_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vS;
uniform vec2 uSpan; uniform vec4 uCol; uniform float uW;
out vec4 o;
void main(){
  float s = vS.x;
  float on = smoothstep(uSpan.y, uSpan.y + .06, s) * (1. - smoothstep(uSpan.x - .015, uSpan.x, s));
  float taper = smoothstep(0., .12, s) * (1. - smoothstep(.8, 1., s)) * .7 + .3; // thin ends
  // vS.y runs ±half-width across the strip: fade out over the last px (AA)
  float edge = uW * .5 * taper;
  float a = on * clamp(edge - abs(vS.y) + .5, 0., 1.) * uCol.a;
  if (a < .003) discard;
  o = vec4(uCol.rgb * a, a);
}`;

/* Snow / dust specks: soft round points. */
export const SPECK_VS = /* glsl */ `#version 300 es
in vec4 aP; // x, y (css), size (css px), alpha
uniform vec2 uRes; uniform float uPr;
out float vA;
void main(){ vec2 c = aP.xy / uRes * 2. - 1.; gl_Position = vec4(c.x, -c.y, 0., 1.); gl_PointSize = aP.z * uPr + 1.; vA = aP.w; }`;
export const SPECK_FS = /* glsl */ `#version 300 es
precision highp float;
in float vA; uniform vec3 uCol;
out vec4 o;
void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = (1. - smoothstep(.4, 1., d)) * vA; if (a < .003) discard; o = vec4(uCol * a, a); }`;
