/*
 * Escultura: uma balança da justiça estilizada, descrita como superfícies amostradas.
 * Cada partícula recebe um ponto "home" na escultura (xyz) e o número da parte (w),
 * que o shader usa para inclinar o travessão e os pratos e girar o anel orbital.
 *
 * Partes: 0 estática | 1 travessão | 2 prato esquerdo | 3 prato direito | 4 anel orbital | 5 aura
 * Unidades locais: a escultura ocupa y de -0.95 a 0.8 e x de -0.92 a 0.92.
 */

const PIVOT_Y = 0.55;
const ARM = 0.68;
const PAN_CY = 0.3; // centro da esfera que gera o prato
const PAN_R = 0.3;
const PAN_RIM_Y = 0.1;
const PAN_RIM_R = Math.sqrt(PAN_R * PAN_R - (PAN_CY - PAN_RIM_Y) ** 2); // ~0.2236
const HOOK_Y = 0.5;
const RING_C = [0, 0.02, 0];
const RING_N = normalize([0.17, 0.97, 0.17]);
const RING_R = 1.08;

function normalize(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

// PRNG determinístico (mulberry32): a escultura é sempre a mesma.
export function rng(seed = 1337) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r) {
  let u = 0;
  let v = 0;
  while (u === 0) u = r();
  while (v === 0) v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// base ortonormal do anel
const RING_U = normalize(cross(RING_N, [0, 0, 1]));
const RING_V = cross(RING_N, RING_U);

/* ---------- amostradores (devolvem [x, y, z]) ---------- */

const samplers = {
  cylinderY(r, x, z, y0, y1, rad, jitter = 0.004) {
    const a = r() * Math.PI * 2;
    const y = y0 + r() * (y1 - y0);
    const rr = rad + gauss(r) * jitter;
    return [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr];
  },
  coneY(r, y0, y1, r0, r1, jitter = 0.004) {
    const t = r();
    const a = r() * Math.PI * 2;
    const rr = r0 + (r1 - r0) * t + gauss(r) * jitter;
    return [Math.cos(a) * rr, y0 + (y1 - y0) * t, Math.sin(a) * rr];
  },
  discY(r, y, rIn, rOut, jitter = 0.004) {
    // amostragem uniforme em área de um anel
    const rr = Math.sqrt(rIn * rIn + r() * (rOut * rOut - rIn * rIn));
    const a = r() * Math.PI * 2;
    return [Math.cos(a) * rr, y + gauss(r) * jitter, Math.sin(a) * rr];
  },
  sphere(r, c, rad, jitter = 0.003) {
    const u = r() * 2 - 1;
    const a = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const rr = rad + gauss(r) * jitter;
    return [c[0] + s * Math.cos(a) * rr, c[1] + u * rr, c[2] + s * Math.sin(a) * rr];
  },
  segment(r, a, b, rad = 0.004) {
    const t = r();
    return [
      a[0] + (b[0] - a[0]) * t + gauss(r) * rad,
      a[1] + (b[1] - a[1]) * t + gauss(r) * rad,
      a[2] + (b[2] - a[2]) * t + gauss(r) * rad,
    ];
  },
  beam(r) {
    const x = (r() * 2 - 1) * 0.7;
    const rad = 0.02 - 0.009 * Math.abs(x / 0.7);
    const a = r() * Math.PI * 2;
    return [x, PIVOT_Y + Math.cos(a) * rad, Math.sin(a) * rad];
  },
  pan(r, side) {
    // calota esférica uniforme em área (fundo da esfera até a borda)
    const cosMax = (PAN_CY - PAN_RIM_Y) / PAN_R;
    const ct = 1 - r() * (1 - cosMax);
    const st = Math.sqrt(1 - ct * ct);
    const a = r() * Math.PI * 2;
    const rr = PAN_R + (r() < 0.5 ? -0.006 : 0.006) + gauss(r) * 0.003;
    return [side * ARM + st * Math.cos(a) * rr, PAN_CY - ct * rr, st * Math.sin(a) * rr];
  },
  torusY(r, cx, y, R, tube) {
    const a = r() * Math.PI * 2;
    const b = r() * Math.PI * 2;
    const rr = R + Math.cos(b) * tube;
    return [cx + Math.cos(a) * rr, y + Math.sin(b) * tube, Math.sin(a) * rr];
  },
  ring(r) {
    const a = r() * Math.PI * 2;
    const spread = r() < 0.85 ? 0.012 : 0.05;
    const rr = RING_R + gauss(r) * spread;
    const h = gauss(r) * spread * 0.6;
    return [
      RING_C[0] + (RING_U[0] * Math.cos(a) + RING_V[0] * Math.sin(a)) * rr + RING_N[0] * h,
      RING_C[1] + (RING_U[1] * Math.cos(a) + RING_V[1] * Math.sin(a)) * rr + RING_N[1] * h,
      RING_C[2] + (RING_U[2] * Math.cos(a) + RING_V[2] * Math.sin(a)) * rr + RING_N[2] * h,
    ];
  },
  aura(r) {
    const a = r() * Math.PI * 2;
    const rr = 0.18 + Math.abs(gauss(r)) * 0.5;
    const y = -0.95 + r() * 1.85;
    return [Math.cos(a) * rr, y, Math.sin(a) * rr];
  },
};

function chainEnds(side) {
  const sx = side * ARM;
  const hook = [sx, HOOK_Y, 0];
  return [90, 210, 330].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return [hook, [sx + Math.cos(a) * PAN_RIM_R, PAN_RIM_Y, Math.sin(a) * PAN_RIM_R]];
  });
}

