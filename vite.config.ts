import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Основная сборка: dist/ потом копируется в нативные проекты через `npx cap sync`.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: 'dist', target: 'es2020' },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
