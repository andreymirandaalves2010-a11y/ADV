/*
 * Barramento mínimo entre a camada DOM (React/GSAP) e a cena WebGL.
 * Eventos "fixos" (sticky) entregam o último valor para quem se inscrever depois.
 */
const listeners = new Map();
const sticky = new Map();

export function on(type, fn) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(fn);
  if (sticky.has(type)) fn(sticky.get(type));
  return () => listeners.get(type)?.delete(fn);
}

export function emit(type, payload, { keep = false } = {}) {
  if (keep) sticky.set(type, payload);
  listeners.get(type)?.forEach((fn) => fn(payload));
}

export function last(type) {
  return sticky.get(type);
}
