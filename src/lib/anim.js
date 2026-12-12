import { useLayoutEffect } from 'react';
import { gsap, SplitText } from './scroll.js';
import { env } from './env.js';

export const fontsReady =
  document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();

/**
 * Executa animações GSAP dentro de um contexto ligado ao componente,
 * depois que as fontes carregaram (SplitText e ScrollTrigger medem o texto).
 * Tudo é revertido ao desmontar.
 */
export function useAnim(scope, setup, deps = []) {
  useLayoutEffect(() => {
    let alive = true;
    const ctx = gsap.context(() => {}, scope);
    fontsReady.then(() => {
      if (alive) ctx.add(() => setup(ctx));
    });
    return () => {
      alive = false;
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Divide o texto em linhas mascaradas e revela ao entrar na tela (re-divide em resize). */
export function revealLines(el, { trigger = el, start = 'top 82%', delay = 0, stagger = 0.085, duration = 1.25 } = {}) {
  if (!el) return null;
  if (env.reduced) {
    gsap.set(el, { visibility: 'visible' });
    return null;
  }
  return SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line',
    autoSplit: true,
    onSplit(self) {
      gsap.set(el, { visibility: 'visible' });
      return gsap.from(self.lines, {
        yPercent: 112,
        duration,
        stagger,
        delay,
        ease: 'expo.out',
        scrollTrigger: { trigger, start, once: true },
      });
    },
  });
}

/** Entrada simples (opacidade + deslocamento) ao entrar na tela. */
export function revealFade(targets, { trigger, start = 'top 85%', y = 28, delay = 0, stagger = 0.08, duration = 1.1 } = {}) {
  if (env.reduced) {
    gsap.set(targets, { autoAlpha: 1 });
    return null;
  }
  return gsap.fromTo(
    targets,
    { autoAlpha: 0, y },
    {
      autoAlpha: 1,
      y: 0,
      duration,
      delay,
      stagger,
      ease: 'expo.out',
      scrollTrigger: { trigger: trigger || targets, start, once: true },
    },
  );
}

/** Botões magnéticos (só com mouse e sem redução de movimento). */
export function magnetic(el, strength = 0.28) {
  if (!el || env.reduced || env.coarse) return () => {};
  const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
  const move = (e) => {
    const r = el.getBoundingClientRect();
    xTo((e.clientX - r.left - r.width / 2) * strength);
    yTo((e.clientY - r.top - r.height / 2) * strength);
  };
  const leave = () => {
    xTo(0);
    yTo(0);
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);
  return () => {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerleave', leave);
  };
}
