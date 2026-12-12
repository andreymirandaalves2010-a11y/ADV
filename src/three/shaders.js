/*
 * Shaders da cena (GLSL estilo WebGL1; o Three converte para WebGL2).
 * Técnica inspirada no sistema AXON: posições das partículas vivem numa textura float
 * (ping-pong), uma passada de simulação por quadro, ruído curl, retorno à forma e
 * empurrão por uma simulação de fluido 2D alimentada pelo cursor.
 */

/* ------------------------------------------------------------------ */
/* Trechos comuns                                                      */
/* ------------------------------------------------------------------ */

// Transformações animadas por "parte" da escultura:
// 0 estática | 1 travessão | 2 prato esquerdo | 3 prato direito | 4 anel orbital | 5 aura
export const PARTS_GLSL = /* glsl */ `
const vec3 PIVOT = vec3(0.0, 0.55, 0.0);
const float ARM = 0.68;
const vec3 RING_C = vec3(0.0, 0.02, 0.0);
const vec3 RING_N = vec3(0.17, 0.97, 0.17);

vec2 rot2(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

vec3 rotAxis(vec3 v, vec3 k, float a) {
  float c = cos(a), s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}

vec3 partTransform(vec3 p, float part, float t, float tilt) {
  if (part < 0.5) return p;
  if (part < 1.5) {
    vec3 q = p - PIVOT;
    q.xy = rot2(q.xy, tilt);
    return q + PIVOT;
  }
  if (part < 3.5) {
    float side = part < 2.5 ? -1.0 : 1.0;
    vec2 e0 = vec2(side * ARM, 0.0);
    vec2 e1 = rot2(e0, tilt);
    return p + vec3(e1 - e0, 0.0);
  }
  if (part < 4.5) {
    return RING_C + rotAxis(p - RING_C, normalize(RING_N), t * 0.07);
  }
  float r = length(p.xz);
  p.xz = rot2(p.xz, t * (0.04 + 0.045 / (0.3 + r)));
  return p;
}
`;

// Curl analítico de três potenciais feitos de somas de senos (barato e suave).
export const CURL_GLSL = /* glsl */ `
vec3 gw(vec3 p, vec3 k, float ph) { return k * cos(dot(k, p) + ph); }

vec3 curlNoise(vec3 p, float t) {
  vec3 g1 = gw(p, vec3( 1.7,  2.3,  1.1), t * 0.9)
          + gw(p, vec3(-2.9,  1.3,  2.1), 1.3 + t * 0.7)
          + gw(p, vec3( 3.7, -2.6, -1.9), 2.1 - t * 0.5) * 0.5;
  vec3 g2 = gw(p, vec3( 2.1, -1.4,  1.9), 0.7 - t * 0.8)
          + gw(p, vec3( 1.2,  2.8, -2.4), 2.4 + t * 0.6)
          + gw(p, vec3(-3.3, -2.2,  3.1), 4.0 + t * 0.4) * 0.5;
  vec3 g3 = gw(p, vec3(-1.6,  1.9,  2.6), 1.9 + t * 0.75)
          + gw(p, vec3( 2.6, -2.1,  1.4), 3.3 - t * 0.65)
          + gw(p, vec3(-2.4,  3.5, -2.8), 5.1 + t * 0.45) * 0.5;
  vec3 c = vec3(g3.y - g2.z, g1.z - g3.x, g2.x - g1.y);
  return c / (length(c) + 1e-4);
}
`;

/* ------------------------------------------------------------------ */
/* Passadas de tela cheia                                              */
/* ------------------------------------------------------------------ */

