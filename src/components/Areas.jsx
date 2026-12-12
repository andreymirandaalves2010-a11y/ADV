import { useRef, useState } from 'react';
import { gsap } from '../lib/scroll.js';
import { useAnim, revealLines } from '../lib/anim.js';
import { env } from '../lib/env.js';
import { site } from '../content/site.js';
import SectionLabel from './SectionLabel.jsx';
import AreaDialog from './AreaDialog.jsx';
import { AreaIcon, Arrow } from './Icons.jsx';
import './Areas.css';

/*
 * Sobre → Áreas: uma linha dourada atravessa a tela e se transforma nas divisórias
 * da grade; os cards aparecem em sequência. Na saída, os cards se afastam suavemente.
 */
export default function Areas() {
  const ref = useRef(null);
  const [active, setActive] = useState(null);
  const { areas } = site;

  useAnim(ref, () => {
    const el = ref.current;
    const grid = el.querySelector('.areas__grid');
    const line = el.querySelector('.areas__line');
    const cells = el.querySelectorAll('.area');
    const inners = el.querySelectorAll('.area__inner');
    const vlines = el.querySelectorAll('.area__bl');
    const hlines = el.querySelectorAll('.area__bt');
    const titleLines = el.querySelectorAll('.areas__title .mask > span');

    if (env.reduced) {
      gsap.set(titleLines, { y: 0, yPercent: 0 });
      gsap.set(el.querySelectorAll('[data-fade], [data-split]'), { autoAlpha: 1 });
      return;
    }

    gsap.set(titleLines, { y: 0, yPercent: 112 });
    gsap
      .timeline({ scrollTrigger: { trigger: el, start: 'top 70%', once: true } })
      .fromTo(el.querySelector('.section-label'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0)
      .fromTo(el.querySelector('.section-label__line'), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0)
      .to(titleLines, { yPercent: 0, duration: 1.5, stagger: 0.12 }, 0.1);
    revealLines(el.querySelector('.areas__intro'), { start: 'top 85%', delay: 0.2 });

    // a linha atravessa a tela e vira divisória
    gsap.set([vlines, hlines], { scaleX: 1, scaleY: 1 });
    gsap.set(vlines, { scaleY: 0 });
    gsap.set(hlines, { scaleX: 0 });
    gsap.set(inners, { autoAlpha: 0, y: 34 });
    gsap
      .timeline({ scrollTrigger: { trigger: grid, start: 'top 82%', once: true } })
      .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 1.35, ease: 'expo.inOut' }, 0)
      .fromTo(line, { '--glow': 1 }, { '--glow': 0, duration: 1.6, ease: 'power2.out' }, 1.0)
      .to(vlines, { scaleY: 1, duration: 1.1, stagger: 0.07, ease: 'expo.inOut' }, 0.75)
      .to(hlines, { scaleX: 1, duration: 1.1, stagger: 0.07, ease: 'expo.inOut' }, 0.95)
      .to(inners, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.09, ease: 'expo.out' }, 1.05);

    // saída: os cards se afastam do centro e recuam
    const gridBox = grid.getBoundingClientRect();
    const mid = gridBox.left + gridBox.width / 2;
    cells.forEach((cell, i) => {
      const b = cell.getBoundingClientRect();
      const c = b.left + b.width / 2;
      const dir = Math.abs(c - mid) < b.width * 0.3 ? 0 : Math.sign(c - mid);
      gsap.to(cell, {
        x: () => dir * window.innerWidth * 0.035,
        y: -36 - (i % 3) * 10,
        scale: 0.94,
        autoAlpha: 0.15,
        ease: 'none',
        scrollTrigger: { trigger: grid, start: 'bottom 75%', end: 'bottom 5%', scrub: true, invalidateOnRefresh: true },
      });
    });
  });

  // iluminação dourada que acompanha o cursor dentro do card
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  return (
    <section id="atuacao" ref={ref} className="areas section" aria-labelledby="areas-title">
      <div className="areas__head">
        <SectionLabel index="04" label="Atuação" />
        <h2 id="areas-title" className="areas__title display" data-mask-title>
          <span className="mask">
            <span>
              Áreas de <em>atuação</em>
            </span>
          </span>
        </h2>
        <p className="areas__intro lead" data-split>
          {areas.intro}
        </p>
      </div>

      <div className="areas__grid">
        <span className="areas__line" aria-hidden="true" />
        <ul className="areas__list">
          {areas.items.map((a, i) => (
            <li key={a.id} className="area" onPointerMove={onMove}>
              <span className="area__bt" aria-hidden="true" />
              <span className="area__bl" aria-hidden="true" />
              <span className="area__glow" aria-hidden="true" />
              <span className="area__frame" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <div className="area__inner">
                <div className="area__top">
                  <AreaIcon id={a.id} />
                  <span className="area__num mono">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="area__name">{a.name}</h3>
                <p className="area__desc">{a.summary}</p>
                <div className="area__more">
                  <ul className="area__topics">
                    {a.topics.slice(0, 3).map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
                <button type="button" className="area__link mono" onClick={() => setActive(a)} aria-haspopup="dialog">
                  Conhecer a atuação <Arrow />
                  <span className="sr-only">: {a.name}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <AreaDialog area={active} onClose={() => setActive(null)} />
    </section>
  );
}
