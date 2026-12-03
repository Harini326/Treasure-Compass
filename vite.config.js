import { defineConfig } from 'vite';

export default defineConfig({
  base: '/Treasure-Compass/',
  server: {
    port: 5173,
    open: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