export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const COPY_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(tSrc, vUv); }
`;

/* ------------------------------------------------------------------ */
/* Simulação das partículas                                            */
/* ------------------------------------------------------------------ */

export const SIM_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform sampler2D tPos;
uniform sampler2D tHome;
uniform sampler2D tDust;
uniform sampler2D tRand;
uniform sampler2D tFluidVel;
uniform sampler2D tFluidDen;

uniform float uTime;
uniform float uHz;
uniform float uForm;
uniform float uOrbit;
uniform float uDust;
uniform float uDissolve;
uniform float uExpand;
uniform float uNoise;
uniform float uTilt;
uniform float uInteract;
uniform vec3 uDustSpread;
uniform vec3 uDustOffset;

uniform mat4 uMVP;
uniform vec3 uRightL;
uniform vec3 uUpL;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform float uAspect;
uniform float uRepelRadius;
uniform float uRepelForce;
uniform float uFlowForce;

${PARTS_GLSL}
${CURL_GLSL}

void main() {
  vec3 pos = texture2D(tPos, vUv).xyz;
  vec4 H = texture2D(tHome, vUv);
  vec4 D = texture2D(tDust, vUv);
  vec4 R = texture2D(tRand, vUv);
  float hz = uHz;

  vec3 home = partTransform(H.xyz, H.w, uTime, uTilt);

  // 1. deriva orgânica (curl noise)
  vec3 cn = curlNoise(pos * 1.35 + vec3(0.0, 0.0, R.x * 0.3), uTime * 0.12);
  pos += cn * 0.0011 * uNoise * mix(0.5, 1.5, R.y) * hz;

  // 2. órbitas da introdução: anéis finos em três eixos (esfera armilar)
  if (uOrbit > 0.001) {
    float k = floor(R.y * 3.0);
    float ring = step(0.5, fract(R.y * 3.0));            // dois anéis por eixo
    // equador, meridiano e eclíptica (~24° do equador)
    vec3 axis = k < 0.5 ? vec3(0.0, 1.0, 0.0)
              : (k < 1.5 ? normalize(vec3(0.97, 0.05, 0.24)) : normalize(vec3(0.16, 0.9, -0.41)));
    float rr = mix(0.6 + k * 0.05, 0.98 - k * 0.04, ring) + (R.x - 0.5) * 0.035;
    vec3 pp = pos - axis * dot(pos, axis);
    float r = length(pp);
    vec3 dir = r > 1e-4 ? pp / r : normalize(cross(axis, vec3(0.31, 0.17, 0.93)));
    vec3 tang = cross(axis, dir) * (ring > 0.5 ? 1.0 : -1.0);
    vec3 ringPos = dir * rr + axis * (R.z - 0.5) * 0.02;
    pos += (ringPos - pos) * min(0.055 * uOrbit * hz, 0.9);
    pos += tang * (0.013 / (0.3 + rr)) * uOrbit * hz;
  }

  // 3. forma: cada partícula volta ao seu ponto na escultura
  float stay = step(uDissolve, R.w);
  float f = clamp(uForm * stay, 0.0, 1.0);
  float speed = mix(0.028, 0.085, R.x);
  pos += (home - pos) * min(f * speed * hz, 0.9);

  // 4. campo de poeira que preenche a tela
  vec3 drift = 0.09 * vec3(sin(uTime * 0.11 + R.x * 6.283), cos(uTime * 0.09 + R.y * 6.283), sin(uTime * 0.07 + R.z * 6.283));
  vec3 dust = D.xyz * uDustSpread + uDustOffset + drift;
  float dk = clamp(uDust * (1.0 - f), 0.0, 1.0) * mix(0.006, 0.02, R.z);
  pos += (dust - pos) * min(dk * hz, 0.9);

  // 5. expansão radial
  float dl = length(pos) + 1e-4;
  pos += (pos / dl) * uExpand * 0.02 * mix(0.3, 1.7, R.y) * hz;

  // 6. cursor: fluido + repulsão por proximidade
  vec4 clip = uMVP * vec4(pos, 1.0);
  if (clip.w > 0.05 && uInteract > 0.001) {
    vec2 ndc = clip.xy / clip.w;
    vec2 suv = ndc * 0.5 + 0.5;
    if (suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < 1.0) {
      vec2 vel = texture2D(tFluidVel, suv).xy;
      float den = clamp(texture2D(tFluidDen, suv).r, 0.0, 1.0);
      pos += (uRightL * vel.x + uUpL * vel.y) * clip.w * uFlowForce * den * uInteract * hz;
    }
    vec2 d = ndc - uMouse;
    d.x *= uAspect;
    float l = length(d);
    float w = 1.0 - smoothstep(0.0, uRepelRadius, l);
    w = w * w * uMouseActive * uInteract;
    vec2 push = (d / (l + 1e-4)) * w * uRepelForce * hz;
    pos += (uRightL * (push.x / uAspect) + uUpL * push.y) * clip.w;
  }

  gl_FragColor = vec4(pos, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/* Desenho das partículas                                              */
/* ------------------------------------------------------------------ */

export const POINTS_VERT = /* glsl */ `
precision highp float;
attribute vec4 aRand;
uniform sampler2D tPos;
uniform float uTime;
uniform float uSize;
uniform float uViewH;
uniform float uVisible;
uniform float uPointScale;
uniform float uSweep;
uniform float uIntensity;
uniform vec3 uBronze;
uniform vec3 uGold;
uniform vec3 uGoldLight;
uniform vec3 uWhite;
varying vec3 vColor;

