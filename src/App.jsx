import { useEffect } from 'react';
import { initScroll, destroyScroll, ScrollTrigger } from './lib/scroll.js';
import { fontsReady } from './lib/anim.js';
import { createChoreography } from './lib/choreography.js';
import { sceneStore } from './lib/sceneStore.js';

import SceneCanvas from './components/SceneCanvas.jsx';
import Intro from './components/Intro.jsx';
import Header from './components/Header.jsx';
import Opening from './components/Opening.jsx';
import Hero from './components/Hero.jsx';
import About from './components/About.jsx';
import Areas from './components/Areas.jsx';
import Differentials from './components/Differentials.jsx';
import Contact from './components/Contact.jsx';
import Footer from './components/Footer.jsx';
import SectionCounter from './components/SectionCounter.jsx';
import WhatsAppFloat from './components/WhatsAppFloat.jsx';
import LegalDialogs from './components/LegalDialogs.jsx';

export default function App() {
  useEffect(() => {
    initScroll();
    const choreo = createChoreography();
    sceneStore.compute = choreo.compute;

    const refresh = () => ScrollTrigger.refresh();
    fontsReady.then(refresh);
    window.addEventListener('load', refresh);

    return () => {
      window.removeEventListener('load', refresh);
      sceneStore.compute = null;
      choreo.destroy();
      destroyScroll();
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <SceneCanvas />
      <Intro />
      <Header />
      <main id="conteudo" className="page">
        <Opening />
        <Hero />
        <About />
        <Areas />
        <Differentials />
        <Contact />
      </main>
      <Footer />
      <SectionCounter />
      <WhatsAppFloat />
      <LegalDialogs />
    </>
  );
}
