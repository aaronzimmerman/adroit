// The explorer as a library another app bundles (adroit/react): one module, React left to the host.
// @DecisionRef ui:hosted-by-any-app
import * as path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  resolve: { alias: { 'adroit/shared': path.join(import.meta.dirname, '../shared/src/index.ts') } },
  build: {
    outDir: 'dist-lib',
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index' },
    rollupOptions: { external: ['react', 'react-dom', 'react/jsx-runtime'] },
  },
});
