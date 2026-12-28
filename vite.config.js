import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base path configured for GitHub Pages deployment of Kairos-by-GRN-RUVANTA-
export default defineConfig({
  base: '/Kairos-by-GRN-RUVANTA-/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
