import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    target: 'es2020',
    // O chunk do Three.js é carregado sob demanda (import dinâmico), por isso o limite maior.
    chunkSizeWarningLimit: 900,
  },
});
