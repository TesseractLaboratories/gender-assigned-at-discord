/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // Bind to all interfaces for WAN access
    port: 5173,      // Vite default port, accessed via Python proxy
    https: {
      key: fs.readFileSync('../dev-certs/server.key'),
      cert: fs.readFileSync('../dev-certs/server.crt')
    },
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
      }
    }
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  }
})
