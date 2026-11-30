import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Веб-демо одним HTML-файлом (для показа инвесторам/тестерам по ссылке).
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  build: { outDir: 'dist-demo', target: 'es2020' },
});
