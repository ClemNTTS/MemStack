import { catalogCards, catalogCourses, catalogLessons } from '../data/catalog/index.ts'
import { getChallengeVersion } from '../data/challenges.ts'
import { decodeChallengeAttempt } from '../challenges/attemptModel.ts'
import { restoreLessonHistory } from '../lesson/lessonDraft.ts'
import { decodeLearningPreferences } from './preferenceModel.ts'
import { decodeProgress, emptyProgress } from './storage.ts'
import { reviewEventId } from './merge.ts'
import type { LearningProgress } from '../types/progress.ts'
import type { LearningPreferences } from './preferenceModel.ts'
import type { ChallengeAttempt } from '../types/challenge.ts'

export type LocalProfile = {
  progress: LearningProgress
  preferences: LearningPreferences
  attempts: ChallengeAttempt[]
  // No account IDs in keys. Keep historical versions separate.
  drafts: Record<string, string>
}

export function emptyProfile(): LocalProfile {
  return {
    progress: emptyProgress(),
    preferences: { activeCourseId: 'docker-basics', dailyLessonGoal: 1 },
    attempts: [],
    drafts: {},
  }
}

const courseIds = new Set(catalogCourses.map(course => course.id))
const lessonById = new Map(catalogLessons.map(lesson => [lesson.id, lesson]))
export const cardLessons = new Map(catalogLessons.flatMap(lesson =>
  lesson.cardIds.map(id => [id, lesson.id] as const)))
const cardIds = new Set(catalogCards.map(card => card.id))

export function check(valid: unknown): asserts valid {
  if (!valid) throw new Error('Sauvegarde invalide ou incompatible. Aucune donnée remplacée.')
}

export function record(value: unknown): Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value))
  return value as Record<string, unknown>
}

export function exact(value: unknown, fields: string[]) {
  const item = record(value)
  check(Object.keys(item).length === fields.length && fields.every(field => Object.hasOwn(item, field)))
  return item
}

export function validDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString() === value
}

export function checkedDraft(key: string, raw: unknown): string {
  check(typeof raw === 'string')
  const data = record(JSON.parse(raw))
  const [kind, id, version] = key.split(':')
  if (kind === 'lesson') {
    const lesson = lessonById.get(id)
    check(lesson && key === 'lesson:' + id && data.version === 1)
    exact(data, ['version', 'history'])
    const history = restoreLessonHistory(lesson, raw)
    check(JSON.stringify(history) === JSON.stringify(data.history))
    return JSON.stringify({ version: 1, history })
  }
  const challenge = getChallengeVersion(id, Number(version))
  check(challenge && key === [kind, id, challenge.version].join(':'))
  if (kind === 'choices') {
    check(challenge.questions)
    for (const [questionId, choice] of Object.entries(data)) {
      const question = challenge.questions.find(item => item.id === questionId)
      check(question?.options.some(option => option.id === choice))
    }
  } else {
    check(kind === 'text')
    exact(data, ['observations', 'actions'])
    check(Object.values(data).every(field => typeof field === 'string' && field.length <= 2000))
  }
  return JSON.stringify(data)
}

export function validateProfile(input: unknown): LocalProfile {
  const profile = exact(input, ['progress', 'preferences', 'attempts', 'drafts'])
  const progress = decodeProgress(JSON.stringify(exact(profile.progress, ['version', 'completedLessons', 'cards', 'history'])))
  for (const [id, date] of Object.entries(progress.completedLessons)) check(lessonById.has(id) && validDate(date))
  for (const [id, card] of Object.entries(progress.cards)) {
    exact(card, ['cardId', 'intervalDays', 'lastReviewedAt', 'dueAt'])
    check(cardIds.has(id) && validDate(card.lastReviewedAt) && validDate(card.dueAt)
      && Date.parse(card.dueAt) > Date.parse(card.lastReviewedAt))
  }
  const events = new Set<string>()
  for (const event of progress.history) {
    exact(event, ['cardId', 'rating', 'reviewedAt', 'kind'])
    check(cardIds.has(event.cardId) && validDate(event.reviewedAt) && !events.has(reviewEventId(event)))
    events.add(reviewEventId(event))
  }
  const preferences = decodeLearningPreferences({
    version: 1, ...exact(profile.preferences, ['activeCourseId', 'dailyLessonGoal']),
  }, courseIds)
  check(Array.isArray(profile.attempts))
  const ids = new Set<string>()
  const attempts = profile.attempts.map(entry => {
    const { id, ...data } = record(entry)
    check(typeof id === 'string' && !ids.has(id))
    const attempt = decodeChallengeAttempt(id, data)
    check(attempt)
    ids.add(id)
    return attempt
  })
  const drafts = Object.fromEntries(Object.entries(record(profile.drafts)).map(([key, raw]) => [key, checkedDraft(key, raw)]))
  return { progress, preferences, attempts, drafts }
}

export function serializeBackup(profile: LocalProfile, exportedAt = new Date().toISOString()) {
  check(validDate(exportedAt))
  return JSON.stringify({ format: 'memstack.local', version: 1, exportedAt, profile: validateProfile(profile) })
}
