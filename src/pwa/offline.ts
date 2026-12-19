import { useSyncExternalStore } from 'react'

type Status = 'dev' | 'unsupported' | 'checking' | 'ready' | 'waiting' | 'failed' | 'incomplete' | 'other-tabs'
type Reply = 'ready' | 'failed' | 'incomplete' | 'other-tabs' | 'activating'
const enabled = import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext
const scope = new URL(import.meta.env.BASE_URL, window.location.href).href
const listeners = new Set<() => void>()
let status: Status = !import.meta.env.PROD ? 'dev' : enabled ? 'checking' : 'unsupported'
let registration: ServiceWorkerRegistration | undefined
let generation = 0

function publish(value: Status) {
  status = value
  for (const listener of listeners) listener()
}

function send(worker: ServiceWorker, command: 'status' | 'repair' | 'activate'): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel()
    const timeout = window.setTimeout(() => {
      channel.port1.close()
      reject(new Error('Worker timeout'))
    }, command === 'repair' ? 120000 : 10000)
    channel.port1.onmessage = event => {
      window.clearTimeout(timeout)
      channel.port1.close()
      resolve(event.data)
    }
    worker.postMessage(command, [channel.port2])
  })
}

// Query the actual cache after activation, including on an offline cold start.
async function inspect() {
  const ticket = ++generation
  const worker = registration?.waiting ?? registration?.active
  if (!worker || registration?.installing || worker.state === 'activating') return
  const result = await send(worker, 'status').catch(() => 'failed' as const)
  if (ticket !== generation) return
  if (result === 'ready') publish(worker === registration?.waiting ? 'waiting' : 'ready')
  else publish(result === 'incomplete' ? 'incomplete' : 'failed')
}

function watchInstall() {
  const worker = registration?.installing
  if (!worker) return
  ++generation
  publish('checking')
  worker.onstatechange = () => {
    if (worker.state === 'redundant' && !registration?.waiting && !registration?.installing) publish('failed')
    if (worker.state === 'installed' || worker.state === 'activated') void inspect()
  }
}

async function start() {
  try {
    const existing = await navigator.serviceWorker.getRegistration(scope)
    registration = existing?.scope === scope && (existing.active || existing.waiting || existing.installing) ? existing
      : await navigator.serviceWorker.register(new URL('sw.js', scope), { scope, updateViaCache: 'none' })
    registration.onupdatefound = watchInstall
    watchInstall()
    if (registration.active?.state === 'activating') registration.active.onstatechange = () => void inspect()
    await inspect()
  } catch { publish('failed') }
}

if (enabled) {
  navigator.serviceWorker.addEventListener('controllerchange', () => { void inspect() })
  void start()
}

export async function checkOffline() {
  const repair = status === 'incomplete'
  publish('checking')
  if (!registration || (!registration.active && !registration.waiting)) return start()
  try {
    const worker = registration.waiting ?? registration.active
    if (repair && worker) await send(worker, 'repair')
    if (!registration.waiting) await registration.update()
    await inspect()
  } catch {
    if (!navigator.onLine && registration.active) await inspect()
    else publish('failed')
  }
}

export async function applyUpdate() {
  const worker = registration?.waiting
  if (!worker) return inspect()
  const page = window.location.href
  publish('checking')
  const reload = () => {
    if (window.location.href === page) window.location.reload()
  }
  navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true })
  const result = await send(worker, 'activate').catch(() => 'failed' as const)
  if (result !== 'activating') {
    navigator.serviceWorker.removeEventListener('controllerchange', reload)
    publish(result === 'other-tabs' || result === 'incomplete' ? result : 'failed')
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  if (status === 'ready') void inspect()
  return () => { listeners.delete(notify) }
}

export function useOfflineStatus() {
  return useSyncExternalStore(subscribe, () => status)
}
