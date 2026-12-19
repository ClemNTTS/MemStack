import { createContext, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocalProgress } from '../progress/LocalProgressProvider'
import type { ChallengeAttempt } from '../types/challenge'
import { recordLocalAttempt } from './localChallenge'

type ChallengeContextValue = {
  attempts: ChallengeAttempt[]
  saving: boolean
  error: string
  submitAttempt: (challengeId: string, selections: Record<string, string>) => Promise<ChallengeAttempt | null>
}

const ChallengeContext = createContext<ChallengeContextValue | null>(null)

export function ChallengeProvider({ children }: { children: ReactNode }) {
  const { profile, update } = useLocalProgress()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)

  async function submitAttempt(challengeId: string, selections: Record<string, string>) {
    if (inFlight.current) return null
    inFlight.current = true
    setSaving(true)
    setError('')
    try {
      const id = crypto.randomUUID()
      const saved = await update(next => recordLocalAttempt(next, challengeId, selections, id))
      return saved.attempts.find(entry => entry.id === id) ?? null
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Enregistrement local impossible. Réessaie.')
      return null
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  const attempts = [...profile.attempts].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
  return <ChallengeContext.Provider value={{ attempts, saving, error, submitAttempt }}>
    {children}
  </ChallengeContext.Provider>
}

export function useChallenges() {
  const value = useContext(ChallengeContext)
  if (!value) throw new Error('ChallengeProvider manquant')
  return value
}
