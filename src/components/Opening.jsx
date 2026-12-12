import { useEffect, useRef } from 'react';
import { gsap } from '../lib/scroll.js';
import { useAnim, magnetic } from '../lib/anim.js';
import { on } from '../lib/bus.js';
import { env } from '../lib/env.js';
import { scrollToTarget } from '../lib/scroll.js';
import { site } from '../content/site.js';
import { Arrow } from './Icons.jsx';
import './Opening.css';

/* Primeira tela depois da intro: o título surge por máscara sobre a poeira dourada. */
export default function Opening() {
  const ref = useRef(null);
  const primaryRef = useRef(null);
  const secondaryRef = useRef(null);
  const { opening, firm } = site;

  useAnim(ref, () => {
    const el = ref.current;
    const lines = el.querySelectorAll('.opening__title .mask > span');
    const fades = el.querySelectorAll('[data-fade]');

    if (!env.reduced) {
      gsap.set(lines, { y: 0, yPercent: 112 });
      gsap.set(fades, { autoAlpha: 0, y: 22 });
    }

    const off = on('intro:reveal', () => {
      if (env.reduced) {
        gsap.set(fades, { autoAlpha: 1, y: 0 });
        return;
      }
      gsap
        .timeline()
        .to(lines, { yPercent: 0, duration: 1.6, stagger: 0.13, ease: 'expo.out' }, 0)
        .to(fades, { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.1, ease: 'expo.out' }, 0.45);
    });

    // ao rolar, o título sobe e se apaga, abrindo espaço para a escultura se formar
    if (!env.reduced) {
      gsap.to(el.querySelector('.opening__inner'), {
        yPercent: -22,
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom 35%', scrub: true },
      });
      gsap.to(el.querySelector('.opening__foot'), {
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: '25% top', scrub: true },
      });
    }
    return off;
  });

  useEffect(() => {
    const a = magnetic(primaryRef.current, 0.2);
    const b = magnetic(secondaryRef.current, 0.2);
    return () => {
      a();
      b();
    };
  }, []);

  const go = (e, href) => {
    e.preventDefault();
    scrollToTarget(href);
  };

  return (
    <section id="inicio" ref={ref} className="opening section" aria-labelledby="opening-title">
      <div className="opening__inner">
        <p className="opening__eyebrow mono" data-fade>
          <span className="opening__dot" aria-hidden="true" />
          {firm.descriptor}
        </p>
        <h1 id="opening-title" className="opening__title display" data-mask-title>
          {opening.title.map(([plain, accent]) => (
            <span className="mask" key={accent}>
              <span>
                {plain} <em>{accent}</em>
              </span>
            </span>
          ))}
        </h1>
        <p className="opening__sub lead" data-fade>
          {opening.subtitle}
        </p>
        <div className="opening__ctas" data-fade>
          <a ref={primaryRef} className="btn btn--solid" href={opening.primary.href} onClick={(e) => go(e, opening.primary.href)}>
            {opening.primary.label} <Arrow />
          </a>
          <a ref={secondaryRef} className="btn" href={opening.secondary.href} onClick={(e) => go(e, opening.secondary.href)}>
            {opening.secondary.label} <Arrow />
          </a>
        </div>
      </div>
      <div className="opening__foot" data-fade aria-hidden="true">
        <span className="mono">Role para explorar</span>
        <span className="opening__cue" />
      </div>
    </section>
  );
}
