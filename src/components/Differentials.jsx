import { useRef } from 'react';
import { gsap } from '../lib/scroll.js';
import { useAnim } from '../lib/anim.js';
import { env } from '../lib/env.js';
import { site } from '../content/site.js';
import SectionLabel from './SectionLabel.jsx';
import './Differentials.css';

/*
 * Composição assimétrica: título preso à esquerda, itens em zigue-zague à direita.
 * Entrada com profundidade: cada item vem "de perto da câmera" (escala, desfoque) e assenta.
 */
export default function Differentials() {
  const ref = useRef(null);
  const { differentials: d } = site;

  useAnim(ref, () => {
    const el = ref.current;
    const titleLines = el.querySelectorAll('.diff__title .mask > span');
    const items = el.querySelectorAll('.diff__item');

    if (env.reduced) {
      gsap.set(titleLines, { y: 0, yPercent: 0 });
      gsap.set(el.querySelectorAll('[data-fade]'), { autoAlpha: 1 });
      return;
    }

    gsap.set(titleLines, { y: 0, yPercent: 112 });
    gsap
      .timeline({ scrollTrigger: { trigger: el, start: 'top 60%', once: true } })
      .fromTo(el.querySelector('.section-label'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0)
      .fromTo(el.querySelector('.section-label__line'), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0)
      .fromTo(
        el.querySelector('.diff__head'),
        { scale: 1.06, filter: 'blur(8px)' },
        { scale: 1, filter: 'blur(0px)', duration: 1.8, ease: 'expo.out', clearProps: 'filter' },
        0,
      )
      .to(titleLines, { yPercent: 0, duration: 1.6, stagger: 0.12 }, 0.1);

    items.forEach((item) => {
      gsap.fromTo(
        item,
        { autoAlpha: 0, scale: 1.12, y: 60, filter: 'blur(10px)' },
        {
          autoAlpha: 1,
          scale: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 1.6,
          ease: 'expo.out',
          clearProps: 'filter',
          scrollTrigger: { trigger: item, start: 'top 88%', once: true },
        },
      );
      gsap.fromTo(
        item.querySelector('.diff__rule'),
        { scaleX: 0 },
        { scaleX: 1, duration: 1.4, ease: 'expo.inOut', delay: 0.15, scrollTrigger: { trigger: item, start: 'top 88%', once: true } },
      );
    });
  });

  return (
    <section id="diferenciais" ref={ref} className="diff section" aria-labelledby="diff-title">
      <div className="diff__head">
        <SectionLabel index="05" label={d.label} />
        <h2 id="diff-title" className="diff__title display" data-mask-title>
          <span className="mask">
            <span>{d.title[0]}</span>
          </span>
          <span className="mask">
            <span>
              <em>{d.title[1]}</em>
            </span>
          </span>
        </h2>
      </div>

      <ol className="diff__list">
        {d.items.map((it, i) => (
          <li key={it.title} className="diff__item" data-fade>
            <span className="diff__rule" aria-hidden="true" />
            <span className="diff__num mono">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="diff__name">{it.title}</h3>
            <p className="diff__text">{it.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
