import { defineConfig } from 'vite';
import webExtension from 'vite-plugin-web-extension';

export default defineConfig({
  build: {
    minify: false,
    emptyOutDir: true,
    modulePreload: {
      polyfill: false,
    },
  },
  plugins: [
    webExtension({
      manifest: 'src/manifest.json',
      additionalInputs: ['src/injected.ts', 'src/content-script.css'],
    }),
  ],
});
