import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, scrollToTarget, lockScroll } from '../lib/scroll.js';
import { on } from '../lib/bus.js';
import { env } from '../lib/env.js';
import { magnetic } from '../lib/anim.js';
import { site } from '../content/site.js';
import { Mark, Arrow } from './Icons.jsx';
import './Header.css';

export default function Header() {
  const ref = useRef(null);
  const menuRef = useRef(null);
  const ctaRef = useRef(null);
  const [open, setOpen] = useState(false);

  // entrada junto com o título; some ao rolar para baixo e volta ao rolar para cima
  useLayoutEffect(() => {
    const el = ref.current;
    // o deslocamento fica nos filhos: um transform inline no <header> anularia o estado .is-hidden
    const ctx = gsap.context(() => {
      gsap.set(el, { autoAlpha: 0 });
      gsap.set(el.children, { y: -16 });
    }, el);
    const off = on('intro:reveal', () => {
      ctx.add(() => {
        const delay = env.reduced ? 0 : 0.5;
        gsap.to(el, { autoAlpha: 1, duration: 1.2, delay, ease: 'power2.out' });
        gsap.to(el.children, { y: 0, duration: 1.4, delay, stagger: 0.06, ease: 'expo.out', clearProps: 'transform' });
      });
    });
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate(self) {
        const y = self.scroll();
        el.classList.toggle('is-scrolled', y > 40);
        el.classList.toggle('is-hidden', self.direction === 1 && y > window.innerHeight * 0.6);
      },
    });
    return () => {
      off();
      st.kill();
      ctx.revert();
    };
  }, []);

  useEffect(() => magnetic(ctaRef.current, 0.22), []);

  // menu do celular
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return undefined;
    if (open) {
      lockScroll(true);
      gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'expo.inOut' });
      gsap.fromTo(menu.querySelectorAll('.menu__item'), { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.06, delay: 0.3 });
      const onKey = (e) => e.key === 'Escape' && setOpen(false);
      window.addEventListener('keydown', onKey);
      return () => {
        window.removeEventListener('keydown', onKey);
        lockScroll(false);
      };
    }
    return undefined;
  }, [open]);

  const go = (e, href) => {
    e.preventDefault();
    setOpen(false);
    scrollToTarget(href, { offset: href === '#contato' ? 0 : -20 });
  };

  return (
    <>
      <header ref={ref} className="header">
        <a href="#inicio" className="brand" onClick={(e) => go(e, '#inicio')} aria-label={`${site.firm.name} — início`}>
          <Mark className="brand__mark" />
          <span className="brand__text">
            <span className="brand__name">{site.firm.name}</span>
            <span className="brand__sub mono">{site.firm.descriptor}</span>
          </span>
        </a>

        <nav className="nav" aria-label="Principal">
          {site.nav.map((item) => (
            <a key={item.href} href={item.href} className="nav__link mono" onClick={(e) => go(e, item.href)}>
              {item.label}
            </a>
          ))}
        </nav>

        <a ref={ctaRef} href="#contato" className="btn btn--sm header__cta" onClick={(e) => go(e, '#contato')}>
          Agende uma consulta <Arrow />
        </a>

        <button
          type="button"
          className={`menu-btn ${open ? 'is-open' : ''}`}
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
        </button>
      </header>

      {open && (
        <div id="menu" ref={menuRef} className="menu" role="dialog" aria-modal="true" aria-label="Menu">
          <nav className="menu__nav" aria-label="Menu principal">
            {site.nav.map((item) => (
              <span className="mask" key={item.href}>
                <a href={item.href} className="menu__item" onClick={(e) => go(e, item.href)}>
                  <span className="menu__num mono">{item.index}</span>
                  {item.label}
                </a>
              </span>
            ))}
          </nav>
          <a href="#contato" className="btn btn--solid menu__cta" onClick={(e) => go(e, '#contato')}>
            Agende uma consulta <Arrow />
          </a>
        </div>
      )}
    </>
  );
}
