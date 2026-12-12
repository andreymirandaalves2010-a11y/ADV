import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, lockScroll } from '../lib/scroll.js';
import { env } from '../lib/env.js';
import { on, emit, last } from '../lib/bus.js';
import { sceneStore } from '../lib/sceneStore.js';
import { openingState } from '../lib/choreography.js';
import { fontsReady } from '../lib/anim.js';
import { site } from '../content/site.js';
import { Arrow } from './Icons.jsx';
import './Intro.css';

/*
 * Introdução cinematográfica (~7 s, pode ser pulada):
 * pontos dourados surgem no centro → órbitas → a balança se forma enquanto a câmera se aproxima →
 * uma luz dourada percorre a estrutura → parte se dissolve → expansão, câmera recua e o título aparece.
 */

const INTRO_START = {
  visible: 0,
  intensity: 1.6,
  orbit: 0,
  form: 0,
  dust: 0,
  dissolve: 0,
  expand: 0,
  dustSpread: 1,
  noise: 0.6,
  sweep: -3,
  autoSweep: 0,
  draw: 0,
  lines: 0,
  pointScale: 1.5,
  dim: 0,
  camX: 0,
  camY: 0.12,
  camZ: 10.5,
  lookX: 0,
  lookY: -0.05,
  gX: 0,
  gY: 0.04,
  gS: 1.2,
  gRotY: -0.7,
  gRotX: 0.2,
  spin: 0,
  interact: 0.35,
  bloom: 1.15,
};

const CAMERA_KEYS = ['camX', 'camY', 'camZ', 'lookX', 'lookY', 'gX', 'gY', 'gS', 'gRotX', 'gRotY', 'pointScale', 'intensity', 'interact', 'bloom', 'noise'];

const revealPage = () => {
  if (!last('intro:reveal')) emit('intro:reveal', true, { keep: true });
};

