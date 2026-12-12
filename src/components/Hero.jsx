import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/scroll.js';
import { useAnim, magnetic } from '../lib/anim.js';
import { env } from '../lib/env.js';
import { on } from '../lib/bus.js';
import { scrollToTarget } from '../lib/scroll.js';
import { site } from '../content/site.js';
import { Arrow } from './Icons.jsx';
import './Hero.css';

/*
 * Herói interativo: a poeira se reorganiza na escultura (balança) à direita enquanto
 * o texto entra à esquerda. O canvas fixo atrás desenha a escultura; aqui só há o texto.
 */
export default function Hero() {
  const ref = useRef(null);
  const ctaRef = useRef(null);
  const { hero } = site;
  // a dica do cursor só faz sentido com a cena 3D interativa (mouse, WebGL, sem movimento reduzido)
  const [interactive, setInteractive] = useState(!env.coarse && !env.reduced && env.webgl);
  useEffect(() => on('scene:status', (s) => s === 'failed' && setInteractive(false)), []);

  useAnim(ref, () => {
    const el = ref.current;
    const lines = el.querySelectorAll('.hero__title .mask > span');
    if (env.reduced) {
      gsap.set(lines, { y: 0, yPercent: 0 });
      gsap.set(el.querySelectorAll('[data-fade]'), { autoAlpha: 1 });
      return;
    }
    gsap.set(lines, { y: 0, yPercent: 112 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 58%', once: true } });
    tl.fromTo(el.querySelector('.hero__eyebrow-line'), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0)
      .fromTo(el.querySelector('.hero__eyebrow'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0.1)
      .to(lines, { yPercent: 0, duration: 1.5, stagger: 0.12, ease: 'expo.out' }, 0.2)
      .fromTo(el.querySelectorAll('.hero__text, .hero__cta'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.12 }, 0.6)
      .fromTo(el.querySelectorAll('.hero__figure [data-fade]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4, stagger: 0.2 }, 0.9);

    // saída: o texto recua levemente enquanto a câmera mergulha nas partículas
    gsap.to(el.querySelector('.hero__content'), {
      yPercent: -10,
      autoAlpha: 0.0,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'bottom 85%', end: 'bottom 25%', scrub: true },
    });
    gsap.to(el.querySelector('.hero__figure'), {
      autoAlpha: 0,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'bottom 90%', end: 'bottom 55%', scrub: true },
    });
  });

  useEffect(() => magnetic(ctaRef.current, 0.22), []);

  return (
    <section id="estrategia" ref={ref} className="hero section" aria-labelledby="hero-title">
      <div className="hero__content">
        <p className="hero__eyebrow mono" data-fade>
          <span className="hero__eyebrow-line" aria-hidden="true" />
          {hero.eyebrow}
        </p>
        <h2 id="hero-title" className="hero__title display" data-mask-title>
          <span className="mask">
            <span>{hero.title[0]}</span>
          </span>
          <span className="mask">
            <span>
              <em>{hero.title[1]}</em>
            </span>
          </span>
        </h2>
        <p className="hero__text lead" data-fade>
          {hero.text}
        </p>
        <a
          ref={ctaRef}
          href={hero.cta.href}
          className="btn btn--solid hero__cta"
          data-fade
          onClick={(e) => {
            e.preventDefault();
            scrollToTarget(hero.cta.href);
          }}
        >
          {hero.cta.label} <Arrow />
        </a>
      </div>

      <div className="hero__figure" aria-hidden="true">
        <span className="hero__caption mono" data-fade>
          {hero.caption}
        </span>
        {interactive && (
          <span className="hero__hint mono" data-fade>
            <span className="hero__hint-dot" />
            {hero.hint}
          </span>
        )}
      </div>
    </section>
  );
}
