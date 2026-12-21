import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

const DOM_TAGS = new Set([
  'a', 'article', 'aside', 'b', 'blockquote', 'br', 'button', 'canvas', 'circle', 'code',
  'dd', 'div', 'dl', 'dt', 'em', 'footer', 'form', 'g', 'h1', 'h2', 'h3', 'header', 'i',
  'img', 'input', 'label', 'li', 'line', 'main', 'nav', 'ol', 'option', 'p', 'path',
  'picture', 'polyline', 'rect', 'section', 'select', 'small', 'source', 'span', 'strong',
  'style', 'sup', 'svg', 'textarea', 'ul',
])

// Source-location attributes belong on DOM elements, not Three.js scene objects.
export default defineConfig({
  base: '/',
  plugins: [inspectAttr({
    predicate: (node) => node.type === 'JSXElement'
      && node.openingElement.name.type === 'JSXIdentifier'
      && DOM_TAGS.has(node.openingElement.name.name),
  }), react()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
