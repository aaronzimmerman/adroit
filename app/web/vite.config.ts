/// <reference types="vitest/config" />
// @DecisionRef eng:react-with-vite — the view builds with Vite and its React plugin.
import * as path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  resolve: { alias: { 'adroit/shared': path.join(import.meta.dirname, '../shared/src/index.ts') } },
  server: {
    proxy: {
      // dev convenience: the thin server owns the files; vite only serves the view
      '/api': 'http://localhost:4181',
    },
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
  },
});
