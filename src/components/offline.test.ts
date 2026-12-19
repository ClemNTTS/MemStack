import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { writeOfflineWorker } from '../../scripts/offline-build.ts'

const scope = 'https://example.test/MemStack/'
const prefix = 'memstack-offline:' + scope + ':'

function emulation() {
  const cachesByName = new Map<string, Map<string, string>>()
  const files = new Map<string, string>()
  const listeners: Record<string, (event: unknown) => void> = {}
  let tabs = 1
  let skipped = false
  let retired = false
  const harness = {
    self: {
      registration: { scope, unregister: async () => { retired = true } },
      clients: { claim: async () => {}, matchAll: async () => Array(tabs).fill({ url: scope }) },
      skipWaiting: async () => { skipped = true },
      addEventListener(name: string, handler: (event: unknown) => void) { listeners[name] = handler },
    },
    caches: {
      async open(name: string) {
        if (!cachesByName.has(name)) cachesByName.set(name, new Map())
        const cache = cachesByName.get(name)!
        return {
          async addAll(requests: Request[]) {
            for (const request of requests) {
              const content = files.get(request.url)
              if (!content) throw new Error('offline')
              assert.equal(request.integrity, 'sha256-' + createHash('sha256').update(content).digest('base64'))
              cache.set(request.url, content)
            }
          },
          async keys() { return [...cache.keys()].map(url => ({ url })) },
        }
      },
      async match(url: string, { cacheName }: { cacheName: string }) { return cachesByName.get(cacheName)?.get(url) },
      async keys() { return [...cachesByName.keys()] },
      async delete(name: string) { return cachesByName.delete(name) },
    },
    URL, Request, fetch: async () => { throw new Error('offline') },
  }
  function event(type: string, values: object = {}) {
    let task: Promise<unknown> | undefined
    const accept = (pending: Promise<unknown>) => { task = pending }
    listeners[type]({ ...values, waitUntil: accept, respondWith: accept })
    return task
  }
  return {
    files, cachesByName, event,
    load(source: string) { runInNewContext(source, { ...harness }) },
    fetch(path: string, mode = 'navigate') {
      return event('fetch', { request: { url: scope + path, headers: new Headers(), method: 'GET', mode } })
    },
    async send(data: string, count = 1) {
      tabs = count
      let reply = ''
      await event('message', { source: { url: scope }, data, ports: [{ postMessage(value: string) { reply = value } }] })
      return reply
    },
    skipped: () => skipped, retired: () => retired,
  }
}

test('complete offline releases cover cold launches, unseen assets and interrupted upgrades', async t => {
  const output = mkdtempSync(join(tmpdir(), 'memstack-offline-'))
  t.after(() => rmSync(output, { recursive: true, force: true }))
  const browser = emulation()
  const { files, cachesByName } = browser
  function build(content: string) {
    writeFileSync(join(output, 'index.html'), content)
    files.set(scope, content)
    const result = writeOfflineWorker(output)
    assert.deepEqual(result.files, ['assets/lazy.js', 'index.html', 'memo/illustration.webp'])
    browser.load(readFileSync(join(output, 'sw.js'), 'utf8'))
  }
  for (const path of ['assets/lazy.js', 'memo/illustration.webp']) {
    mkdirSync(join(output, path.split('/')[0]))
    writeFileSync(join(output, path), path)
    files.set(scope + path, path)
  }
  build('v1')
  await browser.event('install')
  await browser.event('activate')
  assert.equal(await browser.send('status'), 'ready')
  assert.equal(await browser.fetch('?src=pwa#/today'), 'v1')
  assert.equal(await browser.fetch('index.html#/challenges'), 'v1')
  assert.equal(await browser.fetch('assets/lazy.js', 'cors'), 'assets/lazy.js')
  assert.equal(await browser.fetch('memo/illustration.webp', 'no-cors'), 'memo/illustration.webp')
  assert.equal(browser.fetch('unrelated'), undefined)
  const previous = [...cachesByName.keys()][0]
  cachesByName.get(previous)!.delete(scope + 'assets/lazy.js')
  assert.equal(await browser.send('status'), 'incomplete')
  assert.equal(await browser.send('repair'), 'ready')
  build('v2')
  files.delete(scope + 'memo/illustration.webp')
  await assert.rejects(browser.event('install')!, /offline/)
  assert.deepEqual([...cachesByName.keys()], [previous])
  assert.equal(cachesByName.get(previous)?.get(scope), 'v1')
  files.set(scope + 'memo/illustration.webp', 'memo/illustration.webp')
  await browser.event('install')
  assert.equal(await browser.send('activate', 2), 'other-tabs')
  assert.equal(browser.skipped(), false)
  assert.equal(await browser.send('activate'), 'activating')
  assert.equal(browser.skipped(), true)
  await browser.event('activate')
  assert.equal(cachesByName.has(previous), false)
  assert.equal(await browser.fetch(''), 'v2')
})

test('retirement unregisters the worker and preserves caches from other scopes', async () => {
  const browser = emulation()
  browser.cachesByName.set(prefix + 'old', new Map())
  browser.cachesByName.set('memstack-offline:https://example.test/:old', new Map())
  browser.cachesByName.set('unrelated', new Map())
  browser.load(readFileSync(new URL('../../scripts/retire-worker.js', import.meta.url), 'utf8'))
  await browser.event('install')
  await browser.event('activate')
  assert.equal(browser.skipped(), true)
  assert.equal(browser.retired(), true)
  assert.equal(browser.cachesByName.size, 2)
  assert.equal(browser.cachesByName.has(prefix + 'old'), false)
})
