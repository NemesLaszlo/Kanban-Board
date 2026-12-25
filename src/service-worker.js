/*
 * Keeps the app usable without a network. The build fills in the version and the files (see vite.config.ts).
 * Everything comes from the cache of one version, so that a page never mixes files of two versions.
 */
// With the folder in the name, because two copies of the app can live on the same domain.
const PREFIX = `kanban-board:${new URL(self.registration.scope).pathname}:`
const CACHE = `${PREFIX}__VERSION__`
const FILES = ['__FILES__']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Other apps can live on the same domain: leave their caches alone.
      .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  )
})

// The page asks for this when it opens while a new version waits, and when the user chooses Reload (src/lib/updates.ts).
self.addEventListener('message', (event) => {
  if (event.data === 'activate') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const { pathname } = new URL(request.url)
  const folder = new URL(self.registration.scope).pathname
  const isApp = request.mode === 'navigate' && (pathname === folder || pathname === `${folder}index.html`)
  event.respondWith(
    caches.open(CACHE)
      // Some servers answer with "Vary: Origin", and then a file would not be found again without ignoreVary.
      .then((cache) => cache.match(isApp ? './' : request, { ignoreSearch: true, ignoreVary: true }))
      .then((cached) => cached ?? fetch(request)),
  )
})
