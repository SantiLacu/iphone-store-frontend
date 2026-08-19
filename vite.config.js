import { defineConfig } from 'vite';

const config = defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    lintOnBuildError: false,
  },
});

export default config;