/* ---------- distribuição de partículas por parte ---------- */

function buildRecipe() {
  const S = samplers;
  const list = [
    // pratos
    { w: 0.12, part: 2, f: (r) => S.pan(r, -1) },
    { w: 0.12, part: 3, f: (r) => S.pan(r, 1) },
    { w: 0.016, part: 2, f: (r) => S.torusY(r, -ARM, PAN_RIM_Y, PAN_RIM_R, 0.007) },
    { w: 0.016, part: 3, f: (r) => S.torusY(r, ARM, PAN_RIM_Y, PAN_RIM_R, 0.007) },
    // ganchos
    { w: 0.004, part: 2, f: (r) => S.segment(r, [-ARM, PIVOT_Y, 0], [-ARM, HOOK_Y, 0], 0.004) },
    { w: 0.004, part: 3, f: (r) => S.segment(r, [ARM, PIVOT_Y, 0], [ARM, HOOK_Y, 0], 0.004) },
    // travessão
    { w: 0.085, part: 1, f: (r) => S.beam(r) },
    { w: 0.006, part: 1, f: (r) => S.sphere(r, [-0.7, PIVOT_Y, 0], 0.022) },
    { w: 0.006, part: 1, f: (r) => S.sphere(r, [0.7, PIVOT_Y, 0], 0.022) },
    // eixo, ponteira e coluna
    { w: 0.012, part: 0, f: (r) => S.sphere(r, [0, PIVOT_Y, 0], 0.04) },
    { w: 0.006, part: 0, f: (r) => S.segment(r, [0, 0.59, 0], [0, 0.745, 0], 0.003) },
    { w: 0.01, part: 0, f: (r) => S.sphere(r, [0, 0.775, 0], 0.03) },
    { w: 0.065, part: 0, f: (r) => S.cylinderY(r, 0, 0, -0.7, 0.53, 0.024, 0.003) },
    { w: 0.008, part: 0, f: (r) => S.torusY(r, 0, -0.62, 0.042, 0.008) },
    // base
    { w: 0.02, part: 0, f: (r) => S.coneY(r, -0.8, -0.7, 0.075, 0.03) },
    { w: 0.022, part: 0, f: (r) => S.discY(r, -0.8, 0.075, 0.2) },
    { w: 0.02, part: 0, f: (r) => S.cylinderY(r, 0, 0, -0.87, -0.8, 0.2, 0.003) },
    { w: 0.045, part: 0, f: (r) => S.discY(r, -0.87, 0.2, 0.33) },
    { w: 0.035, part: 0, f: (r) => S.cylinderY(r, 0, 0, -0.95, -0.87, 0.33, 0.003) },
    // anel orbital e aura
    { w: 0.083, part: 4, f: (r) => S.ring(r) },
    { w: 0.08, part: 5, f: (r) => S.aura(r) },
  ];
  // correntes (3 por prato)
  for (const side of [-1, 1]) {
    for (const [a, b] of chainEnds(side)) {
      list.push({ w: 0.014, part: side < 0 ? 2 : 3, f: (r) => S.segment(r, a, b, 0.0035) });
    }
  }
  return list;
}

/**
 * Gera as texturas de dados da simulação.
 * @param {number} size lado da textura (count = size * size)
 */
export function buildParticleData(size, seed = 2024) {
  const count = size * size;
  const r = rng(seed);
  const recipe = buildRecipe();
  const total = recipe.reduce((s, it) => s + it.w, 0);

  // 1) pontos "home" em ordem de receita
  const homes = new Float32Array(count * 4);
  let i = 0;
  recipe.forEach((it, k) => {
    const n = k === recipe.length - 1 ? count - i : Math.round((it.w / total) * count);
    for (let j = 0; j < n && i < count; j++, i++) {
      const p = it.f(r);
      homes.set([p[0], p[1], p[2], it.part], i * 4);
    }
  });
  while (i < count) {
    const p = samplers.aura(r);
    homes.set([p[0], p[1], p[2], 5], i * 4);
    i++;
  }

  // 2) embaralha (qualquer prefixo vira uma amostra uniforme: permite desenhar menos pontos)
  for (let a = count - 1; a > 0; a--) {
    const b = Math.floor(r() * (a + 1));
    for (let c = 0; c < 4; c++) {
      const t = homes[a * 4 + c];
      homes[a * 4 + c] = homes[b * 4 + c];
      homes[b * 4 + c] = t;
    }
  }

  // 3) campo de poeira (preenche a tela) e posição inicial (um núcleo no centro)
  const dust = new Float32Array(count * 4);
  const start = new Float32Array(count * 4);
  const rand = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    const x = (r() * 2 - 1) * 3.7;
    const y = (r() + r() - 1) * 2.5;
    const z = -2.6 + r() * 4.2;
    dust.set([x, y, z, 1], k * 4);
    // núcleo inicial: uma pequena nuvem no centro (densa no meio, rarefeita nas bordas)
    const sr = 0.04 + Math.pow(r(), 2.2) * 0.32;
    const su = r() * 2 - 1;
    const sa = r() * Math.PI * 2;
    const ss = Math.sqrt(1 - su * su);
    start.set([ss * Math.cos(sa) * sr, su * sr, ss * Math.sin(sa) * sr, 1], k * 4);
    rand.set([r(), r(), r(), r()], k * 4);
  }

  return { size, count, homes, dust, start, rand };
}

