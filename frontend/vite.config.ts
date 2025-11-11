/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // Bind to all interfaces for WAN access
    port: 5173,      // Vite default port, accessed via Python proxy
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'wan.tesseractworkshop.com'
    ],
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, res) => {
            console.log('Proxy error (backend unreachable):', err.message);
            if (res.writeHead && !res.headersSent) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                success: false,
                code: 503,
                messages: ['Backend service unavailable']
              }));
            }
          });
          
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            // Log backend health check responses
            if (req.url?.includes('/health')) {
              const isDebug = process.env.DEBUG?.includes('vite');
              const status = proxyRes.statusCode;
              
              // Always log non-200 responses, log 200 only in debug mode
              if (status !== 200 || isDebug) {
                console.log(`Backend health check: ${status} ${proxyRes.statusMessage}`);
              }
            }
          });
        }
      }
    }
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    reporters: [
      [
        'default',
        {
          summary: false
        }
      ]
    ]
  }
})
