import { useState } from 'react'
import { appHref } from '../navigation/browser'
import { useLocalProgress } from '../progress/LocalProgressProvider'
import { useLearningPreference } from '../progress/learningPreference'
import { badgesFor, learningStats } from './CatalogShared'
import WorkshopBackground from './WorkshopBackground'
import InstallApp from './InstallApp'
import LocalBackups from './LocalBackups'
import LearningRewards from './LearningRewards'
import './profile.css'

function ProfilePage() {
  const { profile, progress, reload } = useLocalProgress()
  const { dailyLessonGoal, setDailyLessonGoal, saving, error } = useLearningPreference()
  const [savedGoal, setSavedGoal] = useState<number>()
  async function changeGoal(goal: number) {
    setSavedGoal(undefined)
    if (await setDailyLessonGoal(goal)) setSavedGoal(goal)
  }
  const stats = learningStats(progress)
  const badges = badgesFor(progress)
  return <main className="dashboard profile-page">
    <WorkshopBackground stage="rest" beat={0} />
    <header className="profile-heading">
      <div className="profile-avatar" aria-hidden="true">M</div>
      <div>
        <p className="lesson-category">Mon profil</p>
        <h1>Ma progression</h1>
        <p>Tes leçons, tes cartes et tes préférences restent dans ce navigateur.</p>
      </div>
      <a className="catalog-button secondary" href={appHref('/')}>Continuer à apprendre →</a>
    </header>
    <LearningRewards />
    <section className="profile-stat-grid" aria-label="Ta progression">
      <div><strong>{stats.completed}</strong><span>{stats.completed === 1 ? 'leçon terminée' : 'leçons terminées'}</span></div>
      <div><strong>{stats.learned}</strong><span>{stats.learned === 1 ? 'carte découverte' : 'cartes découvertes'}</span></div>
      <div><strong>{stats.due}</strong><span>{stats.due === 1 ? 'carte à réviser' : 'cartes à réviser'}</span><a href={appHref('/reviews')}>Retrouver mes cartes →</a></div>
    </section>
    <div className="profile-settings-grid">
      <section className="overview-panel rhythm-settings" aria-labelledby="rhythm-title">
        <p className="lesson-category">Mes préférences</p>
        <h2 id="rhythm-title">Mon rythme</h2>
        <label>Objectif de nouvelles leçons par jour
          <select value={dailyLessonGoal} disabled={saving} onChange={event => { void changeGoal(Number(event.target.value)) }} aria-describedby="goal-note">
            {Array.from({ length: 10 }, (_, index) => index + 1).map(goal =>
              <option key={goal} value={goal}>{goal} leçon{goal > 1 ? 's' : ''}</option>)}
          </select>
        </label>
        <p id="goal-note" className="dashboard-note">L’objectif affiché sur l’accueil est un repère. Tu peux toujours continuer à apprendre.</p>
        {saving && <p role="status">Sauvegarde de ton objectif…</p>}
        {savedGoal === dailyLessonGoal && <p role="status">Objectif enregistré sur cet appareil.</p>}
        {error && <p className="inline-error" role="alert">{error}</p>}
      </section>
      <InstallApp />
    </div>
    <details className="profile-data-details">
      <summary>Mes données<span>Exporter ma progression, restaurer une sauvegarde ou repartir de zéro</span></summary>
      <LocalBackups onChange={reload} profile={profile} />
    </details>
    <section className="profile-badges" aria-labelledby="profile-badges-title">
      <div className="section-heading">
        <h2 id="profile-badges-title">Mes badges</h2>
        <span className="profile-badge-count">{badges.filter(badge => badge.unlocked).length} / {badges.length} obtenus</span>
      </div>
      <div className="badge-grid">
        {badges.map(badge => <article className="badge-card" data-unlocked={badge.unlocked} key={badge.title}>
          <span className="badge-symbol" aria-hidden="true">{badge.symbol}</span>
          <h3>{badge.title}</h3>
          <p>{badge.description}</p>
          <span className="badge-status">{badge.unlocked ? '✦ Obtenu' : 'À débloquer'}</span>
        </article>)}
      </div>
    </section>
  </main>
}

export default ProfilePage
