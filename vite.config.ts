import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

// base を相対パスにすることで、GitHub Pages のリポジトリ名に依存せず配信できる
export default defineConfig({
  base: './',
  plugins: [preact()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
