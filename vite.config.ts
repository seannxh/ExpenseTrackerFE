import { defineConfig, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

/** Moves the app's stylesheet below the opening screen in index.html, so that screen shows before it has loaded. */
const openingFirst: Plugin = {
  name: 'opening-first',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const styles = html.match(/<link rel="stylesheet"[^>]*assets\/[^>]*>/g) ?? []
      if (!styles.length || !html.includes('<!-- app styles -->')) throw new Error('index.html: app styles not found')
      return styles.reduce((page, link) => page.replace(link, ''), html).replace('<!-- app styles -->', styles.join('\n    '))
    },
  },
}

export default defineConfig({
  plugins: [
    tailwindcss(),
    openingFirst,
  ],
  resolve: { alias: { '@': '/src' } },
  build: { target: 'es2022' }, // top-level await in main.tsx
  server: {
    port: 3000,
  },
})