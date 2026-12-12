import { useEffect, useRef, useState } from 'react';
import { gsap, scrollToTarget } from '../lib/scroll.js';
import { useAnim, revealLines, magnetic } from '../lib/anim.js';
import { env } from '../lib/env.js';
import { on, emit } from '../lib/bus.js';
import { site, hasText, whatsappUrl } from '../content/site.js';
import SectionLabel from './SectionLabel.jsx';
import { Arrow, Chat } from './Icons.jsx';
import './Contact.css';

const EMPTY = { nome: '', email: '', telefone: '', assunto: '', mensagem: '', consentimento: false };

function formatPhone(v) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function validate(v) {
  const e = {};
  if (v.nome.trim().length < 2) e.nome = 'Informe seu nome.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Informe um e-mail válido.';
  if (v.telefone && v.telefone.replace(/\D/g, '').length < 10) e.telefone = 'Telefone incompleto.';
  if (v.mensagem.trim().length < 10) e.mensagem = 'Conte um pouco mais sobre o seu caso.';
  if (!v.consentimento) e.consentimento = 'É preciso concordar com a política de privacidade.';
  return e;
}

export default function Contact() {
  const ref = useRef(null);
  const btnRef = useRef(null);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle', msg: '' });
  const { contact, contactSection: cs, areas } = site;
  const wa = whatsappUrl();

  // assunto vindo do diálogo de uma área
  useEffect(() => on('contact:subject', (name) => setValues((v) => ({ ...v, assunto: name }))), []);
  useEffect(() => magnetic(btnRef.current, 0.16), []);

  useAnim(ref, () => {
    const el = ref.current;
    const titleEl = el.querySelector('.contact__title');
    if (env.reduced) {
      gsap.set(el.querySelectorAll('[data-fade], [data-split]'), { autoAlpha: 1 });
      return;
    }
    gsap.fromTo(el.querySelector('.section-label'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, scrollTrigger: { trigger: el, start: 'top 62%', once: true } });
    gsap.fromTo(el.querySelector('.section-label__line'), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 62%', once: true } });
    revealLines(titleEl, { trigger: el, start: 'top 60%', stagger: 0.1, duration: 1.5 });
    revealLines(el.querySelector('.contact__text'), { trigger: el, start: 'top 55%', delay: 0.25 });
    const asideFades = el.querySelectorAll('.contact__aside [data-fade]');
    if (asideFades.length) {
      gsap.fromTo(
        asideFades,
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 50%', once: true } },
      );
    }
    // formulário surge com suavidade, campo a campo
    gsap.fromTo(
      el.querySelectorAll('.form [data-fade]'),
      { autoAlpha: 0, y: 30 },
      { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.07, scrollTrigger: { trigger: el.querySelector('.form'), start: 'top 80%', once: true } },
    );
  });

  const set = (k) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : k === 'telefone' ? formatPhone(e.target.value) : e.target.value;
    setValues((v) => ({ ...v, [k]: val }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate(values);
    setErrors(er);
    if (Object.keys(er).length) {
      const first = e.currentTarget.querySelector(`[name="${Object.keys(er)[0]}"]`);
      if (first) {
        // foca sem o salto nativo e rola com folga para o campo não ficar sob o cabeçalho
        first.focus({ preventScroll: true });
        const r = first.getBoundingClientRect();
        if (r.top < 140 || r.bottom > window.innerHeight - 60) {
          scrollToTarget(first.closest('.field, .consent') || first, { offset: -160 });
        }
      }
      return;
    }
    const payload = { ...values, origem: 'site' };
    if (hasText(contact.formEndpoint)) {
      setStatus({ type: 'sending', msg: 'Enviando…' });
      try {
        const res = await fetch(contact.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(String(res.status));
        setStatus({ type: 'ok', msg: 'Mensagem enviada. Retornaremos o contato em breve.' });
        setValues(EMPTY);
      } catch {
        setStatus({ type: 'error', msg: 'Não foi possível enviar agora. Tente novamente em instantes.' });
      }
      return;
    }
    if (hasText(contact.email)) {
      const body = `Nome: ${values.nome}\nE-mail: ${values.email}\nTelefone: ${values.telefone || '—'}\nAssunto: ${values.assunto || '—'}\n\n${values.mensagem}`;
      window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent(`Contato pelo site — ${values.assunto || 'Consulta'}`)}&body=${encodeURIComponent(body)}`;
      setStatus({ type: 'ok', msg: 'Abrimos seu aplicativo de e-mail com a mensagem pronta para envio.' });
      return;
    }
    setStatus({ type: 'error', msg: 'O envio do formulário ainda não foi configurado pelo escritório.' });
  };

  const field = (name, label, props = {}) => (
    <div className={`field ${errors[name] ? 'has-error' : ''} ${props.wide ? 'field--wide' : ''}`} data-fade>
      <label htmlFor={`f-${name}`} className="field__label mono">
        {label}
        {props.optional && <span className="field__opt"> (opcional)</span>}
      </label>
      {props.as === 'textarea' ? (
        <textarea id={`f-${name}`} name={name} rows={5} value={values[name]} onChange={set(name)} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `e-${name}` : undefined} />
      ) : props.as === 'select' ? (
        <select id={`f-${name}`} name={name} value={values[name]} onChange={set(name)}>
          <option value="">Selecione</option>
          {areas.items.map((a) => (
            <option key={a.id} value={a.name}>
              {a.name}
            </option>
          ))}
          <option value="Outro assunto">Outro assunto</option>
        </select>
      ) : (
        <input
          id={`f-${name}`}
          name={name}
          type={props.type || 'text'}
          inputMode={props.inputMode}
          autoComplete={props.autoComplete}
          value={values[name]}
          onChange={set(name)}
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? `e-${name}` : undefined}
        />
      )}
      <span className="field__line" aria-hidden="true" />
      {errors[name] && (
        <span id={`e-${name}`} className="field__error" role="alert">
          {errors[name]}
        </span>
      )}
    </div>
  );

  const details = [
    hasText(contact.phone) && { label: 'Telefone', value: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, '')}` },
    hasText(contact.email) && { label: 'E-mail', value: contact.email, href: `mailto:${contact.email}` },
    hasText(contact.address) && { label: 'Endereço', value: contact.address },
    hasText(contact.hours) && { label: 'Atendimento', value: contact.hours },
  ].filter(Boolean);

  return (
    <section id="contato" ref={ref} className="contact section" aria-labelledby="contact-title">
      <div className="contact__aside">
        <SectionLabel index="06" label={cs.label} />
        <h2 id="contact-title" className="contact__title display" data-split>
          {cs.title}
        </h2>
        <p className="contact__text lead" data-split>
          {cs.text}
        </p>

        {details.length > 0 && (
          <dl className="contact__details">
            {details.map((d) => (
              <div key={d.label} data-fade>
                <dt className="mono">{d.label}</dt>
                <dd>{d.href ? <a href={d.href}>{d.value}</a> : d.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {wa && (
          <a className="btn contact__wa" href={wa} target="_blank" rel="noopener noreferrer" data-fade>
            <Chat /> {cs.whatsappLabel} <Arrow />
          </a>
        )}
      </div>

      <form className="form" onSubmit={submit} noValidate aria-describedby="form-note">
        <div className="form__grid">
          {field('nome', 'Nome', { autoComplete: 'name' })}
          {field('email', 'E-mail', { type: 'email', autoComplete: 'email', inputMode: 'email' })}
          {field('telefone', 'Telefone', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', optional: true })}
          {field('assunto', 'Assunto', { as: 'select' })}
          {field('mensagem', 'Mensagem', { as: 'textarea', wide: true })}
        </div>

        <div className={`consent ${errors.consentimento ? 'has-error' : ''}`} data-fade>
          <input id="f-consentimento" name="consentimento" type="checkbox" checked={values.consentimento} onChange={set('consentimento')} />
          <label htmlFor="f-consentimento">
            Li e concordo com a{' '}
            <button type="button" className="consent__link" onClick={() => emit('legal:open', 'privacy')}>
              política de privacidade
            </button>
            .
          </label>
          {errors.consentimento && (
            <span className="field__error" role="alert">
              {errors.consentimento}
            </span>
          )}
        </div>

        <div className="form__foot" data-fade>
          <p id="form-note" className="form__note">
            {cs.note}
          </p>
          <button ref={btnRef} type="submit" className="btn btn--solid form__submit" disabled={status.type === 'sending'}>
            Enviar mensagem <Arrow />
          </button>
        </div>
        <p className={`form__status form__status--${status.type}`} role="status" aria-live="polite">
          {status.msg}
        </p>
      </form>
    </section>
  );
}
