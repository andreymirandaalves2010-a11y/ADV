import { createRoot } from 'react-dom/client';

import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource-variable/manrope';
import 'lenis/dist/lenis.css';
import './styles/global.css';

import { env } from './lib/env.js';
import App from './App.jsx';

if (!env.reduced) document.documentElement.classList.add('js-anim');
if (env.reduced) document.documentElement.classList.add('reduced');

createRoot(document.getElementById('root')).render(<App />);