export default function Intro() {
  const root = useRef(null);
  const skipRef = useRef(() => {});
  const [gone, setGone] = useState(false);

  useLayoutEffect(() => {
    const el = root.current;
    const T = sceneStore.target;
    if (!el) return undefined; // já encerrada (ex.: recarga a quente em desenvolvimento)

    // Sem intro: movimento reduzido, sem WebGL, ?nointro ou link direto para uma seção.
    if (env.reduced || env.skipIntro || !env.webgl) {
      sceneStore.mode = 'live';
      setGone(true);
      fontsReady.then(revealPage);
      return undefined;
    }

    let tl = null;
    let finished = false;
    let started = false;
    window.scrollTo(0, 0);
    lockScroll(true);
    Object.assign(T, INTRO_START);
    sceneStore.mode = 'intro';

    const finish = (fast) => {
      if (finished) return;
      finished = true;
      tl?.kill();
      sceneStore.mode = 'live';
      try {
        sessionStorage.setItem('intro-seen', '1');
      } catch {
        /* navegação privada */
      }
      revealPage();
      lockScroll(false);
      gsap.to(el, {
        autoAlpha: 0,
        duration: fast ? 0.45 : 0.8,
        ease: 'power2.out',
        onComplete: () => setGone(true),
      });
      removeListeners();
    };
    skipRef.current = () => finish(true);

    // tentar rolar, Esc ou teclas de navegação pulam a introdução
    const onWheel = () => started && finish(true);
    const onKey = (e) => {
      if (['Escape', ' ', 'PageDown', 'ArrowDown', 'End'].includes(e.key)) finish(true);
    };
    let touchY = null;
    const onTouchStart = (e) => {
      touchY = e.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (e) => {
      const y = e.touches[0]?.clientY;
      if (touchY != null && y != null && Math.abs(y - touchY) > 24) finish(true);
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    let offStatus = () => {};
    const timeout = setTimeout(() => !started && finish(true), 7000);
    function removeListeners() {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      clearTimeout(timeout);
      offStatus();
    }

    const build = () => {
      if (finished || started || !el.isConnected) return;
      started = true;
      const seen = (() => {
        try {
          return sessionStorage.getItem('intro-seen') === '1';
        } catch {
          return false;
        }
      })();
      const count = el.querySelector('.intro__count');
      const counter = { v: 0 };
      const end = openingState();
      const camEnd = Object.fromEntries(CAMERA_KEYS.map((k) => [k, end[k]]));

      // enquadramento conforme a proporção da tela: em pé, a câmera fica mais longe
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const near = Math.max(6.2, 4.1 / aspect);
      Object.assign(T, { camZ: near * 1.7, gS: aspect < 0.85 ? 0.95 : INTRO_START.gS });

      tl = gsap.timeline({ onComplete: () => finish(false) });
      tl.timeScale(seen ? 1.8 : 1);
      if (import.meta.env.DEV) window.__introTl = tl; // depuração: window.__introTl.pause().seek(3)

      // interface
      tl.fromTo(el.querySelectorAll('[data-intro-ui]'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1.4, stagger: 0.15 }, 0.3)
        .fromTo('.intro__bar', { scaleX: 0 }, { scaleX: 1, duration: 6.6, ease: 'none' }, 0)
        .to(counter, {
          v: 100,
          duration: 6.6,
          ease: 'none',
          onUpdate: () => {
            if (count) count.textContent = String(Math.round(counter.v)).padStart(3, '0');
          },
        }, 0);

      // cena
      // poucos pontos no centro → anéis → densidade total quando a balança se forma
      tl.to(T, { visible: 0.012, duration: 1.2, ease: 'sine.inOut' }, 0)
        .to(T, { camZ: near, camY: 0, lookY: 0, duration: 5, ease: 'power2.inOut' }, 0.1)
        .to(T, { gRotY: 0.24, duration: 5.3, ease: 'sine.inOut' }, 0.3)
        .to(T, { orbit: 1, duration: 1.5, ease: 'power2.inOut' }, 0.8)
        .to(T, { visible: 0.2, duration: 1.3, ease: 'power1.in' }, 1.2)
        .to(T, { visible: 1, duration: 1.3, ease: 'power2.in' }, 2.5)
        .to(T, { pointScale: 1.05, intensity: 1.05, duration: 1.6, ease: 'power1.inOut' }, 2.3)
        .to(T, { noise: 1, duration: 2, ease: 'none' }, 1)
        .to(T, { form: 1, duration: 1.7, ease: 'power3.inOut' }, 2.6)
        .to(T, { orbit: 0, duration: 1.3, ease: 'power2.in' }, 2.6)
        .to(T, { lines: 1, duration: 0.9, ease: 'power1.out' }, 2.9)
        .to(T, { draw: 1, duration: 1.9, ease: 'power2.inOut' }, 2.8)
        .fromTo(T, { sweep: -1.9 }, { sweep: 1.9, duration: 1.35, ease: 'sine.inOut', immediateRender: false }, 4.0)
        .to(T, { dust: 1, duration: 0.4, ease: 'none' }, 4.6)
        .to(T, { dissolve: 0.42, duration: 0.9, ease: 'power1.in' }, 4.7)
        // transição: expansão, câmera recua, o símbolo vira pontos espalhados
        .to(T, { expand: 0.9, duration: 0.45, ease: 'power2.out' }, 5.45)
        .to(T, { expand: 0, duration: 0.8, ease: 'power2.in' }, 5.9)
        .to(T, { form: 0, dissolve: 0, lines: 0, duration: 0.7, ease: 'power2.in' }, 5.45)
        .to(T, { ...camEnd, duration: 1.45, ease: 'power3.inOut' }, 5.45)
        .call(revealPage, null, 5.85)
        .to(el.querySelectorAll('[data-intro-ui], .intro__skip'), { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 5.9);
    };

    offStatus = on('scene:status', (status) => {
      if (status === 'ready') fontsReady.then(build);
      else finish(true);
    });

    return () => {
      removeListeners();
      tl?.kill();
      if (!finished) lockScroll(false);
    };
  }, []);

  if (gone) return null;

  return (
    <div className="intro" ref={root}>
      <div className="intro__top">
        <span className="mono" data-intro-ui>
          {site.firm.name}
        </span>
        <span className="mono intro__motto" data-intro-ui>
          Ética · Estratégia · Excelência
        </span>
      </div>
      <div className="intro__bottom">
        <div className="intro__meter" data-intro-ui>
          <span className="mono intro__count">000</span>
          <span className="intro__track">
            <span className="intro__bar" />
          </span>
        </div>
        <button type="button" className="intro__skip mono" onClick={() => skipRef.current()}>
          Pular introdução <Arrow />
        </button>
      </div>
    </div>
  );
}
