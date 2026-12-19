import { check, checkedDraft, emptyProfile, exact, record, validDate, validateProfile } from './localProfile.ts'
import type { LocalProfile } from './localProfile.ts'
import { deviceKeys } from './deviceData.ts'
import { decodeProgress } from './storage.ts'
import { reviewEventId } from './merge.ts'
import { decodeChallengeAttempt } from '../challenges/attemptModel.ts'

export type Preview = { profile: LocalProfile, warnings: string[], source: string }

function readDevice(profile: LocalProfile, uid: string, data: Record<string, unknown>, warnings: string[], cloud: boolean) {
  const keys = deviceKeys(uid)
  if (cloud && data[keys.progress] !== undefined) {
    try {
      const cache = decodeProgress(String(data[keys.progress]))
      const server = profile.progress
      const events = new Set(server.history.map(reviewEventId))
      if (Object.entries(cache.completedLessons).some(([id, date]) => server.completedLessons[id] !== date)
        || Object.entries(cache.cards).some(([id, card]) => server.cards[id]?.lastReviewedAt !== card.lastReviewedAt
          || server.cards[id]?.dueAt !== card.dueAt || server.cards[id]?.intervalDays !== card.intervalDays)
        || cache.history.some(event => !events.has(reviewEventId(event)))) {
        warnings.push('Le cache contient des données différentes. Seule la progression confirmée par le serveur sera restaurée.')
      }
    } catch { warnings.push('Cache illisible ignoré au profit du serveur.') }
  }
  let ignored = 0
  for (const [key, raw] of Object.entries(data)) {
    const kind = (['lesson', 'text', 'choices'] as const).find(name => key.startsWith(keys[name]))
    if (!kind) continue
    const name = kind + ':' + key.slice(keys[kind].length)
    try { profile.drafts[name] = checkedDraft(name, raw) } catch { ignored++ }
  }
  if (ignored) warnings.push(ignored + ' brouillon(s) incompatible(s) ignoré(s).')
}

function localPreferences(uid: string, data: Record<string, unknown>) {
  const keys = deviceKeys(uid)
  return {
    activeCourseId: data[keys.course] ?? 'docker-basics',
    dailyLessonGoal: Number(data[keys.goal] ?? 1),
  }
}

export function previewCache(raw: string, uid?: string, data: Record<string, string> = {}): Preview {
  const profile = emptyProfile()
  profile.progress = decodeProgress(raw)
  const warnings = ['Cache potentiellement incomplet. Les tentatives stockées sur le serveur en sont absentes.']
  if (uid) readDevice(profile, uid, data, warnings, false)
  const preferences = uid ? localPreferences(uid, data) : profile.preferences
  return { profile: validateProfile({ ...profile, preferences }), warnings, source: 'Cache de cet appareil' }
}

function previewAccount(input: Record<string, unknown>): Preview {
  const server = record(input.server)
  const uid = record(server.account).uid
  check(server.version === 1 && typeof uid === 'string' && uid.length && Array.isArray(server.documents))
  const data = record(input.localDeviceData)
  const profile = emptyProfile()
  const { progress } = profile
  const warnings: string[] = []
  const paths = new Set<string>()
  const events = new Set<string>()
  let preferences: unknown = localPreferences(uid, data)
  let ignored = 0
  for (const item of server.documents) {
    const doc = record(item)
    const path = doc.path
    check(typeof path === 'string' && !paths.has(path))
    paths.add(path)
    if (path === '/settings/learning') {
      const { version, ...settings } = record(doc.data)
      check(version === 1)
      if (data[deviceKeys(uid).course] !== undefined && (record(preferences).activeCourseId !== settings.activeCourseId
        || record(preferences).dailyLessonGoal !== settings.dailyLessonGoal)) warnings.push('Préférences divergentes, celles du serveur sont retenues.')
      preferences = settings
      continue
    }
    const match = /^\/(lessons|cards|reviews|challengeAttempts)\/([^/]+)$/.exec(path)
    if (!match) { ignored++; continue }
    const [, collection, id] = match
    check(!Object.hasOwn(Object.prototype, id))
    const value = record(doc.data)
    if (collection === 'lessons') {
      check(validDate(value.completedAt))
      progress.completedLessons[id] = value.completedAt
    } else if (collection === 'cards') {
      check(value.cardId === id)
      Object.assign(progress.cards, { [id]: value })
    } else if (collection === 'reviews') {
      const [event] = decodeProgress(JSON.stringify({ ...emptyProfile().progress, history: [value] })).history
      const key = reviewEventId(event)
      if (!events.has(key)) progress.history.push(event)
      events.add(key)
    } else {
      const attempt = decodeChallengeAttempt(id, value)
      check(attempt)
      profile.attempts.push(attempt)
    }
  }
  progress.history.sort((a, b) => Date.parse(a.reviewedAt) - Date.parse(b.reviewedAt))
  if (ignored) warnings.push(ignored + ' document(s) hors progression exclus.')
  readDevice(profile, uid, data, warnings, true)
  return { profile: validateProfile({ ...profile, preferences }), warnings, source: 'Export de compte' }
}

export function previewBackup(raw: string): Preview {
  const input = record(JSON.parse(raw))
  if (Object.hasOwn(input, 'format')) {
    exact(input, ['format', 'version', 'exportedAt', 'profile'])
    check(input.format === 'memstack.local' && input.version === 1 && validDate(input.exportedAt))
    return { profile: validateProfile(input.profile), warnings: [], source: 'Sauvegarde locale' }
  }
  if (Object.hasOwn(input, 'server')) return previewAccount(input)
  return previewCache(raw)
}
