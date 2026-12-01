import path from 'node:path';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react()],
  root: path.resolve(process.cwd(), 'studio'),
  publicDir: path.resolve(process.cwd(), 'public'),
  server: {
    host: '127.0.0.1',
    port: 4174,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4173',
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: path.resolve(process.cwd(), 'dist-studio'),
    emptyOutDir: true,
  },
});
