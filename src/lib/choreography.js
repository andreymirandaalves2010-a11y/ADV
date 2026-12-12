/*
 * Coreografia da cena 3D ligada ao scroll.
 * Cada seção tem um "estado" da cena; entre âncoras medidas no DOM, os estados são
 * interpolados (smoothstep). A posição do scroll é a fonte da verdade e a Experience
 * amortece o resultado, então não há saltos nem conflito entre animações.
 */
import { DEFAULT_STATE, sceneStore } from './sceneStore.js';
import { ScrollTrigger } from './scroll.js';

const base = { ...DEFAULT_STATE };

/* ---------------- estados (tela horizontal) ---------------- */
const L = {};
L.open = {
  ...base,
  visible: 1,
  intensity: 0.95,
  form: 0,
  dust: 1,
  dissolve: 0,
  draw: 1,
  lines: 0,
  pointScale: 0.9,
  camZ: 8,
  gS: 1.2,
  interact: 1,
};
L.hero = {
  ...L.open,
  intensity: 1,
  form: 1,
  dissolve: 0.13,
  lines: 1,
  autoSweep: 1,
  pointScale: 1,
  camZ: 6.5,
  gX: 1.4,
  gY: -0.02,
  gS: 1.24,
  gRotY: 0.22,
  gRotX: 0.17,
  spin: 1,
};
// Herói → Escritório: a câmera mergulha nas partículas, que se expandem; a tela escurece
L.dolly = {
  ...L.hero,
  camZ: 3.4,
  camX: 0.95,
  lookX: 1.25,
  expand: 0.75,
  form: 0.55,
  dissolve: 0.35,
  pointScale: 1.5,
  intensity: 1.15,
  lines: 0.1,
  autoSweep: 0,
  dim: 0.42,
};
L.about = {
  ...L.open,
  form: 0,
  dust: 1,
  dustSpread: 1.45,
  camZ: 5.4,
  pointScale: 1.15,
  intensity: 0.9,
  interact: 0.6,
  dim: 0.9,
};
L.areas = { ...L.about, dim: 0.965, interact: 0.3 };
// Áreas → Diferenciais: pequeno movimento lateral da câmera
L.diff = { ...L.about, dim: 0.84, camX: 1.3, lookX: 0.8, interact: 0.6 };
L.diff2 = { ...L.diff, camX: 2.2, lookX: 1.4, dim: 0.8 };
// Diferenciais → Contato: o fundo escurece e as partículas voltam, discretas
L.contactIn = { ...L.diff2, dim: 0.97, camX: 0, lookX: 0 };
L.contact = {
  ...L.open,
  dustSpread: 1.1,
  intensity: 0.75,
  pointScale: 0.9,
  camZ: 7.2,
  dim: 0.42,
  interact: 1,
};

/* ---------------- ajustes para tela vertical (celular) ---------------- */
const P = {};
for (const k of Object.keys(L)) P[k] = { ...L[k] };
Object.assign(P.open, { camZ: 9 });
Object.assign(P.hero, { gX: 0, gY: 0.88, gS: 0.9, camZ: 8.2, gRotY: 0.25 });
Object.assign(P.dolly, { gX: 0, gY: 0.88, gS: 0.9, camZ: 4.6, camX: 0.2, lookX: 0.3 });
Object.assign(P.about, { camZ: 7 });
Object.assign(P.areas, { camZ: 7 });
Object.assign(P.diff, { camZ: 7, camX: 0.7, lookX: 0.4 });
Object.assign(P.diff2, { camZ: 7, camX: 1.1, lookX: 0.6 });
Object.assign(P.contactIn, { camZ: 7 });
Object.assign(P.contact, { camZ: 8.6 });

export const presets = () => (sceneStore.portrait ? P : L);

/** Estado em que a introdução termina (igual ao topo da página). */
export const openingState = () => ({ ...presets().open });

/* ---------------- quadros-chave medidos no DOM ---------------- */

const KEYS = Object.keys(DEFAULT_STATE);
const smooth = (t) => t * t * (3 - 2 * t);

export function createChoreography() {
  let frames = [];
  let portraitAtMeasure = sceneStore.portrait;

  function measure() {
    const vh = window.innerHeight;
    const top = (sel) => {
      const el = document.querySelector(sel);
      return el ? el.getBoundingClientRect().top + window.scrollY : 0;
    };
    const S = presets();
    portraitAtMeasure = sceneStore.portrait;
    const hero = top('#estrategia');
    const about = top('#escritorio');
    const areas = top('#atuacao');
    const diff = top('#diferenciais');
    const contact = top('#contato');
    const max = Math.max(document.documentElement.scrollHeight - vh, contact + 1);

    const list = [
      [0, S.open],
      [hero, S.hero],
      [hero + vh * 0.3, S.hero],
      [about - vh * 0.3, S.dolly],
      [about + vh * 0.12, S.about],
      [areas - vh * 0.55, S.about],
      [areas + vh * 0.05, S.areas],
      [diff - vh * 0.55, S.areas],
      [diff + vh * 0.25, S.diff],
      [contact - vh * 0.9, S.diff2],
      [contact - vh * 0.45, S.contactIn],
      [contact + vh * 0.05, S.contact],
      [max, S.contact],
    ];
    // garante ordem estritamente crescente mesmo em telas pequenas
    frames = [];
    let last = -Infinity;
    for (const [y, st] of list) {
      const yy = Math.max(y, last + 1);
      frames.push({ y: yy, st });
      last = yy;
    }
  }

  function compute() {
    if (!frames.length || portraitAtMeasure !== sceneStore.portrait) measure();
    const y = window.scrollY;
    const out = sceneStore.target;
    let i = 0;
    while (i < frames.length - 2 && y > frames[i + 1].y) i++;
    const a = frames[i];
    const b = frames[i + 1] || a;
    const t = b.y === a.y ? 1 : smooth(Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y))));
    for (const k of KEYS) out[k] = a.st[k] + (b.st[k] - a.st[k]) * t;
  }

  const onRefresh = () => measure();
  ScrollTrigger.addEventListener('refresh', onRefresh);
  measure();

  return {
    compute,
    measure,
    destroy() {
      ScrollTrigger.removeEventListener('refresh', onRefresh);
    },
  };
}
