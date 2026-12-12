import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { env } from './env.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
gsap.defaults({ ease: 'expo.out', duration: 1.2 });

let lenis = null;
const raf = (t) => lenis && lenis.raf(t * 1000);

/** Scroll suave sincronizado com o ScrollTrigger (desligado em prefers-reduced-motion). */
export function initScroll() {
  if (lenis || env.reduced) return lenis;
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, touchMultiplier: 1.3 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function destroyScroll() {
  if (!lenis) return;
  gsap.ticker.remove(raf);
  lenis.destroy();
  lenis = null;
}

export const getLenis = () => lenis;

const easeInOutExpo = (t) =>
  t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;

/** Rola até uma âncora (#id) ou elemento, com a mesma curva em todo o site. */
export function scrollToTarget(target, { offset = 0, immediate = false } = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: 1.8, easing: easeInOutExpo, immediate, force: true });
  } else {
    const y = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: y, behavior: env.reduced || immediate ? 'auto' : 'smooth' });
  }
}

let locks = 0;
/** Trava o scroll (intro, menu, diálogos). Chamadas são contadas. */
export function lockScroll(lock) {
  locks = Math.max(0, locks + (lock ? 1 : -1));
  const on = locks > 0;
  document.documentElement.classList.toggle('is-locked', on);
  if (lenis) (on ? lenis.stop() : lenis.start());
}

export { gsap, ScrollTrigger, SplitText };
