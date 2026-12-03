import { EDGE_GLSL } from '../paperEdge';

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
  float k = uSun.w * uGlowK * exp(-d*d*1.6);
  c = mix(c, uGlowCol * max(c.r, max(c.g, c.b)) * 1.1, min(.6, k*1.4)) + uGlowCol * k * .35 * a;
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
uniform float uNight;           // 0 day … 1 night
uniform sampler2D uNightTex; uniform float uNightMix; // painted night sky (optional)
uniform float uMoon;            // mode 7: 0 sun, 1 moon
uniform float uFlip;            // mirror the texture horizontally (dragon heading)
uniform vec4 uWave;             // dragon body wave: amp (frame px), cycles along body, speed, head u (texture space)
uniform vec3 uTouchGlow;        // colour of the night trail in touched grass
uniform vec3 uMoonRim;          // xy: screen direction toward the moon, z: rim strength (night × moon up)
uniform vec3 uPaper; uniform float uEdgeD; uniform vec2 uRes; // paper colour, edge depth unit, canvas size (css px)
uniform float uStarTop;         // css y of the header bottom (stars fade in below it)
uniform float uOutline;         // dragon: soft dark contour so it reads over white clouds
${NOISE}
${WIND}
${GRADE}
${EDGE_GLSL}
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

  if (uMode == 9) { // cream paper below a wavy gouache edge (screen space, not time-graded)
    float u = vCss.x / uRes.x;
    float yUp = uRes.y - vCss.y; // css px above the hero bottom
    float dn = depthN(u);
    float fuzz = (vnoise(vec2(vCss.x*.35, 1.)) - .5)*1.1 + (vnoise(vec2(vCss.x*.07, 5.)) - .5)*1.6;
    float edge = uEdgeD * dn + fuzz;
    float a = 1. - smoothstep(edge - .75, edge + .75, yUp);
    // dry-brush streaks: paper showing through just above the edge
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float lift = fk == 0. ? .09 : fk == 1. ? .16 : .24;
      float th = fk == 0. ? .9 : fk == 1. ? .65 : .5;
      float ly = uEdgeD * (dn + lift + .02*sin(u*47. + fk*3.)) + (vnoise(vec2(vCss.x*.2, fk*9.)) - .5)*.8;
      float line = 1. - smoothstep(th, th + .8, abs(yUp - ly));
      float broken = smoothstep(.42, .6, vnoise(vec2(vCss.x*.011 + fk*17., fk*3.)));
      a = max(a, line * broken * (.85 - fk*.15));
    }
    if (a < .003) discard;
    float g = hash12(floor(vCss * 1.5)) - .5;
    float fib = vnoise(vCss * vec2(.06, .2)) - .5;
    vec3 paper = uPaper * (1. + g*.035 + fib*.03);
    o = vec4(paper * a, a);
    return;
  }

  if (uMode == 7) { // painterly soft sun
    vec2 d = vCss - uSun.xy;
    float r = length(d);
    float ang = atan(d.y, d.x);
    float wob = 1. + .035*(vnoise(vec2(ang*2.2, uTime*.15))-.5) + .02*(vnoise(vec2(ang*7., 3.))-.5);
    float rr = r / (uSunR*wob);
    float disk = 1. - smoothstep(.78, 1., rr);
    float halo = exp(-rr*rr*.09) * .55 + exp(-rr*.55)*.35;
    vec3 core = mix(vec3(1., .96, .8), uSunCol * vec3(1., .93, .74), smoothstep(.0, 1., rr));
    core *= mix(1., .9, smoothstep(.72, .96, rr)); // soft painted rim so it reads on white cloud
    if (uMoon > .5) { // pale moon: soft maria, cool halo
      vec2 q = d / uSunR;
      float maria = smoothstep(.45, .75, fbm(q*1.7 + 4.2)) * .22 + smoothstep(.55, .8, vnoise(q*5. + 9.)) * .1;
      core = vec3(.93, .94, .98) * (1. - maria) * (1. - .12*smoothstep(.3, 1., rr));
      halo *= .75;
    }
    // the halo partly covers (not only adds to) the blue sky → warm/neutral, never cyan
    float ha = halo * (1.-disk) * .5;
    vec3 c = core*disk + uGlowCol*halo*(1.-disk)*.75;
    o = vec4(c, disk + ha) * uAlpha;
    return;
  }

  vec4 bTouch = vec4(0);
  if (uFlip > .5) uv.x = 1. - uv.x;
  if (uMode == 8) { // dragon: a small wave runs from the head down to the tail
    float fromHead = abs(uv.x - uWave.w);
    float wgt = smoothstep(.06, .7, fromHead); // head ~rigid, grows toward the tail
    dpx.y += sin(fromHead * uWave.y * 6.2832 - uTime * uWave.z) * uWave.x * wgt;
  } else if (uMode == 4) { // painted grass: only a low-frequency, clamped lean (blades carry the big motion)
    float hw = pow(clamp(1. - uv.y, 0., 1.), 1.6);
    float w = vnoise(vec2(vFrame.x*.0011 - uTime*.25, 3.))*2.-1. + .2;
    for (int i = 0; i < 2; i++) { float d = (vFrame.x + (vFrame.y-1200.)*.35 - uGust[i].x)/uGust[i].y; w += uGust[i].z*.6*exp(-d*d); }
    dpx.x += clamp(w * uWindAmp * .45 * hw, -6., 6.);
    vec4 b = brushAt(vCss);
    dpx.x += clamp(b.x * uBrushPx.x / uStage.z * (.35 + .65*hw), -22., 22.);
    dpx.y += b.y * uBrushPx.y / uStage.z * hw;
    press = b.z;
    bTouch = b;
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

  if (uMode >= 5 && uMode != 7 && uBoil > 0.) { // line boil: tiny re-drawn wobble, stepped
    float seed = floor(uTime * 10.);
    vec2 j = vec2(vnoise(uv*7. + seed*3.17), vnoise(uv*7. + seed*7.71 + 13.)) - .5;
    uv += j * uBoil * uTexel;
  }

  vec2 uv0 = vUv;
  uv -= dpx / uRect.zw;
  vec4 c = tex(uv, uv0);
  if (uMode == 8 && uOutline > 0.) { // contour: max alpha of a small ring, behind the art
    float an = 0.;
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * .7854;
      an = max(an, tex(uv + vec2(cos(ang), sin(ang)) * uTexel * 2.5, uv0).a);
    }
    float ol = an * (1. - c.a) * uOutline;
    c += vec4(vec3(.12, .2, .26) * ol, ol);
  }
  // moonlight rim: lit where the silhouette edge faces the moon
  float rim = 0.;
  if (uMoonRim.z > 0. && (uMode == 3 || uMode == 4 || uMode == 5 || uMode == 6 || uMode == 8)) {
    float ahead = tex(uv + uMoonRim.xy * uTexel * 3.5, uv0).a;
    rim = clamp(c.a - ahead, 0., 1.) * uMoonRim.z * (uMode == 4 ? .35 : 1.);
  }
  if (uMask.z > 0.) {
    vec2 q = (vFrame - uMask.xy) / uMask.zw;
    c *= 1. - smoothstep(.45, 1., length(q));
  }
  if (c.a <= .002) discard;

  vec3 rgb = c.rgb / c.a;
  vec3 starAdd = vec3(0);
  if (uMode == 1) { // sky: blend toward a painted gradient, keep cloud values
    float t = clamp((vCss.y - uSkyBand.x) / (uSkyBand.y - uSkyBand.x), 0., 1.);
    vec3 g = mix(uSkyTop, uSkyHor, t*t*(3.-2.*t));
    float l = dot(rgb, vec3(.299,.587,.114));
    rgb = mix(rgb, g * (.45 + .75*l), uSkyMix);
    if (uNight > .01) { // small soft twinkles on top of the painted stars
      vec2 cell = floor(vCss / 14.);
      float h = hash12(cell);
      float star = 0.;
      if (h > .975) {
        vec2 sc = (cell + .5 + (vec2(hash12(cell+3.1), hash12(cell+7.7)) - .5)*.7) * 14.;
        float sz = .55 + .45*hash12(cell+1.3);           // css px, gaussian → round & anti-aliased
        float d = length(vCss - sc);
        float tw = pow(.5 + .5*sin(uTime*(.8 + fract(h*37.)*2.2) + h*91.), 2.);
        star = exp(-d*d/(2.*sz*sz)) * (.35 + .9*tw);
      }
      float above = 1. - smoothstep(.6, .97, t);
      float cloud = smoothstep(.5, .85, l);
      above *= smoothstep(uStarTop, uStarTop + 40., vCss.y); // none behind the header/menu
      starAdd = vec3(.85, .9, 1.) * star * uNight * above * (1. - cloud*.8);
    }
  }
  if ((uMode == 2 || uMode == 4) && uShadow > 0.) { // cloud shadows drifting over the land
    float s = smoothstep(.48, .7, fbm(vFrame*vec2(.0012, .0026) + vec2(-uTime*.02, uTime*.004)));
    rgb *= 1. - uShadow*.38*s;
  }
  rgb *= 1. - press*.22;
  rgb = grade(rgb, 1., vCss);
  if (uMode == 1 && uNightMix > 0.) { // painted night sky replaces the tinted day sky (not double-darkened)
    vec4 n = textureGrad(uNightTex, uv, dFdx(uv0), dFdy(uv0));
    rgb = mix(rgb, n.rgb / max(n.a, .001) * 1.05, uNightMix);
  }
  rgb += starAdd;
  rgb += vec3(.55, .72, 1.) * rim * .55; // cool moonlit edge
  // night: touched grass keeps a faint glowing trail
  rgb += uTouchGlow * bTouch.w * uNight * .26;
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
uniform float uDroop; // overhang pass: blades point down-sideways over the paper edge
${MAP}
${NOISE}
${WIND}
out vec3 vBase; out vec3 vTip; out float vT; out float vSplit; out float vSide; out float vGlow; out vec2 vCss;
void main(){
  vec2 root = aRoot.xy;
  vec2 css0 = toCss(root);
  vec2 g = (css0 - uBrushRect.xy) / uBrushRect.zw;
  vec4 b = (g.x >= 0. && g.y >= 0. && g.x <= 1. && g.y <= 1.) ? textureLod(uBrush, g, 0.) : vec4(0);
  float w = wind(root);
  float flutter = sin(uTime*(2.1 + fract(aSeed.x)*1.7) + aSeed.x*40.) * .06;
  float sx = fract(aSeed.x);           // seeds ≥ 2 mark flower tips (overhang pass)
  float flower = step(1.5, aSeed.x);
  float th = (uDroop > 0. ? 0. : aSeed.y) + w*.5*(.6 + sx*.8) + flutter + b.x*1.7 + sign(b.x)*b.y*.6;
  th = clamp(th, -1.45, 1.45);
  float L = aRoot.z * (1. - .4*b.y);
  vec4 cr = textureLod(uTex, clamp((root - uGrassRect.xy) / uGrassRect.zw, vec2(.01), vec2(.99)), 2.);
  if (cr.a < .6) L = 0.; // root off the painted grass → no blade
  float t = aV.x;
  vGlow = b.w;
  float a = th*t;
  vec2 p = abs(th) < 1e-3 ? vec2(0., -L*t) : vec2(L*(1.-cos(a))/th, -L*sin(a)/th);
  vec2 n = vec2(cos(a), sin(a));
  float wd = aRoot.w * .5 * pow(1. - t, .85);
  vec2 q = p + n * wd * aV.y;
  if (uDroop > 0.) { // rotate the whole blade so it leans out and down over the edge
    float r = aSeed.y; float cr = cos(r), sr = sin(r);
    q = vec2(cr*q.x - sr*q.y, sr*q.x + cr*q.y);
  }
  vec2 fp = root + q;
  vCss = toCss(fp);
  gl_Position = toClip(vCss);

  // colour: the painted grass around the root, pulled toward a small
  // hand-picked palette so blades read as the same brushwork
  vec2 uv = (root - vec2(0., aRoot.z*.5) - uGrassRect.xy) / uGrassRect.zw;
  vec4 c = textureLod(uTex, clamp(uv, vec2(.01), vec2(.99)), 4.);
  vec3 col = c.a > .05 ? c.rgb / c.a : vec3(.36,.5,.27);
  vec3 pal = sx < .35 ? vec3(.2,.34,.2) : sx < .75 ? vec3(.34,.5,.27) : vec3(.52,.62,.36);
  col = mix(col, pal, .45);
  float press = b.z;
  vBase = col * (1. - press*.18);
  vTip = col * 1.16 + vec3(.05,.05,0.) + uGlowCol * uRim * .16;
  vec3 fc = sx < .5 ? vec3(.62,.5,.85) : vec3(.95,.8,.35); // wisteria / buttercup
  vTip = mix(vTip, fc, flower);
  vT = t; vSplit = flower > 0. ? .78 : .55 + sx*.2; vSide = aV.y;
}`;

export const BLADE_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vBase; in vec3 vTip; in float vT; in float vSplit; in float vSide; in float vGlow; in vec2 vCss;
uniform float uTime; uniform float uNight; uniform vec3 uTouchGlow;
${GRADE}
out vec4 o;
void main(){
  // flat cel shading: lit/shade halves split along the midrib + a lighter tip band
  vec3 c = vT < vSplit ? vBase : vTip;
  c *= vSide < 0. ? .8 : 1.04;
  c = grade(c, 1., vCss) + uTouchGlow * vGlow * uNight * (.15 + .3*vT);
  o = vec4(c, 1.);
}`;

