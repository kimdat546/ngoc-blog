/* GLSL for the hero compositor. All positions are "frame px" of the 2752×1536
   painting; uStage maps them to CSS px (left, top, scale), uOff adds parallax. */

const NOISE = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ return vnoise(p)*.55 + vnoise(p*2.07+7.3)*.3 + vnoise(p*4.13+1.7)*.15; }
`;

const WIND = /* glsl */ `
uniform float uTime;
uniform vec4 uGust[2]; // x (frame px), half width, amplitude, -
/* travelling wind: slow gust field + faster ripple + discrete gust fronts */
float wind(vec2 p){
  float t = uTime;
  float base = vnoise(vec2(p.x*.0016 - t*.33, p.y*.002 + t*.04))*2.-1.;
  float rip  = vnoise(vec2(p.x*.0085 - t*1.3, p.y*.011))*2.-1.;
  float g = 0.;
  for (int i = 0; i < 2; i++) { float d = (p.x + (p.y-1200.)*.35 - uGust[i].x)/uGust[i].y; g += uGust[i].z*exp(-d*d); }
  return .2 + base*.5 + rip*.22 + g;
}
`;

const MAP = /* glsl */ `
uniform vec3 uStage; // css left, top, css per frame px
uniform vec2 uRes;   // css size
uniform vec2 uOff;   // parallax (css px)
vec2 toCss(vec2 fp){ return uStage.xy + fp*uStage.z + uOff; }
vec4 toClip(vec2 css){ vec2 c = css/uRes*2.-1.; return vec4(c.x, -c.y, 0., 1.); }
`;

const GRADE = /* glsl */ `
uniform vec3 uMul, uAdd; uniform float uSat;
uniform vec4 uSun;      // css x, y, glow radius, strength
uniform vec3 uGlowCol; uniform float uGlowK;
vec3 grade(vec3 c, float a, vec2 css){
  float l = dot(c, vec3(.299,.587,.114));
  c = mix(vec3(l), c, uSat) * uMul + uAdd*a;
  float d = length(css - uSun.xy) / uSun.z;
  c += uGlowCol * (uSun.w * uGlowK * exp(-d*d*1.6)) * a;
  return c;
}
`;

export const LAYER_VS = /* glsl */ `#version 300 es
in vec2 aPos;
uniform vec4 uRect; uniform vec4 uXf; uniform vec2 uPivot; uniform float uMargin;
${MAP}
out vec2 vUv; out vec2 vFrame; out vec2 vCss;
void main(){
  vec2 m = uMargin / uRect.zw;
  vec2 uv = mix(-m, 1.+m, aPos);
  vec2 l = (uv - uPivot) * uRect.zw * uXf.w;
  float c = cos(uXf.z), s = sin(uXf.z);
  l = vec2(c*l.x - s*l.y, s*l.x + c*l.y);
  vec2 fp = uRect.xy + uPivot*uRect.zw + l + uXf.xy;
  vUv = uv; vFrame = fp; vCss = toCss(fp);
  gl_Position = toClip(vCss);
}`;

export const LAYER_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; in vec2 vFrame; in vec2 vCss;
uniform sampler2D uTex; uniform sampler2D uBrush;
uniform int uMode;      // 0 plain, 1 sky, 2 hills, 3 tree, 4 grass, 5 girl, 6 character, 7 sun
uniform vec2 uTexel;    // 1/texture size
uniform float uWindAmp; // frame px
uniform vec4 uBrushRect; uniform vec2 uBrushPx; // css: lateral push, press drop
uniform vec3 uSkyTop, uSkyHor; uniform float uSkyMix; uniform vec2 uSkyBand;
uniform float uShadow; uniform float uBoil; uniform float uAlpha;
uniform vec4 uMask;     // tuft window: frame cx, cy, rx, ry (rx = 0 → off)
uniform vec3 uSunCol; uniform float uSunR; uniform vec4 uRect; uniform vec3 uStage;
${NOISE}
${WIND}
${GRADE}
out vec4 o;

// Sample unconditionally (uniform control flow keeps mip derivatives valid at
// quad edges), then fade out a half-texel band outside the crop.
vec4 tex(vec2 uv, vec2 uv0){
  vec4 c = textureGrad(uTex, uv, dFdx(uv0), dFdy(uv0));
  vec2 e = smoothstep(vec2(0), uTexel, uv) * smoothstep(vec2(0), uTexel, 1. - uv);
  return c * e.x * e.y;
}
vec4 brushAt(vec2 css){
  vec2 g = (css - uBrushRect.xy) / uBrushRect.zw;
  vec4 b = textureLod(uBrush, clamp(g, 0., 1.), 0.);
  return (g.x < 0. || g.y < 0. || g.x > 1. || g.y > 1.) ? vec4(0) : b;
}

void main(){
  vec2 uv = vUv;
  vec2 dpx = vec2(0); // displacement in frame px (content moves by +dpx)
  float press = 0.;

  if (uMode == 7) { // painterly soft sun
    vec2 d = vCss - uSun.xy;
    float r = length(d);
    float ang = atan(d.y, d.x);
    float wob = 1. + .035*(vnoise(vec2(ang*2.2, uTime*.15))-.5) + .02*(vnoise(vec2(ang*7., 3.))-.5);
    float rr = r / (uSunR*wob);
    float disk = 1. - smoothstep(.78, 1., rr);
    float halo = exp(-rr*rr*.09) * .55 + exp(-rr*.55)*.35;
    vec3 core = mix(vec3(1., .99, .93), uSunCol, smoothstep(.0, 1., rr));
    vec3 c = core*disk + uGlowCol*halo*(1.-disk);
    o = vec4(c, disk) * uAlpha;
    return;
  }

  if (uMode == 4) { // grass: tips bend most, brush parts/presses
    float hw = pow(clamp(1. - uv.y, 0., 1.), 1.3);
    float w = wind(vFrame);
    dpx.x += w * uWindAmp * (.2 + hw);
    dpx.y += abs(w) * uWindAmp * .18 * hw;
    vec4 b = brushAt(vCss);
    dpx.x += b.x * uBrushPx.x / uStage.z * (.45 + .55*hw);
    dpx.y += b.y * uBrushPx.y / uStage.z * (.3 + .7*hw);
    press = b.z;
  } else if (uMode == 3) { // wisteria: hanging racemes sway, trunk/branch stay put
    float u = uv.x, v = uv.y;
    float crown = smoothstep(.02, .4, v) * (1. - smoothstep(.5, .6, v));
    crown *= mix(1., smoothstep(.06, .13, abs(u - .8)), smoothstep(.3, .45, v)); // keep trunk
    float bv = .64 - .06*smoothstep(.4, .75, u);                               // branch line
    float hang = smoothstep(.015, .16, v - bv) * (1. - smoothstep(.5, .56, u));
    float m = max(crown, hang);
    float w = wind(vFrame) * .6 + (vnoise(vec2(vFrame.x*.006 - uTime*.7, vFrame.y*.004))-.5)*1.1;
    dpx.x += w * uWindAmp * .5 * m;
    dpx.y += (vnoise(vec2(vFrame.x*.01, uTime*.9))-.5) * uWindAmp*.12 * m;
  } else if (uMode == 5) { // girl: only the loose hair on her back + skirt hem, very light
    float u = uv.x, v = uv.y;
    float hair = smoothstep(.66, .84, u) * smoothstep(.1, .25, v) * (1. - smoothstep(.5, .62, v));
    float hem = smoothstep(.8, .95, u) * smoothstep(.82, .95, v);
    float m = hair * smoothstep(.1, .55, v) + hem*.6;
    float w = wind(vFrame) + (vnoise(vec2(uTime*.8, 2.))-.5);
    dpx.x += w * 2.2 * m;
    dpx.y += (vnoise(vec2(uTime*1.1, v*4.))-.5) * 1.2 * m;
  }

  if (uMode >= 5 && uBoil > 0.) { // line boil: tiny re-drawn wobble, stepped
    float seed = floor(uTime * 10.);
    vec2 j = vec2(vnoise(uv*7. + seed*3.17), vnoise(uv*7. + seed*7.71 + 13.)) - .5;
    uv += j * uBoil * uTexel;
  }

  vec2 uv0 = vUv;
  uv -= dpx / uRect.zw;
  vec4 c = tex(uv, uv0);
  if (uMask.z > 0.) {
    vec2 q = (vFrame - uMask.xy) / uMask.zw;
    c *= 1. - smoothstep(.45, 1., length(q));
  }
  if (c.a <= .002) discard;

  vec3 rgb = c.rgb / c.a;
  if (uMode == 1) { // sky: blend toward a painted gradient, keep cloud values
    float t = clamp((vCss.y - uSkyBand.x) / (uSkyBand.y - uSkyBand.x), 0., 1.);
    vec3 g = mix(uSkyTop, uSkyHor, t*t*(3.-2.*t));
    float l = dot(rgb, vec3(.299,.587,.114));
    rgb = mix(rgb, g * (.45 + .75*l), uSkyMix);
  }
  if ((uMode == 2 || uMode == 4) && uShadow > 0.) { // cloud shadows drifting over the land
    float s = smoothstep(.48, .7, fbm(vFrame*vec2(.0012, .0026) + vec2(-uTime*.02, uTime*.004)));
    rgb *= 1. - uShadow*.38*s;
  }
  rgb *= 1. - press*.22;
  rgb = grade(rgb, 1., vCss);
  o = vec4(rgb * c.a, c.a) * uAlpha;
}`;

