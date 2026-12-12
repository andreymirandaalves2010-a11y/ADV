import { useEffect, useRef } from 'react';
import { emit } from '../lib/bus.js';
import { scrollToTarget } from '../lib/scroll.js';
import Dialog from './Dialog.jsx';
import { AreaIcon, Arrow } from './Icons.jsx';

/* Detalhe de uma área de atuação; o botão leva ao formulário com o assunto preenchido. */
export default function AreaDialog({ area, onClose }) {
  const last = useRef(area);
  useEffect(() => {
    if (area) last.current = area;
  }, [area]);
  const a = area || last.current;

  const talk = () => {
    emit('contact:subject', a.name);
    onClose();
    setTimeout(() => scrollToTarget('#contato'), 120);
  };

  return (
    <Dialog open={!!area} onClose={onClose} labelledBy="area-dialog-title" className="dialog--area">
      {a && (
        <>
          <div className="dialog__top">
            <AreaIcon id={a.id} />
            <span className="mono">Área de atuação</span>
          </div>
          <h2 id="area-dialog-title" className="dialog__title display">
            {a.name}
          </h2>
          <p className="dialog__lead">{a.summary}</p>
          <ul className="dialog__list">
            {a.topics.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="dialog__note mono">Cada situação é analisada individualmente antes de qualquer orientação.</p>
          <button type="button" className="btn btn--solid dialog__cta" onClick={talk}>
            Falar sobre este tema <Arrow />
          </button>
        </>
      )}
    </Dialog>
  );
}
