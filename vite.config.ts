import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' keeps asset paths relative so the build works under
// a GitHub Pages sub-path like username.github.io/politicompass/
export default defineConfig({
  base: './',
  plugins: [react()],
});
