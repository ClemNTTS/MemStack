import test from 'node:test'
import assert from 'node:assert/strict'
import { challenges, challengeVersions } from '../data/challenges.ts'
import { decodeChallengeAttempt } from './attemptModel.ts'
import { loadSelectionDraft, selectionDraftKey } from './selectionDraft.ts'

// Synthetic scores exercise the import contract independently of historical grading.
for (const [version, rubricVersion, totalCount, pass] of [[3, 2, 3, 3], [4, 3, 5, 4]]) {
  test(`all 36 archived v${version} questionnaires preserve their scores and reject inconsistent records`, () => {
    const archived = challengeVersions.filter(entry => entry.version === version)
    assert.equal(archived.length, 36)
    assert.deepEqual(new Set(archived.map(entry => entry.id)), new Set(challenges.map(entry => entry.id)))

    for (const challenge of archived) {
      const questions = challenge.questions!
      assert.equal(questions.length, totalCount)
      assert.equal(challenge.rubricVersion, rubricVersion)
      const selections = Object.fromEntries(questions.map(question => [question.id, question.options[0].id]))
      for (let correctCount = 0; correctCount <= totalCount; correctCount++) {
        const verdict = correctCount >= pass ? 'validated' : 'retry'
        const result = {
          graderVersion: 'challenge-checks-v1', totalCount, correctCount, verdict,
          criterionResults: questions.map((_, index) => index < correctCount),
          missedCheckpointIndices: [...new Set(questions.slice(correctCount).map(question => question.checkpointIndex))],
          feedback: questions.map((_, index) => `Commentaire fictif ${index + 1}`),
        }
        const stored = {
          version: 3, challengeId: challenge.id, challengeVersion: version, rubricVersion,
          selections, answer: JSON.stringify(selections), outcome: '', submittedAt: '2026-10-13T12:00:00.000Z', result,
        }
        assert.deepEqual(decodeChallengeAttempt('historical', stored), { id: 'historical', ...stored }, challenge.id)
        for (const patch of [
          { outcome: 'understood' }, { rubricVersion: 1 }, { answer: 'different' }, { selections: {} },
          { challengeVersion: version === 3 ? 4 : 3, rubricVersion: version === 3 ? 3 : 2 },
          { result: { ...result, correctCount: (correctCount + 1) % (totalCount + 1) } },
          { result: { ...result, verdict: verdict === 'retry' ? 'validated' : 'retry' } },
          { result: { ...result, criterionResults: [true] } },
          { result: { ...result, missedCheckpointIndices: [-1] } },
          { result: { ...result, feedback: [] } },
        ]) {
          assert.equal(decodeChallengeAttempt('historical', { ...stored, ...patch }), null, challenge.id)
        }
      }
    }
  })
}

test('selection drafts cannot cross accounts, versions or admit unknown choices', () => {
  const challenge = challenges[0]
  const selected = { [challenge.questions![0].id]: challenge.questions![0].options[0].id, injected: 'anything' }
  const entries = new Map([[selectionDraftKey('alice', challenge), JSON.stringify(selected)]])
  const storage = { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value) }, removeItem: (key: string) => { entries.delete(key) } }
  assert.deepEqual(loadSelectionDraft(storage, 'bob', challenge), {})
  assert.deepEqual(loadSelectionDraft(storage, 'alice', { ...challenge, version: 99 }), {})
  assert.deepEqual(Object.keys(loadSelectionDraft(storage, 'alice', challenge)), [challenge.questions![0].id])
})
