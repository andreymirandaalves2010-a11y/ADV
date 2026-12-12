/* Rótulo de seção no estilo de texto jurídico: § 01 ── Nome */
export default function SectionLabel({ index, label, className = '' }) {
  return (
    <p className={`section-label mono ${className}`}>
      <span className="section-label__sec" aria-hidden="true">
        §
      </span>
      <span>{index}</span>
      <span className="section-label__line" aria-hidden="true" />
      <span>{label}</span>
    </p>
  );
}
