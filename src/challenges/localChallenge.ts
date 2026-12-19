import { localChallenges } from '../data/challenges.ts'
import { catalogCourses } from '../data/catalog/index.ts'
import type { LocalProfile } from '../progress/localProfile.ts'
import type { Challenge, ChallengeAttempt } from '../types/challenge.ts'
import { validateChallengeSelections } from './checkedAttempt.ts'
import { statements } from './localStatements.ts'
import { getChallengeThemeProgress } from './themeAccess.ts'

export function localDraftKey(challenge: Challenge) {
  return `choices:${challenge.id}:${challenge.version}`
}

export function recordLocalAttempt(profile: LocalProfile, challengeId: string, choices: Record<string, string>, id: string) {
  const challenge = localChallenges.find(entry => entry.id === challengeId)
  if (!challenge || !getChallengeThemeProgress(challenge, catalogCourses, profile.progress.completedLessons).unlocked) {
    throw new Error('Termine les leçons prérequises de ce défi.')
  }
  if (profile.attempts.some(entry => entry.id === id)) throw new Error('Tentative déjà enregistrée.')
  const selections = validateChallengeSelections(challengeId, choices, challenge.version)
  const rows = statements[challengeId]
  const criterionResults = rows.map(([, expected], index) =>
    selections[challenge.questions![index].id] === (expected ? 'yes' : 'no'))
  const correctCount = criterionResults.filter(Boolean).length
  const missed = rows.flatMap(([checkpoint], index) => criterionResults[index] ? [] : [checkpoint])
  const attempt: ChallengeAttempt = {
    version: 3, id, challengeId, challengeVersion: challenge.version, rubricVersion: challenge.rubricVersion,
    answer: JSON.stringify(selections), selections, submittedAt: new Date().toISOString(), outcome: '',
    result: {
      graderVersion: 'challenge-checks-v1', verdict: correctCount >= 4 ? 'validated' : 'retry',
      correctCount, totalCount: rows.length, criterionResults, missedCheckpointIndices: [...new Set(missed)],
      feedback: rows.map(([checkpoint, expected]) =>
        (expected ? 'Vrai. ' : 'Faux. ') + challenge.checkpoints[checkpoint]),
    },
  }
  profile.attempts.unshift(attempt)
  delete profile.drafts[localDraftKey(challenge)]
}