/* Instanced cel-shaded grass blades along the front edge. Root colour is
   sampled from the painted grass so they blend in; they bend on an arc. */
export const BLADE_VS = /* glsl */ `#version 300 es
in vec2 aV;        // t along blade (0 root … 1 tip), side (−1/1)
in vec4 aRoot;     // frame x, y, height, width
in vec2 aSeed;     // random 0..1, rest lean (rad)
uniform sampler2D uTex; uniform sampler2D uBrush;
uniform vec4 uGrassRect; uniform vec4 uBrushRect;
uniform float uRim; uniform vec3 uGlowCol;
${MAP}
${NOISE}
${WIND}
out vec3 vBase; out vec3 vTip; out float vT; out float vSplit; out float vSide; out vec2 vCss;
void main(){
  vec2 root = aRoot.xy;
  vec2 css0 = toCss(root);
  vec2 g = (css0 - uBrushRect.xy) / uBrushRect.zw;
  vec4 b = (g.x >= 0. && g.y >= 0. && g.x <= 1. && g.y <= 1.) ? textureLod(uBrush, g, 0.) : vec4(0);
  float w = wind(root);
  float flutter = sin(uTime*(2.1 + aSeed.x*1.7) + aSeed.x*40.) * .06;
  float th = aSeed.y + w*.5*(.6 + aSeed.x*.8) + flutter + b.x*1.7 + sign(b.x)*b.y*.6;
  th = clamp(th, -1.45, 1.45);
  float L = aRoot.z * (1. - .4*b.y);
  float t = aV.x;
  float a = th*t;
  vec2 p = abs(th) < 1e-3 ? vec2(0., -L*t) : vec2(L*(1.-cos(a))/th, -L*sin(a)/th);
  vec2 n = vec2(cos(a), sin(a));
  float wd = aRoot.w * .5 * pow(1. - t, .85);
  vec2 fp = root + p + n * wd * aV.y;
  vCss = toCss(fp);
  gl_Position = toClip(vCss);

  // colour: the painted grass around the root, pulled toward a small
  // hand-picked palette so blades read as the same brushwork
  vec2 uv = (root - vec2(0., aRoot.z*.5) - uGrassRect.xy) / uGrassRect.zw;
  vec4 c = textureLod(uTex, clamp(uv, vec2(.01), vec2(.99)), 4.);
  vec3 col = c.a > .05 ? c.rgb / c.a : vec3(.36,.5,.27);
  vec3 pal = aSeed.x < .35 ? vec3(.2,.34,.2) : aSeed.x < .75 ? vec3(.34,.5,.27) : vec3(.52,.62,.36);
  col = mix(col, pal, .45);
  float press = b.z;
  vBase = col * (1. - press*.18);
  vTip = col * 1.16 + vec3(.05,.05,0.) + uGlowCol * uRim * .16;
  vT = t; vSplit = .55 + aSeed.x*.2; vSide = aV.y;
}`;

