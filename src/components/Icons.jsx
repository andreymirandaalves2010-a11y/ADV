/* Ícones em traço fino, desenhados para o site (sem bibliotecas de ícones). */

export function Arrow({ className = 'btn__arrow' }) {
  return (
    <svg className={className} viewBox="0 0 22 10" fill="none" aria-hidden="true">
      <path d="M0 5h20.5M16.5 1l4 4-4 4" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

export function Mark({ className = '', size = 38 }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18.6" stroke="currentColor" strokeOpacity="0.55" strokeWidth="0.9" />
      <g stroke="#C6A36B" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 10.2v20.3M11 14.6h18M15.2 30.5h9.6" />
        <path d="M11 14.6l-3.6 7.4M11 14.6l3.6 7.4M7.4 22q3.6 3.2 7.2 0" />
        <path d="M29 14.6l-3.6 7.4M29 14.6l3.6 7.4M25.4 22q3.6 3.2 7.2 0" />
      </g>
      <circle cx="20" cy="9" r="1.35" fill="#E2C18B" />
    </svg>
  );
}

export function Close() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

export function Chat() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5a8.5 8.5 0 0 0-7.3 12.85L3.5 20.5l4.3-1.15A8.5 8.5 0 1 0 12 3.5z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M9 9.2c.2 2.6 2.2 4.7 4.9 5.3l1.2-1.1-1.6-1-.8.6c-.9-.4-1.6-1.1-2-2l.6-.8-1-1.6z" fill="currentColor" />
    </svg>
  );
}

const AREA_PATHS = {
  civil: (
    <>
      <path d="M7 3.5h7l4 4v13H7z" />
      <path d="M14 3.5v4h4" />
      <path d="M9.6 11.2h6M9.6 14h6M9.6 16.8h3.8" />
    </>
  ),
  empresarial: (
    <>
      <path d="M4 4h7v7H4zM13 13h7v7h-7z" />
      <path d="M13 4h7v7h-7zM4 13h7v7H4z" strokeOpacity="0.45" />
    </>
  ),
  trabalhista: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="0.5" />
      <path d="M9 7.5V5.2h6v2.3M3.5 12.5h17M11 12.5v1.8h2v-1.8" />
    </>
  ),
  familia: (
    <>
      <circle cx="9" cy="12" r="5" />
      <circle cx="15.5" cy="12" r="5" />
      <circle cx="12.25" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  imobiliario: (
    <>
      <path d="M3.5 11l8.5-7 8.5 7" />
      <path d="M6 9v11h12V9" />
      <path d="M10.2 20v-5.2h3.6V20" />
    </>
  ),
  consumidor: (
    <>
      <path d="M5 8.5h14l-1.2 12H6.2z" />
      <path d="M9 8.5V6.6a3 3 0 0 1 6 0v1.9" />
      <path d="M9.5 13.5l1.8 1.8 3.3-3.4" />
    </>
  ),
};

export function AreaIcon({ id }) {
  return (
    <svg className="area-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
        {AREA_PATHS[id]}
      </g>
    </svg>
  );
}
