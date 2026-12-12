import { useEffect, useState } from 'react';
import { on } from '../lib/bus.js';
import { site } from '../content/site.js';
import Dialog from './Dialog.jsx';

/* Política de privacidade e aviso de responsabilidade (textos em src/content/site.js). */
export default function LegalDialogs() {
  const [which, setWhich] = useState(null);
  useEffect(() => on('legal:open', (w) => setWhich(w)), []);
  const doc = which ? site.legal[which] : null;

  return (
    <Dialog open={!!doc} onClose={() => setWhich(null)} labelledBy="legal-title">
      {doc && (
        <>
          <p className="mono dialog__top">{site.firm.name}</p>
          <h2 id="legal-title" className="dialog__title display">
            {doc.title}
          </h2>
          <div className="dialog__body" style={{ marginTop: 26 }}>
            {doc.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </>
      )}
    </Dialog>
  );
}
