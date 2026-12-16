import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run build:preview` makes a presenter-only build (no live voting) with relative paths,
// so it can be opened from any folder or hosted as a static preview.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'preview-present' ? './' : '/',
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: { target: 'es2022', sourcemap: mode !== 'preview-present', outDir: mode === 'preview-present' ? 'dist-preview' : 'dist' }
}));
