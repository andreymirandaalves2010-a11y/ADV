import { useLayoutEffect, useRef } from 'react';
import { gsap, SplitText, scrollToTarget } from '../lib/scroll.js';
import { useAnim, fontsReady } from '../lib/anim.js';
import { env } from '../lib/env.js';
import { emit } from '../lib/bus.js';
import { site, hasText, whatsappUrl } from '../content/site.js';
import { Mark } from './Icons.jsx';
import './Footer.css';

export default function Footer() {
  const ref = useRef(null);
  const { firm, contact, social, nav, areas } = site;
  const wa = whatsappUrl();
  const year = new Date().getFullYear();

  // a assinatura gigante ocupa exatamente a largura útil, qualquer que seja o nome do escritório
  useLayoutEffect(() => {
    const footer = ref.current;
    const word = footer?.querySelector('.footer__word');
    if (!word) return undefined;
    let raf = 0;
    let lastW = 0;
    const fit = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const avail = word.clientWidth;
        if (!avail || avail === lastW) return;
        lastW = avail;
        word.style.fontSize = '100px';
        const range = document.createRange();
        range.selectNodeContents(word);
        const w = range.getBoundingClientRect().width;
        word.style.fontSize = w ? `${Math.min(340, ((100 * avail) / w) * 0.985).toFixed(2)}px` : '';
      });
    };
    fontsReady.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(footer);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  useAnim(ref, () => {
    if (env.reduced) return;
    const el = ref.current;
    const word = el.querySelector('.footer__word');
    SplitText.create(word, {
      type: 'chars',
      mask: 'chars',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.chars, {
          yPercent: 105,
          duration: 1.6,
          stagger: 0.05,
          ease: 'expo.out',
          scrollTrigger: { trigger: word, start: 'top 95%', once: true },
        }),
    });
    gsap.fromTo(
      el.querySelectorAll('.footer__col, .footer__brand'),
      { autoAlpha: 0, y: 30 },
      { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 85%', once: true } },
    );
  });

  const go = (e, href) => {
    e.preventDefault();
    scrollToTarget(href);
  };

  const contactItems = [
    hasText(contact.phone) && <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a>,
    hasText(contact.email) && <a href={`mailto:${contact.email}`}>{contact.email}</a>,
    wa && (
      <a href={wa} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
    ),
    hasText(contact.address) && <span>{contact.address}</span>,
  ].filter(Boolean);

  return (
    <footer ref={ref} className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <div className="footer__logo">
            <Mark size={44} />
            <span className="brand__name">{firm.name}</span>
          </div>
          <p className="footer__desc">{firm.descriptor} — atuação estratégica, ética e atendimento personalizado.</p>
          {(hasText(firm.responsible) || hasText(firm.oab)) && (
            <p className="footer__id mono">
              {[firm.responsible, firm.oab].filter(hasText).join(' · ')}
              {hasText(firm.registration) && (
                <>
                  <br />
                  {firm.registration}
                </>
              )}
            </p>
          )}
        </div>

        <nav className="footer__col" aria-label="Rodapé">
          <h3 className="mono">Navegação</h3>
          <ul>
            <li>
              <a href="#inicio" onClick={(e) => go(e, '#inicio')}>
                Início
              </a>
            </li>
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} onClick={(e) => go(e, n.href)}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="footer__col">
          <h3 className="mono">Áreas de atuação</h3>
          <ul>
            {areas.items.map((a) => (
              <li key={a.id}>
                <a href="#atuacao" onClick={(e) => go(e, '#atuacao')}>
                  {a.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer__col">
          <h3 className="mono">Contato</h3>
          <ul>
            {contactItems.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
            <li>
              <a href="#contato" onClick={(e) => go(e, '#contato')}>
                Formulário de contato
              </a>
            </li>
          </ul>
        </div>

        {social.length > 0 && (
          <div className="footer__col">
            <h3 className="mono">Redes sociais</h3>
            <ul>
              {social.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="footer__word" aria-hidden="true">
        {firm.name}
      </div>

      <div className="footer__bottom mono">
        <span>
          © {year} {firm.name}. Todos os direitos reservados.
        </span>
        <span className="footer__legal">
          <button type="button" onClick={() => emit('legal:open', 'privacy')}>
            Política de privacidade
          </button>
          <button type="button" onClick={() => emit('legal:open', 'disclaimer')}>
            Aviso de responsabilidade
          </button>
        </span>
        <button type="button" className="footer__up" onClick={() => scrollToTarget('#inicio')}>
          Voltar ao topo ↑
        </button>
      </div>
    </footer>
  );
}
