import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { localLearning } from './localLearning'
import type { LocalProfile } from './localProfile'

type LocalProgress = ReturnType<typeof localLearning> & {
  profile: LocalProfile
  progress: LocalProfile['progress']
}

const Context = createContext<LocalProgress | null>(null)

export function LocalProgressProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<LocalProfile>()
  const [learning] = useState(() => localLearning(setProfile))
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    setFailed(false)
    void learning.reload().catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [learning, retry])

  if (!profile) return <main className="app-shell">
    {failed ? <section className="overview-panel">
      <h1>Impossible d’ouvrir ta progression</h1>
      <p role="alert">Vérifie que ce navigateur autorise le stockage du site et ferme les autres onglets MemStack. Garde tes données de site intactes pour ne pas perdre ta progression.</p>
      <button className="catalog-button" onClick={() => setRetry(n => n + 1)}>Réessayer</button>
      <p><a href={import.meta.env.BASE_URL + 'migration.html'}>Ouvrir l’outil de sauvegarde</a></p>
    </section> : <p role="status">Ouverture de ton atelier…</p>}
  </main>

  return <Context.Provider value={{ ...learning, profile, progress: profile.progress }}>{children}</Context.Provider>
}

export function useLocalProgress() {
  const value = useContext(Context)
  if (!value) throw new Error('LocalProgressProvider manquant')
  return value
}
