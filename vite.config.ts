import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
  plugins: [react()],
  assetsInclude: ['**/*.xlsx', '**/*.xls', '**/*.xlsm'],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      // Proxy users backend requests
      // Strips only "users-backend" prefix, preserves /api/v2
      '/api/v2/users-backend': {
        target: env.VITE_API_USERS_BASE_URL || 'http://localhost:8002',
        changeOrigin: true,
        // Explicitly configure to forward all headers, especially Authorization
        configure: (proxy, _options) => {
          // Ensure all request headers are forwarded
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            // Copy all headers from the incoming request
            const headers = req.headers;
            Object.keys(headers).forEach((key) => {
              const value = headers[key];
              if (value && !proxyReq.getHeader(key)) {
                proxyReq.setHeader(key, value);
              }
            });
          });
          
          proxy.on('error', (err, _req, _res) => {
            console.log('Users backend proxy error', err);
          });
        },
        rewrite: (path) => {
          // Strip only "users-backend", keep /api/v2
          // Example: /api/v2/users-backend/users/me -> /api/v2/users/me
          return path.replace('/users-backend', '');
        },
      },
      // Proxy main backend requests
      // Strips only "main-backend" prefix, preserves /api/v2
      '/api/v2/main-backend': {
        target: env.VITE_API_BASE_URL || 'http://localhost:8001',
        changeOrigin: true,
        // Explicitly configure to forward all headers, especially Authorization
        configure: (proxy, _options) => {
          // Ensure all request headers are forwarded
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            // Copy all headers from the incoming request
            const headers = req.headers;
            Object.keys(headers).forEach((key) => {
              const value = headers[key];
              if (value && !proxyReq.getHeader(key)) {
                proxyReq.setHeader(key, value);
              }
            });
          });
          
          proxy.on('error', (err, _req, _res) => {
            console.log('Main backend proxy error', err);
          });
        },
        rewrite: (path) => {
          // Strip only "main-backend", keep /api/v2
          // Example: /api/v2/main-backend/organizations -> /api/v2/organizations
          return path.replace('/main-backend', '');
        },
      },
    },
  }
  }
})
