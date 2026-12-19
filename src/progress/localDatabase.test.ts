import test from 'node:test'
import assert from 'node:assert/strict'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import fixture from '../../tests/fixtures/local-migration.json' with { type: 'json' }
import { challenges } from '../data/challenges.ts'
import { localDatabase } from './localDatabase.ts'
import { emptyProfile, serializeBackup } from './localProfile.ts'
import { previewBackup, previewCache } from './localImport.ts'
import { localAccountData } from './deviceData.ts'
import { learningRewards } from './gamification.ts'

const raw = JSON.stringify(fixture)
const date = '2026-10-12T09:00:00.000Z'
const cardId = 'docker-image-vs-container'
const lesson = 'docker-images-containers'
const sample = () => previewBackup(raw).profile

test('account export to local backup to a second database keeps personal learning data only', async () => {
  const challenge = challenges[0]
  const question = challenge.questions![0]
  const selection = JSON.stringify({ [question.id]: question.options[0].id })
  const input = JSON.parse(raw)
  input.server.documents.push(
    { path: '/challengeAttempts/test', data: { version: 1, challengeId: challenge.id, challengeVersion: 2,
      answer: 'Exemple', submittedAt: date, outcome: 'retry' } },
    { ...input.server.documents[2], path: '/reviews/duplicate' },
    { path: '/enterpriseMemberships/ignored', data: { name: 'omitted' } },
  )
  input.localDeviceData['memstack.challengeChoices.v1:sample-user:' + challenge.id + ':' + challenge.version] = selection
  input.localDeviceData['memstack.challengeDraft.v1:sample-user:' + challenge.id + ':2'] = JSON.stringify({ observations: 'A', actions: 'B' })
  input.localDeviceData['memstack.account.v1.sample-user'] = JSON.stringify({
    ...emptyProfile().progress, completedLessons: { [lesson]: date },
  })
  input.localDeviceData['memstack.lesson-draft.v1.other.' + lesson] = 'omitted'
  const { profile, warnings } = previewBackup(JSON.stringify(input))
  assert.match(warnings.join(' '), /différentes/)
  assert.equal(profile.progress.completedLessons[lesson], '2026-10-10T09:00:00.000Z')
  assert.equal(profile.progress.cards[cardId].dueAt, '2026-10-11T09:01:00.000Z')
  assert.equal(profile.progress.history.length, 1)
  assert.equal(learningRewards(profile.progress, new Date(date)).xp, 25)
  assert.equal(profile.attempts[0].answer, 'Exemple')
  assert.equal(profile.preferences.dailyLessonGoal, 3)
  assert.equal(Object.keys(profile.drafts).length, 3)
  const first = localDatabase(new IDBFactory())
  const second = localDatabase(new IDBFactory())
  await first.restore(profile, null)
  const file = serializeBackup((await first.read())!.profile)
  assert.doesNotMatch(file, /sample-user|example.invalid|omitted|subscriptions|enterprise/)
  await second.restore(previewBackup(file).profile, null)
  assert.deepEqual((await second.read())!.profile, profile)
})

test('old progress and preferences can be selected explicitly without combining accounts', () => {
  const progress = JSON.stringify(sample().progress)
  assert.deepEqual(previewBackup(progress).profile.progress, sample().progress)
  const profile = previewCache(progress, 'a', {
    'memstack.learning-goal.v1.a': '4', 'memstack.learning-goal.v1.b': '5',
    'memstack.lesson-draft.v1.a.docker-images-containers': 'invalid',
  })
  assert.equal(profile.profile.preferences.dailyLessonGoal, 4)
  assert.equal(profile.warnings.length, 2)
  assert.deepEqual(profile.profile.drafts, {})
})

test('account export includes current tab lesson drafts and QCM selections for this account only', () => {
  function storage(entries: Record<string, string>) {
    return { length: Object.keys(entries).length, key: (i: number) => Object.keys(entries)[i],
      getItem: (key: string) => entries[key] } as Storage
  }
  const local = storage({ 'memstack.challengeChoices.v1:a:q:4': '{}', 'memstack.challengeChoices.v1:b:q:4': '{}' })
  const session = storage({ 'memstack.lesson-draft.v1.a.l': '{}', 'memstack.lesson-draft.v1.b.l': '{}' })
  assert.deepEqual(localAccountData('a', local, session), {
    'memstack.challengeChoices.v1:a:q:4': '{}', 'memstack.lesson-draft.v1.a.l': '{}',
  })
})

