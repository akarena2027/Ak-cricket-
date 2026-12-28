import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pages project-site path
  base: '/Ak-cricket-/',
  plugins: [react()],
});
