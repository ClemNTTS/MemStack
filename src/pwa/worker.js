// scripts/offline-build.ts supplies version and entries from the final output.
const scope = self.registration.scope
const prefix = 'memstack-offline:' + scope + ':'
const cacheName = prefix + version
const assets = new Map(entries.map(([path, integrity]) => [new URL(path, scope).href, integrity]))

async function download() {
  const cache = await caches.open(cacheName)
  // An interrupted download or a mixed deployment must not install a partial release.
  await cache.addAll([...assets].map(([url, integrity]) =>
    new Request(url, { integrity, cache: 'reload', redirect: 'error' })))
}

async function complete() {
  const cache = await caches.open(cacheName)
  const downloaded = new Set((await cache.keys()).map(request => request.url))
  return [...assets.keys()].every(url => downloaded.has(url))
}

self.addEventListener('install', event => {
  event.waitUntil(download().catch(async error => {
    await caches.delete(cacheName)
    throw error
  }))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)))
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  url.hash = ''
  if (request.mode === 'navigate') {
    url.search = ''
    if (url.href === new URL('index.html', scope).href) url.href = scope
  }
  if (!assets.has(url.href)) return
  event.respondWith(caches.match(url.href, { cacheName }).then(response => response || fetch(request)))
})

async function handle(command) {
  if (command === 'activate') {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (windows.filter(client => client.url.startsWith(scope)).length > 1) return 'other-tabs'
    if (!await complete()) return 'incomplete'
    await self.skipWaiting()
    return 'activating'
  }
  if (command === 'repair') await download()
  return await complete() ? 'ready' : 'incomplete'
}

self.addEventListener('message', event => {
  const port = event.ports[0]
  if (!port || !event.source?.url.startsWith(scope)) return
  event.waitUntil(handle(event.data).then(value => port.postMessage(value), () => port.postMessage('failed')))
})