test('malformed, future and contaminated backups are rejected before replacement', async () => {
  const db = localDatabase(new IDBFactory())
  const initial = await db.restore(sample(), null)
  const file = JSON.parse(serializeBackup(sample()))
  for (const invalid of [raw.slice(0, -4), '{}', 'null', JSON.stringify({ ...file, version: 2 }),
    JSON.stringify({ ...file, profile: { ...file.profile, email: 'secret' } }),
    raw.replace('docker-image-vs-container', '__proto__'), raw.replace('2026-10-11', 'bad'),
    raw.replace('"rating":', '"extra": true, "rating":')]) {
    assert.throws(() => previewBackup(invalid))
  }
  assert.deepEqual(await db.read(), initial)
})

test('concurrent answers commit card and event once, future cards cannot be advanced', async () => {
  const factory = new IDBFactory()
  const db = localDatabase(factory)
  const initial = (await db.restore(sample(), null))!
  const answer = { cardId, rating: 'forgotten', reviewedAt: date } as const
  const results = await Promise.allSettled([db.answer(initial.revision, answer), localDatabase(factory).answer(initial.revision, answer)])
  assert.equal(results.filter(item => item.status === 'fulfilled').length, 1)
  const current = (await db.read())!
  assert.equal(current.profile.progress.history.length, 2)
  assert.equal(current.profile.progress.cards[cardId].lastReviewedAt, date)
  await assert.rejects(db.answer(current.revision, answer))
  assert.deepEqual(await db.read(), current)
})

test('replacement and reset require export of the exact revision and reject stale tabs', async () => {
  const db = localDatabase(new IDBFactory())
  const first = (await db.restore(sample(), null))!
  await assert.rejects(db.restore(sample(), null))
  await assert.rejects(db.restore(sample(), first.revision))
  await assert.rejects(db.reset(first.revision))
  await db.markExported(first.revision, date)
  const next = (await db.restore(sample(), first.revision))!
  assert.deepEqual(next.profile, first.profile)
  await assert.rejects(db.reset(first.revision))
  await db.markExported(next.revision, date)
  await db.reset(next.revision)
  assert.equal(await db.read(), null)
})

test('transaction failure rolls back edits and reports quota errors', async t => {
  const db = localDatabase(new IDBFactory())
  const first = (await db.restore(sample(), null))!
  t.mock.method(IDBObjectStore.prototype, 'put', () => { throw new DOMException('Full', 'QuotaExceededError') })
  await assert.rejects(db.update(first.revision, profile => { profile.preferences.dailyLessonGoal = 8 }), { name: 'QuotaExceededError' })
  assert.deepEqual(await db.read(), first)
})

test('upgrading IndexedDB keeps the profile and distinguishes past exports from subsequent edits', async () => {
  const factory = new IDBFactory()
  await new Promise<void>((resolve, reject) => {
    const request = factory.open('memstack.local', 1)
    request.onerror = () => reject(request.error)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('profiles').put({ profile: sample(), revision: 'old', lastExport: date }, 'personal')
    }
    request.onsuccess = () => {
      request.result.close()
      resolve()
    }
  })
  const db = localDatabase(factory)
  assert.deepEqual(await db.read(), { profile: sample(), revision: 'old', lastExport: date, exportedRevision: 'old' })
  const edited = (await db.update('old', profile => { profile.preferences.dailyLessonGoal = 7 }))!
  assert.equal(edited.lastExport, date)
  assert.notEqual(edited.revision, edited.exportedRevision)
  await assert.rejects(db.reset(edited.revision))
  assert.equal((await db.read())!.profile.preferences.dailyLessonGoal, 7)
})

test('import preserves a current questionnaire with its recorded correction', () => {
  const challenge = challenges[0]
  const questions = challenge.questions!
  const selections = Object.fromEntries(questions.map(q => [q.id, q.options[0].id]))
  const data = {
    version: 3, challengeId: challenge.id, challengeVersion: challenge.version, rubricVersion: challenge.rubricVersion,
    submittedAt: date, outcome: '', selections, answer: JSON.stringify(selections),
    result: { graderVersion: 'challenge-checks-v1', criterionResults: questions.map(() => true),
      correctCount: questions.length, totalCount: questions.length, verdict: 'validated',
      missedCheckpointIndices: [], feedback: questions.map(() => 'Exemple fictif') },
  }
  const input = JSON.parse(raw)
  input.server.documents.push({ path: '/challengeAttempts/current', data })
  const file = serializeBackup(previewBackup(JSON.stringify(input)).profile)
  assert.deepEqual(previewBackup(file).profile.attempts, [{ id: 'current', ...data }])
})
