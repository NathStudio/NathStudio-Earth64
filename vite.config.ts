import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { port: 5173 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
} as any);
