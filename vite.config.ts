import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  plugins: [
    tailwindcss(),
  ],
  resolve: { alias: { '@': '/src' } },
  build: { target: 'es2022' }, // top-level await in main.tsx
  server: {
    port: 3000,
  },
})