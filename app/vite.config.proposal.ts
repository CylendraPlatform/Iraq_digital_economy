import path from 'path';
import { fileURLToPath } from 'url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: '/proposal/',
  publicDir: false,
  plugins: [react()],
  build: {
    outDir: 'dist/protected/proposal',
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(rootDir, 'proposal/index.html'),
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
});
