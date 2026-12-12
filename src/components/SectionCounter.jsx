import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../lib/scroll.js';
import { on } from '../lib/bus.js';
import './SectionCounter.css';

const SECTIONS = [
  ['#inicio', 'Início'],
  ['#estrategia', 'Estratégia'],
  ['#escritorio', 'Escritório'],
  ['#atuacao', 'Atuação'],
  ['#diferenciais', 'Diferenciais'],
  ['#contato', 'Contato'],
];

/* Contador discreto (monoespaçado) da seção atual + progresso da página. */
export default function SectionCounter() {
  const ref = useRef(null);
  const [index, setIndex] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    gsap.set(el, { autoAlpha: 0 });
    const off = on('intro:reveal', () => gsap.to(el, { autoAlpha: 1, duration: 1.2, delay: 0.9 }));
    const bar = el.querySelector('.counter__bar');
    const triggers = [
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => gsap.set(bar, { scaleY: self.progress }),
      }),
    ];
    // espera o DOM das seções existir
    requestAnimationFrame(() => {
      SECTIONS.forEach(([sel], i) => {
        const target = document.querySelector(sel);
        if (!target) return;
        triggers.push(
          ScrollTrigger.create({
            trigger: target,
            start: 'top 55%',
            end: 'bottom 55%',
            onToggle: (self) => self.isActive && setIndex(i),
          }),
        );
      });
    });
    return () => {
      off();
      triggers.forEach((t) => t.kill());
    };
  }, []);

  return (
    <div ref={ref} className="counter" aria-hidden="true">
      <span className="counter__num mono">
        {String(index + 1).padStart(2, '0')}
        <span className="counter__total"> / {String(SECTIONS.length).padStart(2, '0')}</span>
      </span>
      <span className="counter__track">
        <span className="counter__bar" />
      </span>
      <span key={index} className="counter__label mono">
        {SECTIONS[index][1]}
      </span>
    </div>
  );
}
