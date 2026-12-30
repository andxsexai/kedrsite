import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: process.env.GITHUB_PAGES === '1' ? `/${process.env.GITHUB_REPOSITORY?.split('/').pop() || 'KEDRMARK'}/` : '/',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        track: resolve(__dirname, 'track.html'),
      },
    },
  },
});
