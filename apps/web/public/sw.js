const CACHE_NAME = 'digital-agency-demo-v4'
const SHELL_ASSETS = ['/favicon.svg', '/app-icon.svg', '/manifest.webmanifest', '/theme-init.js']
const STATIC_ASSET_PREFIXES = ['/assets/', '/fonts/']

function isApiRequest(url) {
  return url.pathname === '/api' || url.pathname.startsWith('/api/')
}

function isSensitiveRequest(request, url) {
  if (request.headers.has('authorization')) return true
  const accept = request.headers.get('accept') || ''
  if (accept.includes('text/event-stream')) return true
  if (url.pathname.endsWith('/stream')) return true
  return false
}

function isCacheableStatic(url) {
  return (
    STATIC_ASSET_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
    SHELL_ASSETS.includes(url.pathname)
  )
}

async function cacheResponse(request, response) {
  if (!response || !response.ok || response.type !== 'basic') return
  const cacheControl = response.headers.get('cache-control') || ''
  if (cacheControl.includes('no-store')) return
  const cache = await caches.open(CACHE_NAME)
  await cache.put(request, response.clone())
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      try {
        const response = await fetch('/index.html', { cache: 'reload' })
        if (response.ok) {
          const html = await response.clone().text()
          await cache.put('/index.html', response.clone())
          await cache.put(
            '/',
            new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
          )
          const bundledAssets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)]
            .map((match) => match[1])
            .filter((url) => url.startsWith('/'))
          await Promise.allSettled(bundledAssets.map((url) => cache.add(url)))
        }
      } catch {
        /* Installing offline keeps the existing shell if any. */
      }
      await Promise.allSettled(SHELL_ASSETS.map((url) => cache.add(url)))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (isApiRequest(url) || isSensitiveRequest(request, url)) return
  if (request.headers.has('range')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok && (response.headers.get('content-type') || '').includes('text/html')) {
            await cacheResponse(new Request('/index.html'), response.clone())
            await cacheResponse(new Request('/'), response.clone())
          }
          return response
        })
        .catch(async () => (await caches.match('/index.html')) || Response.error()),
    )
    return
  }

  if (!isCacheableStatic(url)) return

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request).then(async (response) => {
        await cacheResponse(request, response)
        return response
      })
    }),
  )
})
