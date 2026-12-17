import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import 'dotenv/config';

const API_PORT = process.env.API_PORT || 3001;

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
    open: false,
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${API_PORT}`,
        changeOrigin: true,
        // AI calls on a small local model can take a while
        timeout: 200000,
        proxyTimeout: 200000,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1200,
  },
});
