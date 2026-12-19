import type { CardRating } from '../types/card.ts'
import type { LocalProfile } from './localProfile.ts'
import { emptyProfile } from './localProfile.ts'
import type { Snapshot } from './localDatabase.ts'
import { localDatabase } from './localDatabase.ts'

// Each operation reads the revision acknowledged by its predecessor. The database
// still checks that no other tab has changed it before committing.
export function localLearning(publish: (profile: LocalProfile) => void, factory?: IDBFactory, now = () => new Date()) {
  let revision: string | null = null
  let ready = false
  let pending = Promise.resolve()
  const answers = new Map<string, { cardId: string, rating: CardRating, saved: Promise<LocalProfile> }>()

  function enqueue(operation: () => Promise<Snapshot | null>, opening = false) {
    const saved = pending.then(async () => {
      if (!ready && !opening) throw new Error('Ouvre le stockage local avant de continuer.')
      const snapshot = await operation()
      revision = snapshot?.revision ?? null
      ready = true
      const profile = snapshot?.profile ?? emptyProfile()
      publish(profile)
      return profile
    })
    pending = saved.then(() => {}, () => {})
    return saved
  }

  function update(edit: (profile: LocalProfile) => void) {
    return enqueue(() => localDatabase(factory).update(revision, edit))
  }

  return {
    async reload() {
      await enqueue(() => {
        ready = false
        answers.clear()
        return localDatabase(factory).read()
      }, true)
    },
    update,
    async completeLesson(lessonId: string) {
      const saved = await update(profile => {
        if (!Object.hasOwn(profile.progress.completedLessons, lessonId)) {
          profile.progress.completedLessons[lessonId] = now().toISOString()
        }
        delete profile.drafts['lesson:' + lessonId]
      })
      return saved.progress
    },
    async reviewCard(cardId: string, rating: CardRating, requestId: string) {
      const prior = answers.get(requestId)
      if (prior) {
        if (prior.cardId !== cardId || prior.rating !== rating) throw new Error('Réponse déjà envoyée.')
        return (await prior.saved).progress
      }
      const saved = enqueue(() => {
        if (!revision) throw new Error('Termine la leçon avant ses cartes.')
        return localDatabase(factory).answer(revision, { cardId, rating, reviewedAt: now().toISOString() })
      })
      answers.set(requestId, { cardId, rating, saved })
      try {
        const profile = await saved
        // Only keep recent retries. Persisted due dates protect older submissions.
        if (answers.size > 5) answers.delete(answers.keys().next().value!)
        return profile.progress
      } catch (reason) {
        answers.delete(requestId)
        throw reason
      }
    },
  }
}
