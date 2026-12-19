import test from 'node:test'
import assert from 'node:assert/strict'
import { IDBFactory } from 'fake-indexeddb'
import { catalogLessons } from '../data/catalog/index.ts'
import { localChallenges, challenges } from '../data/challenges.ts'
import { emptyProfile, serializeBackup } from '../progress/localProfile.ts'
import { previewBackup } from '../progress/localImport.ts'
import { localLearning } from '../progress/localLearning.ts'
import { localDatabase } from '../progress/localDatabase.ts'
import { decodeChallengeAttempt } from './attemptModel.ts'
import { getChallengeExamSummary } from './examSummary.ts'
import { localDraftKey, recordLocalAttempt } from './localChallenge.ts'
import { statements } from './localStatements.ts'

const completed = Object.fromEntries(catalogLessons.map(lesson => [lesson.id, '2026-10-10T09:00:00.000Z']))

test('independent practice v5 covers all dossiers and the 32 combinations of each questionnaire', () => {
  assert.equal(localChallenges.length, 36)
  assert.equal(Object.keys(statements).length, 36)
  for (const challenge of localChallenges) {
    const questions = challenge.questions!
    assert.equal(challenge.version, 5)
    assert.equal(questions.length, 5)
    const historical = challenges.find(item => item.id === challenge.id)!
    assert.equal(historical.version, 4)
    assert.ok(questions.every(question => !historical.questions!.some(old => old.id === question.id || old.prompt === question.prompt)))
    assert.equal(new Set(questions.map(q => q.checkpointIndex)).size, 3)
    const scores = [0, 0, 0, 0, 0, 0]
    for (let mask = 0; mask < 32; mask++) {
      const profile = emptyProfile()
      profile.progress.completedLessons = completed
      const selections = Object.fromEntries(questions.map((q, i) => [q.id, mask & (1 << i) ? 'yes' : 'no']))
      recordLocalAttempt(profile, challenge.id, selections, 'sample')
      const { id, ...attempt } = profile.attempts[0]
      const result = attempt.result!
      scores[result.correctCount]++
      assert.equal(result.verdict, result.correctCount >= 4 ? 'validated' : 'retry')
      assert.equal(result.feedback.length, 5)
      assert.ok(result.feedback.every((text, i) => text.endsWith(challenge.checkpoints[questions[i].checkpointIndex]) && text.length > 20))
      assert.deepEqual(decodeChallengeAttempt(id, attempt), profile.attempts[0])
    }
    assert.deepEqual(scores, [1, 5, 10, 10, 5, 1])
  }
})

test('practice preserves prerequisites, drafts across sessions and immutable attempts through export', async () => {
  const factory = new IDBFactory()
  const db = localDatabase(factory)
  const learning = localLearning(() => {}, factory)
  await learning.reload()
  const challenge = localChallenges[0]
  const key = localDraftKey(challenge)
  const choices = { 'local-1': 'no', 'local-2': 'yes', 'local-3': 'yes', 'local-4': 'no', 'local-5': 'yes' }
  const submit = (id: string, entry: Record<string, string>) => learning.update(next => recordLocalAttempt(next, challenge.id, entry, id))
  await assert.rejects(submit('locked', choices))
  await learning.update(next => {
    next.progress.completedLessons = completed
    next.drafts[key] = JSON.stringify(choices)
  })
  await learning.reload()
  await assert.rejects(submit('partial', { 'local-1': 'no' }))
  const draft = (await db.read())!.profile
  assert.deepEqual(JSON.parse(draft.drafts[key]), choices)
  const first = await submit('first', { ...choices, 'local-1': 'yes' })
  assert.equal(first.attempts[0].result?.correctCount, 4)
  assert.equal(first.drafts[key], undefined)
  await assert.rejects(submit('first', choices))
  const next = await submit('next', { ...choices, 'local-1': 'yes', 'local-2': 'no' })
  assert.equal(next.attempts[0].result?.correctCount, 3)
  assert.deepEqual(next.attempts[1], first.attempts[0])
  assert.equal(getChallengeExamSummary(challenge, next.attempts, {}).status, 'validated')
  assert.deepEqual(next.progress, draft.progress)
  assert.deepEqual(previewBackup(serializeBackup(next)).profile, next)
})
