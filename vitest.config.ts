import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['apps/**/*.{test,spec}.{ts,tsx}', 'packages/**/*.{test,spec}.ts'],
    environment: 'node',
    cacheDir: '/tmp/vitest-cache',
  },
  vite: {
    cacheDir: '/tmp/vite-cache',
  },
});
