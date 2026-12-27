import * as path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { 'adroit/shared': path.join(import.meta.dirname, '../shared/src/index.ts') } },
  test: {
    include: ['test/**/*.test.ts'],
    // Git fixture setup is I/O heavy; keep a generous but bounded timeout.
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
