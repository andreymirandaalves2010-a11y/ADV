import { useRef } from 'react';
import { gsap, ScrollTrigger } from '../lib/scroll.js';
import { useAnim, revealLines } from '../lib/anim.js';
import { env } from '../lib/env.js';
import { site } from '../content/site.js';
import SectionLabel from './SectionLabel.jsx';
import './About.css';

/* Composição gráfica usada enquanto não há foto real do escritório (colunas caneladas sob luz quente). */
function ArtComposition() {
  return (
    <div className="about__art" aria-hidden="true">
      <span className="about__art-light" />
      <span className="about__art-cols" />
      <span className="about__art-shade" />
      <span className="about__art-grain" />
    </div>
  );
}

function Stats({ items }) {
  return (
    <dl className="about__stats">
      {items.map((s) => (
        <div className="about__stat" key={s.label}>
          <dt className="mono">{s.label}</dt>
          <dd>
            <span data-count={s.value}>{env.reduced ? s.value : 0}</span>
            {s.suffix}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function About() {
  const ref = useRef(null);
  const { about } = site;

  useAnim(ref, () => {
    const el = ref.current;
    const lines = el.querySelectorAll('.about__title .mask > span');
    const media = el.querySelector('.about__frame');
    const inner = el.querySelector('.about__inner');

    if (env.reduced) {
      gsap.set(lines, { y: 0, yPercent: 0 });
      gsap.set(el.querySelectorAll('[data-fade], [data-split]'), { autoAlpha: 1 });
      return;
    }

    // conteúdo surge por máscara depois da transição escura
    gsap.set(lines, { y: 0, yPercent: 112 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 62%', once: true } });
    tl.fromTo(el.querySelector('.about__head .section-label'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0)
      .fromTo(el.querySelector('.about__head .section-label__line'), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0)
      .to(lines, { yPercent: 0, duration: 1.6, stagger: 0.14, ease: 'expo.out' }, 0.15);

    revealLines(el.querySelector('.about__text p'), { start: 'top 85%' });

    // imagem: revelação por clip-path + parallax
    gsap.fromTo(media, { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 1.6,
      ease: 'expo.inOut',
      scrollTrigger: { trigger: media, start: 'top 82%', once: true },
    });
    gsap.fromTo(inner, { scale: 1.3 }, { scale: 1.08, duration: 2.2, ease: 'expo.out', scrollTrigger: { trigger: media, start: 'top 82%', once: true } });
    gsap.fromTo(inner, { yPercent: -7 }, {
      yPercent: 7,
      ease: 'none',
      scrollTrigger: { trigger: media, start: 'top bottom', end: 'bottom top', scrub: true },
    });

    gsap.fromTo(el.querySelectorAll('.about__rule, .about__media figcaption'), { autoAlpha: 0, scaleX: 0.4 }, {
      autoAlpha: 1,
      scaleX: 1,
      duration: 1.2,
      stagger: 0.15,
      scrollTrigger: { trigger: el.querySelector('.about__body'), start: 'top 75%', once: true },
    });

    // ornamento § com deslocamento lento
    gsap.fromTo(el.querySelector('.about__glyph'), { yPercent: 18, autoAlpha: 0 }, {
      yPercent: -18,
      autoAlpha: 1,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
    });

    // números (só aparecem quando houver dados reais em site.about.stats)
    el.querySelectorAll('[data-count]').forEach((n) => {
      const end = Number(n.dataset.count) || 0;
      const o = { v: 0 };
      ScrollTrigger.create({
        trigger: n,
        start: 'top 88%',
        once: true,
        onEnter: () =>
          gsap.to(o, { v: end, duration: 2, ease: 'power3.out', onUpdate: () => (n.textContent = Math.round(o.v)) }),
      });
    });
  });

  return (
    <section id="escritorio" ref={ref} className="about section" aria-labelledby="about-title">
      <span className="about__glyph" aria-hidden="true">
        §
      </span>

      <div className="about__head">
        <SectionLabel index="03" label={about.label} />
        <h2 id="about-title" className="about__title display" data-mask-title>
          <span className="mask">
            <span>{about.title[0]}</span>
          </span>
          <span className="mask">
            <span>
              <em>{about.title[1]}</em>
            </span>
          </span>
        </h2>
      </div>

      <div className="about__body">
        <figure className="about__media">
          <div className="about__frame">
            <div className="about__inner">
              {about.image ? (
                <img src={about.image} alt={about.imageAlt} loading="lazy" width="960" height="1200" />
              ) : (
                <ArtComposition />
              )}
            </div>
            <span className="about__corner about__corner--tl" aria-hidden="true" />
            <span className="about__corner about__corner--br" aria-hidden="true" />
          </div>
          <figcaption className="mono">{about.caption}</figcaption>
        </figure>

        <div className="about__text">
          <span className="about__rule" aria-hidden="true" />
          <p className="lead" data-split>
            {about.text}
          </p>
          {about.stats.length > 0 && <Stats items={about.stats} />}
        </div>
      </div>
    </section>
  );
}
