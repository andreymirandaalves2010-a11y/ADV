/*
 * Capacidades do dispositivo e chaves de teste.
 * Chaves de URL úteis em desenvolvimento:
 *   ?nointro        pula a introdução
 *   ?reduced        simula prefers-reduced-motion
 *   ?nowebgl        força o fallback sem WebGL
 *   ?quality=low|medium|high   (fixa a qualidade: desliga o ajuste automático)
 *   ?debug          mostra FPS no console
 */
const params = new URLSearchParams(window.location.search);
const mm = (q) => window.matchMedia && window.matchMedia(q).matches;

function detectWebGL2() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    const ok = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return ok;
  } catch {
    return false;
  }
}

const coarse = mm('(pointer: coarse)');
const smallScreen = Math.min(window.screen.width, window.screen.height) < 820;
const mobile = coarse && smallScreen;

function autoQuality() {
  if (mobile) return 'low';
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  if (cores <= 4 || mem <= 4) return 'medium';
  return 'high';
}

const forcedQuality = params.get('quality');
const fixedQuality = ['low', 'medium', 'high'].includes(forcedQuality);

export const env = {
  reduced: params.has('reduced') || mm('(prefers-reduced-motion: reduce)'),
  coarse,
  mobile,
  webgl: !params.has('nowebgl') && detectWebGL2(),
  quality: fixedQuality ? forcedQuality : autoQuality(),
  fixedQuality,
  skipIntro: params.has('nointro') || (window.location.hash.length > 1),
  debug: params.has('debug'),
};
