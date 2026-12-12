import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/scroll.js';
import { env } from '../lib/env.js';
import { emit } from '../lib/bus.js';
import { sceneStore } from '../lib/sceneStore.js';
import FallbackArt from './FallbackArt.jsx';
import './SceneCanvas.css';

/*
 * Canvas fixo atrás de todo o conteúdo. O Three.js é carregado sob demanda
 * (chunk separado), então o HTML aparece antes do 3D.
 */
export default function SceneCanvas() {
  const ref = useRef(null);
  const [failed, setFailed] = useState(!env.webgl);

  useEffect(() => {
    const fail = (err) => {
      if (err) console.warn('[cena] usando fallback sem WebGL:', err);
      sceneStore.failed = true;
      setFailed(true);
      emit('scene:status', 'failed', { keep: true });
    };
    if (!env.webgl) {
      fail();
      return undefined;
    }

    let exp = null;
    let tick = null;
    let cancelled = false;
    const canvas = ref.current;
    const onLost = (e) => {
      e.preventDefault();
      if (tick) gsap.ticker.remove(tick);
      fail('contexto WebGL perdido');
    };
    canvas.addEventListener('webglcontextlost', onLost);

    import('../three/Experience.js')
      .then(({ Experience }) => {
        if (cancelled) return;
        try {
          exp = new Experience(canvas, {
            quality: env.quality,
            adaptive: !env.fixedQuality,
            reduced: env.reduced,
            debug: env.debug,
          }).init();
        } catch (err) {
          fail(err);
          return;
        }
        // depuração: window.__exp.update(t, 1 / 60) avança a cena sem depender do FPS
        if (import.meta.env.DEV && env.debug) window.__exp = exp;
        tick = (time, deltaMS) => exp.update(time, deltaMS / 1000);
        gsap.ticker.add(tick);
        canvas.classList.add('is-on');
        emit('scene:status', 'ready', { keep: true });
      })
      .catch(fail);

    return () => {
      cancelled = true;
      canvas.removeEventListener('webglcontextlost', onLost);
      if (tick) gsap.ticker.remove(tick);
      exp?.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="scene-canvas" aria-hidden="true" hidden={failed} />
      {failed && <FallbackArt />}
    </>
  );
}