/* ---------- linhas luminosas ---------- */

/**
 * Segmentos de linha (LineSegments) com atributos:
 * aPart (parte animada), aT (ordem de desenho 0..1), aL (posição ao longo da linha, para o pulso de luz),
 * aAlpha (intensidade).
 */
export function buildLineData() {
  const pos = [];
  const part = [];
  const tArr = [];
  const lArr = [];
  const alpha = [];
  let seed = 0.13;

  function polyline(points, p, t0, t1, a) {
    const n = points.length - 1;
    seed = (seed + 0.37) % 1;
    for (let k = 0; k < n; k++) {
      const u0 = k / n;
      const u1 = (k + 1) / n;
      pos.push(...points[k], ...points[k + 1]);
      part.push(p, p);
      tArr.push(t0 + (t1 - t0) * u0, t0 + (t1 - t0) * u1);
      lArr.push(u0 + seed, u1 + seed);
      alpha.push(a, a);
    }
  }
  function line(a, b, p, t0, t1, al, steps = 24) {
    const pts = [];
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
    }
    polyline(pts, p, t0, t1, al);
  }
  function circleY(cx, y, R, p, t0, t1, al, steps = 72) {
    const pts = [];
    for (let k = 0; k <= steps; k++) {
      const a = (k / steps) * Math.PI * 2 + Math.PI / 2;
      pts.push([cx + Math.cos(a) * R, y, Math.sin(a) * R]);
    }
    polyline(pts, p, t0, t1, al);
  }

  // eixo de construção e linha de chão (bem sutis)
  line([0, -1.3, 0], [0, 1.08, 0], 0, 0.0, 0.22, 0.13, 40);
  line([-1.45, -0.95, 0], [1.45, -0.95, 0], 0, 0.04, 0.24, 0.14, 40);
  // coluna
  line([0, -0.95, 0], [0, 0.79, 0], 0, 0.02, 0.26, 0.45, 40);
  // base
  circleY(0, -0.87, 0.33, 0, 0.1, 0.3, 0.32);
  circleY(0, -0.8, 0.2, 0, 0.14, 0.32, 0.28);
  // travessão: do centro para as pontas
  line([0, PIVOT_Y, 0], [-0.7, PIVOT_Y, 0], 1, 0.26, 0.44, 0.7, 24);
  line([0, PIVOT_Y, 0], [0.7, PIVOT_Y, 0], 1, 0.26, 0.44, 0.7, 24);
  // ganchos e correntes
  for (const side of [-1, 1]) {
    const p = side < 0 ? 2 : 3;
    line([side * ARM, PIVOT_Y, 0], [side * ARM, HOOK_Y, 0], p, 0.43, 0.46, 0.6, 4);
    for (const [a, b] of chainEnds(side)) line(a, b, p, 0.46, 0.64, 0.55, 20);
    circleY(side * ARM, PAN_RIM_Y, PAN_RIM_R, p, 0.62, 0.8, 0.6);
  }
  // anel orbital
  const ring = [];
  for (let k = 0; k <= 180; k++) {
    const a = (k / 180) * Math.PI * 2;
    ring.push([
      RING_C[0] + (RING_U[0] * Math.cos(a) + RING_V[0] * Math.sin(a)) * RING_R,
      RING_C[1] + (RING_U[1] * Math.cos(a) + RING_V[1] * Math.sin(a)) * RING_R,
      RING_C[2] + (RING_U[2] * Math.cos(a) + RING_V[2] * Math.sin(a)) * RING_R,
    ]);
  }
  polyline(ring, 4, 0.55, 1.0, 0.16);

  return {
    position: new Float32Array(pos),
    aPart: new Float32Array(part),
    aT: new Float32Array(tArr),
    aL: new Float32Array(lArr),
    aAlpha: new Float32Array(alpha),
  };
}

export const SHAPE = { PIVOT_Y, ARM, center: [0, -0.08, 0] };
