import assert from 'node:assert/strict'
import test from 'node:test'
import { IDBFactory } from 'fake-indexeddb'
import { catalogLessons } from '../data/catalog/index.ts'
import { createLearningQueue } from '../review/catalogPlan.ts'
import { localLearning } from './localLearning.ts'
import { localDatabase } from './localDatabase.ts'
import { emptyProfile, serializeBackup } from './localProfile.ts'
import { previewBackup } from './localImport.ts'
import { learningRewards } from './gamification.ts'

const lessons = catalogLessons.slice(0, 2)
const first = lessons[0]
const draftKey = 'lesson:' + first.id
const draft = JSON.stringify({ version: 1, history: [{ id: first.firstStepId }] })
const start = new Date('2026-10-24T11:15:00.000Z')

test('a fresh browser can finish two lessons, reopen and review six cards in explicit batches of five and one', async () => {
  const factory = new IDBFactory()
  let profile = emptyProfile()
  let now = start
  const open = () => localLearning(value => { profile = value }, factory, () => now)
  let session = open()
  await session.reload()
  assert.equal(await localDatabase(factory).read(), null)
  await session.update(next => {
    next.drafts[draftKey] = draft
    next.preferences.dailyLessonGoal = 4
  })
  session = open()
  await session.reload()
  assert.equal(profile.drafts[draftKey], draft)
  assert.equal(profile.preferences.dailyLessonGoal, 4)
  for (const lesson of lessons) {
    await session.completeLesson(lesson.id)
    for (const id of lesson.cardIds) await session.reviewCard(id, 'recalled', 'new-' + id)
  }
  assert.equal(profile.drafts[draftKey], undefined)
  assert.equal(profile.progress.history.length, 6)
  assert.equal(learningRewards(profile.progress, now).xp, 70)
  assert.equal(createLearningQueue(profile.progress, 'reviews', now).length, 0)
  await assert.rejects(session.reviewCard(first.cardIds[0], 'forgotten', 'early'))
  now = new Date(start.getTime() + 86400000)
  session = open()
  await session.reload()
  const batch = createLearningQueue(profile.progress, 'reviews', now)
  assert.equal(batch.length, 5)
  for (const { card } of batch) await session.reviewCard(card.id, 'recalled', 'due-' + card.id)
  const next = createLearningQueue(profile.progress, 'reviews', now)
  assert.equal(next.length, 1)
  await session.reviewCard(next[0].card.id, 'forgotten', 'last')
  assert.equal(createLearningQueue(profile.progress, 'reviews', now).length, 0)
  assert.equal(profile.progress.history.length, 12)
  await session.completeLesson(first.id)
  assert.equal(profile.progress.completedLessons[first.id], start.toISOString())
  const restored = previewBackup(serializeBackup(profile)).profile
  assert.deepEqual(restored, profile)
  const rewards = learningRewards(restored.progress, now)
  assert.equal(rewards.currentStreak, 2)
  assert.equal(rewards.xp, 100)
})

test('queued edits do not clobber one another and concurrent retries create one event', async () => {
  const session = localLearning(() => {}, new IDBFactory(), () => start)
  await session.reload()
  const [, , saved] = await Promise.all([
    session.update(next => { next.preferences.dailyLessonGoal = 2 }),
    session.completeLesson(first.id),
    session.update(next => { next.preferences.activeCourseId = 'http-basics' }),
  ])
  assert.equal(saved.preferences.dailyLessonGoal, 2)
  assert.ok(saved.progress.completedLessons[first.id])
  const send = () => session.reviewCard(first.cardIds[0], 'recalled', 'same')
  const [a, b] = await Promise.all([send(), send()])
  assert.deepEqual(a, b)
  assert.equal(a.history.length, 1)
  await assert.rejects(session.reviewCard(first.cardIds[0], 'forgotten', 'same'))
})

test('an explicit reload picks up a replacement and never reapplies a previous profile', async () => {
  const factory = new IDBFactory()
  let profile = emptyProfile()
  const session = localLearning(value => { profile = value }, factory)
  await session.reload()
  const db = localDatabase(factory)
  const imported = (await db.restore(emptyProfile(), null))!
  await assert.rejects(session.completeLesson(first.id), /autre onglet/)
  await db.markExported(imported.revision, start.toISOString())
  await db.reset(imported.revision)
  await session.reload()
  assert.deepEqual(profile, emptyProfile())
  await session.completeLesson(first.id)
  assert.ok(profile.progress.completedLessons[first.id])
})
