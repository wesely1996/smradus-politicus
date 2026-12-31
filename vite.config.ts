import { defineConfig } from 'vite';
// Relative base so the build works from any folder, GitHub Pages or a Steam wrapper.
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0 } });
