import dossiers from '../../shared/challengeDossiers.json' with { type: 'json' }
import questionCatalog from '../../shared/challengeQuestions.json' with { type: 'json' }
import historicalQuestions from '../../shared/challengeQuestions.v3.json' with { type: 'json' }
import type { Challenge } from '../types/challenge'
import { statements } from '../challenges/localStatements.ts'

export const challenges: Challenge[] = dossiers.challenges.filter(challenge => challenge.version === 2).map(challenge => {
  const assessment = questionCatalog.challenges.find(entry => entry.id === challenge.id)
  if (!assessment) throw new Error(`Questions manquantes : ${challenge.id}`)
  return { ...challenge, version: assessment.challengeVersion, rubricVersion: assessment.rubricVersion, questions: assessment.questions }
})
const checkedHistory: Challenge[] = dossiers.challenges.filter(challenge => challenge.version === 2).map(challenge => {
  const assessment = historicalQuestions.challenges.find(entry => entry.id === challenge.id)!
  return { ...challenge, version: assessment.challengeVersion, rubricVersion: assessment.rubricVersion, questions: assessment.questions }
})
export const localChallenges: Challenge[] = challenges.map(challenge => ({
  ...challenge, version: 5, rubricVersion: 4,
  questions: statements[challenge.id].map(([checkpointIndex, , prompt], index) => ({
    id: 'local-' + (index + 1), prompt, checkpointIndex,
    options: [{ id: 'yes', text: 'Vrai' }, { id: 'no', text: 'Faux' }],
  })),
}))

export const challengeVersions: Challenge[] = [...dossiers.challenges, ...checkedHistory, ...challenges, ...localChallenges]

export function getChallengeVersion(id: string, version: number): Challenge | undefined {
  return challengeVersions.find(challenge => challenge.id === id && challenge.version === version)
}