void main() {
  vec3 p = texture2D(tPos, position.xy).xyz;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.05);

  // aparição gradual (pontos acendem um a um; poucos no começo)
  float vis = smoothstep(0.0, 0.25, (uVisible * 1.3 - aRand.w) / max(aRand.w, 0.004));

  float spark = pow(aRand.z, 16.0);
  float size = uSize * mix(0.65, 1.3, aRand.y) * (1.0 + spark * 1.6) * uPointScale;
  float px = size * uViewH / dist;
  gl_PointSize = clamp(px, 1.0, 64.0);
  float energy = min(px * px, 1.0); // pontos menores que 1px perdem energia em vez de "piscar"
  // pontos grandes (perto da câmera) espalham a luz: viram bokeh suave, não discos chapados
  energy /= pow(max(px / 4.0, 1.0), 1.5);

  vec3 col = mix(uBronze, uGold, smoothstep(0.0, 0.75, aRand.x));
  col = mix(col, uGoldLight, smoothstep(0.72, 1.0, aRand.y) * 0.7);

  float tw = 0.6 + 0.4 * sin(uTime * (1.2 + aRand.y * 3.0) + aRand.x * 40.0);
  float k = uIntensity * mix(0.35, 1.0, aRand.x) + spark * 5.0 * tw * uIntensity;

  // luz dourada que percorre a estrutura
  float sd = dot(p, normalize(vec3(0.9, 0.42, 0.25))) - uSweep;
  float sweep = exp(-sd * sd * 70.0);
  col = mix(col, uWhite, sweep * 0.6);
  k *= 1.0 + sweep * 5.0;

  float nearFade = smoothstep(0.35, 1.6, dist);
  vColor = col * k * vis * energy * nearFade;
}
`;

export const POINTS_FRAG = /* glsl */ `
precision highp float;
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  vec3 n = vec3(c.x, -c.y, sqrt(1.0 - r2));
  float diff = max(dot(n, normalize(vec3(-0.35, 0.55, 0.75))), 0.0);
  float spec = pow(max(dot(n, normalize(vec3(-0.2, 0.35, 1.0))), 0.0), 18.0);
  float shade = 0.3 + 0.7 * diff + spec * 0.8;
  float soft = 1.0 - smoothstep(0.45, 1.0, r2);
  gl_FragColor = vec4(vColor * shade * soft, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/* Linhas luminosas da escultura                                       */
/* ------------------------------------------------------------------ */

export const LINES_VERT = /* glsl */ `
precision highp float;
attribute float aPart;
attribute float aT;
attribute float aL;
attribute float aAlpha;
uniform float uTime;
uniform float uTilt;
uniform float uDraw;
uniform float uLines;
uniform float uSweep;
varying float vA;
${PARTS_GLSL}
void main() {
  vec3 p = partTransform(position, aPart, uTime, uTilt);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  float drawn = smoothstep(aT - 0.015, aT, uDraw);
  float ph = fract(aL - uTime * 0.11);
  float pulse = exp(-pow(ph - 0.5, 2.0) * 140.0);
  float sd = dot(p, normalize(vec3(0.9, 0.42, 0.25))) - uSweep;
  float sweep = exp(-sd * sd * 70.0);
  vA = uLines * drawn * aAlpha * (0.55 + pulse * 1.6 + sweep * 3.0);
}
`;

export const LINES_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uColor;
varying float vA;
void main() { gl_FragColor = vec4(uColor * vA, 1.0); }
`;

/* ------------------------------------------------------------------ */
/* Bloom + composição final (tone mapping, vinheta, grão, escurecimento) */
/* ------------------------------------------------------------------ */

export const DOWNSAMPLE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTexel; // texel da origem
uniform float uThreshold;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
  c *= 0.25;
  float b = max(c.r, max(c.g, c.b));
  float k = smoothstep(uThreshold, uThreshold + 0.25, b);
  gl_FragColor = vec4(c * k, 1.0);
}
`;

export const BLUR_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uDir; // texel * direção
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.227027;
  c += texture2D(tSrc, vUv + uDir * 1.384615).rgb * 0.316216;
  c += texture2D(tSrc, vUv - uDir * 1.384615).rgb * 0.316216;
  c += texture2D(tSrc, vUv + uDir * 3.230769).rgb * 0.070270;
  c += texture2D(tSrc, vUv - uDir * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(c, 1.0);
}
`;

export const COMPOSITE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tScene;
uniform sampler2D tBloomA;
uniform sampler2D tBloomB;
uniform float uBloom;
uniform float uExposure;
uniform float uDim;
uniform float uTime;
uniform float uGrain;
uniform vec2 uRes;
uniform vec3 uBg;
varying vec2 vUv;

vec3 aces(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  vec3 hdr = texture2D(tScene, vUv).rgb;
  vec3 bl = texture2D(tBloomA, vUv).rgb * 0.9 + texture2D(tBloomB, vUv).rgb * 0.75;
  vec3 col = aces((hdr + bl * uBloom) * uExposure);
  vec2 q = vUv - 0.5;
  q.x *= uRes.x / uRes.y;
  float vig = smoothstep(1.25, 0.2, length(q));
  col *= mix(0.55, 1.0, vig);
  col *= (1.0 - uDim);
  col = pow(col, vec3(1.0 / 2.2));
  col += uBg;
  float g = hash(vUv * uRes + fract(uTime * 7.31) * 97.0) - 0.5;
  col += g * uGrain;
  gl_FragColor = vec4(col, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/* Simulação de fluido (cursor)                                        */
/* ------------------------------------------------------------------ */

export const FLUID_VERT = /* glsl */ `
uniform vec2 texelSize;
varying vec2 vUv;
varying vec2 vL;
varying vec2 vR;
varying vec2 vT;
varying vec2 vB;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const FLUID_SPLAT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec3 color;
uniform vec2 pointA;
uniform vec2 pointB;
uniform float radius;
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  return length(pa - ba * h);
}
void main() {
  vec2 p = vUv; p.x *= aspectRatio;
  vec2 a = pointA; a.x *= aspectRatio;
  vec2 b = pointB; b.x *= aspectRatio;
  float d = sdSeg(p, a, b);
  vec3 splat = exp(-d * d / radius) * color;
  vec3 base = texture2D(uTarget, vUv).xyz;
  gl_FragColor = vec4(base + splat, 1.0);
}
`;

export const FLUID_CURL = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
uniform sampler2D uVelocity;
void main() {
  float L = texture2D(uVelocity, vL).y;
  float R = texture2D(uVelocity, vR).y;
  float T = texture2D(uVelocity, vT).x;
  float B = texture2D(uVelocity, vB).x;
  gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}
`;

