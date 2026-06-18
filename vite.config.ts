import { defineConfig } from 'vite';
import mkcert from 'vite-plugin-mkcert';

export default defineConfig({
  // plugins: [mkcert()],
  server: {
    proxy: {
      '/api': {
        target: 'https://api.semble.so',
        changeOrigin: true,
        rewrite: (path) => path,
      },
    },
  },
});
