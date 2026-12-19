import { useEffect, useState } from 'react'
import { localDatabase } from '../progress/localDatabase'
import type { Snapshot } from '../progress/localDatabase'
import { previewBackup, previewCache } from '../progress/localImport'
import type { Preview } from '../progress/localImport'
import { serializeBackup } from '../progress/localProfile'
import type { LocalProfile } from '../progress/localProfile'
import { accountProgressKey } from '../progress/merge'
import { progressKey } from '../progress/storage'
import { localAccountData } from '../progress/deviceData'
import { learningRewards } from '../progress/gamification'
import './localBackups.css'

function summary(profile: LocalProfile) {
  const { progress, attempts, drafts } = profile
  return [
    Object.keys(progress.completedLessons).length + ' leçon(s)',
    Object.keys(progress.cards).length + ' carte(s)',
    progress.history.length + ' réponse(s)',
    attempts.length + ' tentative(s)',
    Object.keys(drafts).length + ' brouillon(s)',
    learningRewards(progress).xp + ' XP',
  ].join(' · ')
}

type Props = { uid?: string, profile?: LocalProfile, onChange?: () => Promise<void>, exportOnly?: boolean }

export default function LocalBackups({ uid, profile, onChange, exportOnly }: Props) {
  const [current, setCurrent] = useState<Snapshot | null>()
  const [preview, setPreview] = useState<Preview>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reset, setReset] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setMessage('')
    setError('')
    try { await action() } catch (reason) {
      setError(reason instanceof DOMException && reason.name === 'QuotaExceededError'
        ? 'Espace insuffisant. Libère de la place et réessaie.'
        : reason instanceof SyntaxError ? 'Fichier JSON illisible.'
        : reason instanceof Error ? reason.message : 'Stockage indisponible.')
    } finally { setBusy(false) }
  }

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => localDatabase().read()).then(result => {
      if (active) setCurrent(result)
    }).catch(() => {
      if (active) setError('Impossible de lire les données du navigateur.')
    })
    return () => { active = false }
  }, [profile])

  async function download() {
    if (!current) return
    const date = new Date().toISOString()
    const blob = new Blob([serializeBackup(current.profile, date)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'memstack-local-' + date.slice(0, 10) + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    if (!exportOnly) setCurrent(await localDatabase().markExported(current.revision, date))
    setMessage('Téléchargement demandé. Vérifie le fichier avant de remplacer ou d’effacer tes données.')
  }

  function cache(key: string, account?: string) {
    setPreview(undefined)
    void run(async () => {
      const raw = localStorage.getItem(key)
      if (!raw) throw new Error('Ce cache est absent de ce navigateur.')
      setPreview(previewCache(raw, account, account ? localAccountData(account, localStorage, sessionStorage) : {}))
    })
  }

  const needsExport = current != null && current.exportedRevision !== current.revision
  return <section className="local-backups" aria-label="Sauvegarde locale">
    <h2>Mes données</h2>
    <p>{uid ? 'Cette copie reste séparée de ton compte.' : 'Ta progression est enregistrée dans ce navigateur. Exporte-la pour la retrouver sur un autre appareil.'}</p>
    <p>Un seul profil est partagé par les personnes qui utilisent ce navigateur sur ce site. Effacer les données du site ou fermer une fenêtre privée peut supprimer la copie. Garde ton fichier en lieu sûr.</p>
    {current === undefined && !error && <p>Ouverture du stockage…</p>}
    {current === null && <p>Aucune copie sur cet appareil.</p>}
    {current && <>
      <strong>{summary(current.profile)}</strong>
      {current.lastExport && <p>Dernier export demandé le {new Date(current.lastExport).toLocaleString('fr-FR')}</p>}
      {needsExport && !exportOnly && <p>Pense à exporter cette copie avant de la remplacer.</p>}
      <button disabled={busy} onClick={() => void run(download)}>Exporter ma copie JSON</button>
    </>}
    {!exportOnly && current !== undefined && !reset && <fieldset disabled={busy}>
      <legend>Préparer un import</legend>
      <label>Export de compte ou sauvegarde locale
        <input type="file" accept=".json,application/json" onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          setPreview(undefined)
          if (file) void run(async () => {
            if (file.size > 64 * 1024 * 1024) throw new Error('Fichier trop volumineux (64 Mo maximum).')
            setPreview(previewBackup(await file.text()))
          })
        }} />
      </label>
      <button onClick={() => cache(progressKey)}>Lire l’ancien cache sans compte</button>
      {uid && <>
        <button onClick={() => cache(accountProgressKey(uid), uid)}>Lire le cache de mon compte</button>
        <button onClick={() => cache(accountProgressKey(uid) + '.pending-import', uid)}>Lire un import en attente</button>
      </>}
      {preview && <div aria-live="polite">
        <h3>{preview.source}</h3>
        <p>{summary(preview.profile)}</p>
        <p>Parcours {preview.profile.preferences.activeCourseId} · Objectif de {preview.profile.preferences.dailyLessonGoal} leçon(s) par jour</p>
        {preview.warnings.map(warning => <p key={warning}>{warning}</p>)}
        {current && <p>Le remplacement efface la copie locale actuelle. Vérifie ton export avant de confirmer.</p>}
        <button disabled={needsExport} onClick={() => void run(async () => {
          setCurrent(await localDatabase().restore(preview.profile, current?.revision ?? null))
          setPreview(undefined)
          await onChange?.()
          setMessage('Copie enregistrée dans ce navigateur.')
        })}>{current ? 'Confirmer le remplacement' : 'Enregistrer la copie locale'}</button>
        <button onClick={() => setPreview(undefined)}>Annuler</button>
      </div>}
    </fieldset>}
    {!exportOnly && current && !preview && <fieldset disabled={busy || needsExport}>
      <legend>Réinitialisation après export</legend>
      {!reset ? <button onClick={() => setReset(true)}>Réinitialiser la copie locale</button> : <>
        <p>Effacer définitivement cette copie du navigateur ? Les fichiers déjà téléchargés restent intacts.</p>
        <button onClick={() => void run(async () => {
          setCurrent(await localDatabase().reset(current.revision))
          setReset(false)
          await onChange?.()
          setMessage('Copie locale effacée.')
        })}>Confirmer l’effacement local</button>
        <button onClick={() => setReset(false)}>Annuler</button>
      </>}
    </fieldset>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
  </section>
}
