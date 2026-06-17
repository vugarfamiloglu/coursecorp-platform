import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:6500',
      '/uploads': 'http://localhost:6500',
    },
  },
  build: { outDir: 'dist', emptyOutDir: true },
});