/* Wisteria petals: instanced quads with a procedural petal shape. */
export const PETAL_VS = /* glsl */ `#version 300 es
in vec2 aPos;           // −1..1
in vec4 aP;             // frame x, y, rotation, size
in float aA;            // alpha
uniform float uKind;    // 0 petal, 1 firefly
${MAP}
out vec2 vQ; out float vA; out vec2 vCss;
void main(){
  float c = cos(aP.z), s = sin(aP.z);
  vec2 l = aPos * vec2(uKind > .5 ? 1. : .62, 1.) * aP.w;
  l = vec2(c*l.x - s*l.y, s*l.x + c*l.y);
  vCss = toCss(aP.xy + l);
  vQ = aPos; vA = aA;
  gl_Position = toClip(vCss);
}`;

export const PETAL_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vQ; in float vA; in vec2 vCss;
uniform float uTime; uniform float uKind;
${GRADE}
out vec4 o;
void main(){
  if (uKind > .5) { // firefly: hot core + soft additive halo (alpha 0 → adds light)
    float d = length(vQ);
    float core = smoothstep(.28, 0., d);
    float halo = exp(-d*d*5.) * .6;
    vec3 c = vec3(.85, 1., .55) * (core + halo) * vA;
    o = vec4(c, core * vA * .6);
    return;
  }
  vec2 q = vQ; q.x *= 1. + .35*q.y; // teardrop
  float d = length(q);
  float a = (1. - smoothstep(.82, 1., d)) * vA;
  if (a < .003) discard;
  vec3 c = mix(vec3(.92,.86,1.), vec3(.64,.52,.86), smoothstep(.1, .9, length(vQ - vec2(-.2,-.35))));
  o = vec4(grade(c, 1., vCss) * a, a);
}`;
