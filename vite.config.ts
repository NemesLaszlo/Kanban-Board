// How the app is built. The two plugins below add the content security policy and the service worker to the build.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The page loads nothing from other servers and sends nothing to them. The drag and drop library writes a <style>.
const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
  "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ')

/** Only in the build: the development server needs inline scripts. */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
    ],
  }
}

/** Writes sw.js with the list of files to keep for work without a network. A new build has a new cache. */
function serviceWorker(): Plugin {
  const publicFiles = ['theme.js', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest']
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = ['./', ...Object.keys(bundle).filter((file) => file !== 'index.html'), ...publicFiles].sort()
      const hash = createHash('sha256').update(files.join())
      for (const file of publicFiles) hash.update(readFileSync(`public/${file}`))
      const page = bundle['index.html']
      if (page?.type === 'asset') hash.update(page.source)
      const source = readFileSync('src/service-worker.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace("['__FILES__']", JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  // Relative addresses: the build works in any folder, such as /Kanban-Board/ on GitHub Pages.
  base: './',
  plugins: [react(), tailwindcss(), contentSecurityPolicy(), serviceWorker()],
  test: { include: ['tests/unit/**/*.test.ts'] },
})
