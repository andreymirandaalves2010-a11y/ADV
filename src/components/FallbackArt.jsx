import { useMemo } from 'react';
import { rng } from '../three/scalesShape.js';

/* Versão estática (sem WebGL): a balança desenhada em pontilhado dourado + poeira em CSS. */
export default function FallbackArt() {
  const dots = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 42 }, (_, i) => ({
      left: `${r() * 100}%`,
      top: `${r() * 100}%`,
      delay: `${-r() * 9}s`,
      size: r() < 0.15 ? 3 : 2,
      key: i,
    }));
  }, []);

  const dotted = { strokeDasharray: '0 5.5', strokeLinecap: 'round', strokeWidth: 2.2 };

  return (
    <div className="fallback" aria-hidden="true">
      <div className="fallback__dots">
        {dots.map((d) => (
          <span
            key={d.key}
            style={{ left: d.left, top: d.top, animationDelay: d.delay, width: d.size, height: d.size }}
          />
        ))}
      </div>
      <svg className="fallback__art" viewBox="0 0 400 400" fill="none">
        <g stroke="currentColor" style={dotted}>
          <path d="M200 70v270" />
          <path d="M62 112h276" />
          <path d="M62 112l-46 92M62 112l46 92M338 112l-46 92M338 112l46 92" />
          <path d="M16 204q46 44 92 0M292 204q46 44 92 0" />
          <path d="M136 352h128M160 340h80" />
        </g>
        <circle cx="200" cy="62" r="5" fill="currentColor" opacity="0.8" />
        <ellipse cx="200" cy="215" rx="188" ry="36" stroke="currentColor" strokeOpacity="0.25" strokeWidth="0.8" />
      </svg>
    </div>
  );
}
