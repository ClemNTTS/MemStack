import type { LocalProfile } from './localProfile.ts'
import { cardLessons, check, emptyProfile, validDate, validateProfile } from './localProfile.ts'
import { scheduleReview } from '../review/schedule.ts'
import type { CardResult } from '../types/card.ts'

export type Snapshot = { profile: LocalProfile, revision: string, lastExport: string | null, exportedRevision: string | null }
const storeName = 'profiles'
const key = 'personal'

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open('memstack.local', 2)
    let blocked = false
    request.onblocked = () => {
      blocked = true
      reject(new Error('Ferme les autres onglets MemStack avant de réessayer.'))
    }
    request.onupgradeneeded = event => {
      if (blocked) request.transaction?.abort()
      else if (event.oldVersion === 0) request.result.createObjectStore(storeName)
      else {
        // v1 only retained the date until the next edit, so it belonged to that revision.
        const store = request.transaction!.objectStore(storeName)
        const read = store.get(key)
        read.onsuccess = () => {
          if (read.result !== undefined) store.put({
            ...read.result, exportedRevision: read.result.lastExport ? read.result.revision : null,
          }, key)
        }
      }
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      if (blocked) db.close()
      else resolve(db)
    }
  })
}

function decodeSnapshot(value: unknown): Snapshot | null {
  if (value === undefined) return null
  const snapshot = value as Snapshot
  check(snapshot && typeof snapshot.revision === 'string'
    && (snapshot.exportedRevision === null || typeof snapshot.exportedRevision === 'string')
    && (snapshot.lastExport === null || validDate(snapshot.lastExport)))
  return { ...snapshot, profile: validateProfile(snapshot.profile) }
}

// Read, compare and write inside the same transaction. No async gap between
// the read callback and put, and never acknowledge before oncomplete.
export function localDatabase(factory: IDBFactory = indexedDB) {
  async function transact(change?: (current: Snapshot | null) => Snapshot | null) {
    const db = await openDatabase(factory)
    try {
      return await new Promise<Snapshot | null>((resolve, reject) => {
        const tx = db.transaction(storeName, change ? 'readwrite' : 'readonly')
        const store = tx.objectStore(storeName)
        let result: Snapshot | null = null
        let failure: unknown
        tx.oncomplete = () => resolve(result)
        tx.onabort = () => reject(failure ?? tx.error ?? new Error('Écriture locale interrompue.'))
        const request = store.get(key)
        request.onsuccess = () => {
          try {
            result = decodeSnapshot(request.result)
            if (!change) return
            result = change(result)
            if (result === null) store.delete(key)
            else store.put(result, key)
          } catch (error) {
            failure = error
            tx.abort()
          }
        }
      })
    } finally { db.close() }
  }

  function verify(current: Snapshot | null, revision: string | null) {
    if ((current?.revision ?? null) !== revision) throw new Error('Profil modifié dans un autre onglet. Recharge les données.')
  }

  return {
    read: () => transact(),
    restore(profile: LocalProfile, revision: string | null) {
      const validated = validateProfile(profile)
      return transact(current => {
        verify(current, revision)
        if (current && current.exportedRevision !== current.revision) throw new Error('Exporte le profil actuel avant de le remplacer.')
        return { profile: validated, revision: crypto.randomUUID(), lastExport: null, exportedRevision: null }
      })
    },
    markExported(revision: string, date: string) {
      check(validDate(date))
      return transact(current => {
        verify(current, revision)
        check(current)
        return { ...current, lastExport: date, exportedRevision: revision }
      })
    },
    reset(revision: string) {
      return transact(current => {
        verify(current, revision)
        check(current && current.exportedRevision === revision)
        return null
      })
    },
    update(revision: string | null, edit: (profile: LocalProfile) => void) {
      return transact(current => {
        verify(current, revision)
        const profile = current?.profile ?? emptyProfile()
        check(edit(profile) === undefined)
        return { profile: validateProfile(profile), revision: crypto.randomUUID(),
          lastExport: current?.lastExport ?? null, exportedRevision: current?.exportedRevision ?? null }
      })
    },
    answer(revision: string, result: CardResult) {
      return transact(current => {
        verify(current, revision)
        check(current && validDate(result.reviewedAt))
        const { progress } = current.profile
        const lesson = cardLessons.get(result.cardId)
        const previous = progress.cards[result.cardId]
        check(lesson && progress.completedLessons[lesson])
        check(!previous || Date.parse(previous.dueAt) <= Date.parse(result.reviewedAt))
        progress.cards[result.cardId] = scheduleReview(result, previous)
        progress.history.push({ ...result, kind: previous ? 'review' : 'new' })
        return { ...current, profile: validateProfile(current.profile), revision: crypto.randomUUID() }
      })
    },
  }
}
