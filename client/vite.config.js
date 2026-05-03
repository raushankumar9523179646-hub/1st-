import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Listen on all interfaces (0.0.0.0) so other devices on the LAN can open
    // http://<this-machine-LAN-IP>:3000 — Vite prints "Network" URLs on start.
    host: true,
    port: 3000,
    strictPort: false,
    open: true,
    allowedHosts: [
      'prospects-drama-travis-weight.trycloudflare.com',
      'indicated-pairs-boots-edmonton.trycloudflare.com',
    ],
    // Seamlessly proxy API requests dynamically over to the Node.js backend
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: false,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