export const FLUID_VORTICITY = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
void main() {
  float L = texture2D(uCurl, vL).x;
  float R = texture2D(uCurl, vR).x;
  float T = texture2D(uCurl, vT).x;
  float B = texture2D(uCurl, vB).x;
  float C = texture2D(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C;
  force.y *= -1.0;
  vec2 vel = texture2D(uVelocity, vUv).xy + force * dt;
  vel = clamp(vel, vec2(-1000.0), vec2(1000.0));
  gl_FragColor = vec4(vel, 0.0, 1.0);
}
`;

export const FLUID_DIVERGENCE = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
uniform sampler2D uVelocity;
void main() {
  float L = texture2D(uVelocity, vL).x;
  float R = texture2D(uVelocity, vR).x;
  float T = texture2D(uVelocity, vT).y;
  float B = texture2D(uVelocity, vB).y;
  vec2 C = texture2D(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}
`;

export const FLUID_SCALE = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTexture;
uniform float value;
void main() { gl_FragColor = value * texture2D(uTexture, vUv); }
`;

export const FLUID_PRESSURE = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float L = texture2D(uPressure, vL).x;
  float R = texture2D(uPressure, vR).x;
  float T = texture2D(uPressure, vT).x;
  float B = texture2D(uPressure, vB).x;
  float div = texture2D(uDivergence, vUv).x;
  gl_FragColor = vec4((L + R + B + T - div) * 0.25, 0.0, 0.0, 1.0);
}
`;

export const FLUID_GRADIENT = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float L = texture2D(uPressure, vL).x;
  float R = texture2D(uPressure, vR).x;
  float T = texture2D(uPressure, vT).x;
  float B = texture2D(uPressure, vB).x;
  vec2 vel = texture2D(uVelocity, vUv).xy;
  vel.xy -= vec2(R - L, T - B);
  gl_FragColor = vec4(vel, 0.0, 1.0);
}
`;

export const FLUID_ADVECT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform float dt;
uniform float dissipation;
void main() {
  vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
  gl_FragColor = dissipation * texture2D(uSource, coord);
}
`;
