// Rollback only: publish as sw.js with a build that no longer registers a worker.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const prefix = 'memstack-offline:' + self.registration.scope + ':'
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(prefix)).map(name => caches.delete(name)))
    await self.registration.unregister()
  })())
})
