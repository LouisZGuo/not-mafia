import { defineConfig } from 'vite';
import { reactRouter } from '@react-router/dev/vite';
import { resolve } from 'path';

export default defineConfig({
  plugins: [reactRouter()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './app'),
    },
  },
});
