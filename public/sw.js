const CACHE_NAME = 'digital-agency-demo-v1'
const SHELL_ASSETS = ['/favicon.svg', '/app-icon.svg', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    const response = await fetch('/index.html')
    const html = await response.clone().text()
    await cache.put('/index.html', response)
    await cache.put('/', new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
    const bundledAssets = [...html.matchAll(/(?:src|href)="([^\"]+\.(?:js|css))"/g)]
      .map((match) => match[1])
      .filter((url) => url.startsWith('/'))
    await cache.addAll([...SHELL_ASSETS, ...bundledAssets])
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(async (response) => {
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME)
        await cache.put('/index.html', response.clone())
      }
      return response
    }).catch(() => caches.match('/index.html')))
    return
  }

  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then(async (response) => {
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME)
      await cache.put(request, response.clone())
    }
    return response
  })))
})