export const BLADE_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vBase; in vec3 vTip; in float vT; in float vSplit; in float vSide; in vec2 vCss;
uniform float uTime;
${GRADE}
out vec4 o;
void main(){
  // flat cel shading: lit/shade halves split along the midrib + a lighter tip band
  vec3 c = vT < vSplit ? vBase : vTip;
  c *= vSide < 0. ? .8 : 1.04;
  o = vec4(grade(c, 1., vCss), 1.);
}`;

/* Wisteria petals: instanced quads with a procedural petal shape. */
export const PETAL_VS = /* glsl */ `#version 300 es
in vec2 aPos;           // −1..1
in vec4 aP;             // frame x, y, rotation, size
in float aA;            // alpha
${MAP}
out vec2 vQ; out float vA; out vec2 vCss;
void main(){
  float c = cos(aP.z), s = sin(aP.z);
  vec2 l = aPos * vec2(.62, 1.) * aP.w;
  l = vec2(c*l.x - s*l.y, s*l.x + c*l.y);
  vCss = toCss(aP.xy + l);
  vQ = aPos; vA = aA;
  gl_Position = toClip(vCss);
}`;

export const PETAL_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vQ; in float vA; in vec2 vCss;
uniform float uTime;
${GRADE}
out vec4 o;
void main(){
  vec2 q = vQ; q.x *= 1. + .35*q.y; // teardrop
  float d = length(q);
  float a = (1. - smoothstep(.82, 1., d)) * vA;
  if (a < .003) discard;
  vec3 c = mix(vec3(.92,.86,1.), vec3(.64,.52,.86), smoothstep(.1, .9, length(vQ - vec2(-.2,-.35))));
  o = vec4(grade(c, 1., vCss) * a, a);
}`;
