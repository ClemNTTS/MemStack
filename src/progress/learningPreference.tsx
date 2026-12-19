import { createContext, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { catalogCourses } from '../data/catalog'
import type { LearningPreferences } from './preferenceModel'
import { useLocalProgress } from './LocalProgressProvider'

type LearningPreference = LearningPreferences & {
  setActiveCourseId: (id: string) => Promise<boolean>
  setDailyLessonGoal: (goal: number) => Promise<boolean>
  saving: boolean
  error: string
}

export const LearningPreferenceContext = createContext<LearningPreference | null>(null)
const courseIds = new Set(catalogCourses.map(course => course.id))

export function LearningPreferenceProvider({ children }: { children: ReactNode }) {
  const { profile, update } = useLocalProgress()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const inFlight = useRef(false)

  async function save(patch: Partial<LearningPreferences>) {
    if (inFlight.current) return false
    inFlight.current = true
    setSaving(true)
    setError('')
    try {
      await update(next => { Object.assign(next.preferences, patch) })
      return true
    } catch {
      setError('Choix non enregistré. Vérifie le stockage disponible et recharge la page si un autre onglet a modifié ton profil.')
      return false
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  function setActiveCourseId(id: string) {
    return courseIds.has(id) ? save({ activeCourseId: id }) : Promise.resolve(false)
  }

  function setDailyLessonGoal(goal: number) {
    return Number.isInteger(goal) && goal >= 1 && goal <= 10 ? save({ dailyLessonGoal: goal }) : Promise.resolve(false)
  }

  return <LearningPreferenceContext.Provider value={{ ...profile.preferences, setActiveCourseId, setDailyLessonGoal, saving, error }}>
    {children}
  </LearningPreferenceContext.Provider>
}

export function useLearningPreference() {
  const preference = useContext(LearningPreferenceContext)
  if (!preference) throw new Error('LearningPreferenceProvider manquant')
  return preference
}
