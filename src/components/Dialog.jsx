import { useEffect, useRef } from 'react';
import { gsap, lockScroll } from '../lib/scroll.js';
import { env } from '../lib/env.js';
import { Close } from './Icons.jsx';
import './Dialog.css';

/* Diálogo nativo (<dialog>): foco preso, Esc fecha, fundo travado. */
export default function Dialog({ open, onClose, labelledBy, className = '', children }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return undefined;
    if (open && !d.open) {
      d.showModal();
      lockScroll(true);
      if (!env.reduced) {
        gsap.fromTo(d, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' });
      }
      return () => lockScroll(false);
    }
    if (!open && d.open) d.close();
    return undefined;
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    const onCancel = (e) => {
      e.preventDefault();
      onClose();
    };
    const onClick = (e) => {
      // clique no fundo (fora do painel) fecha
      if (e.target === d) onClose();
    };
    d.addEventListener('cancel', onCancel);
    d.addEventListener('click', onClick);
    return () => {
      d.removeEventListener('cancel', onCancel);
      d.removeEventListener('click', onClick);
    };
  }, [onClose]);

  return (
    <dialog ref={ref} className={`dialog ${className}`} aria-labelledby={labelledBy} data-lenis-prevent>
      <div className="dialog__panel">
        <button type="button" className="dialog__close" onClick={onClose} aria-label="Fechar">
          <Close />
        </button>
        {children}
      </div>
    </dialog>
  );
}
