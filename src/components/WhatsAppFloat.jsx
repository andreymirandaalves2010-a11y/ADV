import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/scroll.js';
import { on } from '../lib/bus.js';
import { whatsappUrl } from '../content/site.js';
import { Chat } from './Icons.jsx';
import './WhatsAppFloat.css';

/* Botão flutuante de WhatsApp: só aparece quando o número é configurado em src/content/site.js. */
export default function WhatsAppFloat() {
  const ref = useRef(null);
  const url = whatsappUrl();

  useLayoutEffect(() => {
    if (!url) return undefined;
    const el = ref.current;
    gsap.set(el, { autoAlpha: 0, scale: 0.8 });
    return on('intro:reveal', () => gsap.to(el, { autoAlpha: 1, scale: 1, duration: 1, delay: 1.4, ease: 'expo.out' }));
  }, [url]);

  if (!url) return null;
  return (
    <a ref={ref} className="wa-float" href={url} target="_blank" rel="noopener noreferrer" aria-label="Conversar pelo WhatsApp">
      <Chat />
      <span className="wa-float__label mono">WhatsApp</span>
    </a>
  );
}
