import { defineConfig } from 'vite';

// Initial Vite setup. index.html stays at the project root as the entry point.
// Modules will be split out of the root scripts in later steps.
export default defineConfig({
  root: '.',
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
  },
});
