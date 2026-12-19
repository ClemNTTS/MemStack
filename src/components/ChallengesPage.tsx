import { appAsset, appHref } from '../navigation/browser'
import { localChallenges as challenges } from '../data/challenges'
import { useState } from 'react'
import { catalogCourses } from '../data/catalog'
import { useChallenges } from '../challenges/ChallengeProvider'
import { getChallengeThemeProgress } from '../challenges/themeAccess'
import { getChallengeExamSummary } from '../challenges/examSummary'
import { getThemeSummary } from '../challenges/themeSummary'
import { useLocalProgress } from '../progress/LocalProgressProvider'
import { PageHeading, themes } from './CatalogShared'
import WorkshopBackground from './WorkshopBackground'
import './challenges.css'
import './themeSummary.css'
import { matchesExamStatus } from '../challenges/statusFilter'

const statusLabels = {
  validated: 'Validé',
  retry: 'À retravailler',
  unattempted: 'Jamais tenté',
  historical: 'Ancienne version',
  pending: 'Résultat en attente',
  unavailable: 'Résultat indisponible',
}

function ChallengesPage() {
  const { attempts } = useChallenges()
  const { progress } = useLocalProgress()
  const [theme, setTheme] = useState('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const courseFor = (courseId: string) => catalogCourses.find(course => course.id === courseId)
  const exams = challenges.map(challenge => ({
    challenge,
    theme: courseFor(challenge.courseId)?.theme,
    access: getChallengeThemeProgress(challenge, catalogCourses, progress.completedLessons),
    summary: getChallengeExamSummary(challenge, attempts, {}),
  }))
  const scoped = exams.filter(exam => theme === 'all' || exam.theme === theme)
  const filtered = scoped.filter(({ challenge, theme: challengeTheme, summary }) => matchesExamStatus(statusFilter, summary.status, true) && `${challenge.title} ${courseFor(challenge.courseId)?.title} ${challengeTheme}`.toLocaleLowerCase('fr-FR').includes(search.trim().toLocaleLowerCase('fr-FR')))
  const next = scoped.find(exam => exam.access.unlocked && exam.summary.status === 'retry')
    ?? scoped.find(exam => exam.access.unlocked && ['unattempted', 'historical'].includes(exam.summary.status))
  const count = (entries: typeof exams, status: keyof typeof statusLabels) => entries.filter(exam => exam.summary.status === status).length

  return <main className="dashboard challenges-page">
    <WorkshopBackground stage="rest" beat={0} />
    <div className="challenges-intro">
      <PageHeading eyebrow={`L’atelier pratique · ${themes.length} thèmes`} title="Et si tu devais le résoudre ?" description="Lis les fichiers, pose ton diagnostic et propose une action. Choisis les réponses adaptées au scénario et retrouve les résultats corrigés automatiquement." />
      <img src={appAsset('memo/learning.webp')} alt="" width="160" height="160" />
    </div>
    <p className="dashboard-note">Les défis se débloquent après les leçons utiles et au moins deux leçons de leur thématique. Évalue cinq affirmations par situation. Les corrections sont enregistrées sur cet appareil.</p>
    <section className="exam-next" aria-labelledby="exam-next-title">
      <h2 id="exam-next-title">Ta prochaine tentative</h2>
      {theme !== 'all' && <p>{theme} : {count(scoped, 'validated')} validés · {count(scoped, 'retry')} à retravailler · {count(scoped, 'unattempted')} jamais tentés.</p>}
      <p className="dashboard-note">{theme === 'all' ? 'Toutes les thématiques' : theme} · priorité aux défis à retravailler, puis jamais tentés, parmi les défis dont les prérequis sont terminés. La recherche ne change pas cette suggestion.</p>
      {next ? <><p><strong>{next.challenge.title}</strong> · {statusLabels[next.summary.status]}</p><a className="dashboard-cta" href={appHref(`/challenges/${next.challenge.id}`)}>{next.summary.status === 'retry' ? 'Retravailler ce défi' : 'Essayer ce défi'} →</a></> : <p>Aucun défi à retravailler ou jamais tenté disponible dans cette sélection. Consulte les résultats ci-dessous ou termine les prérequis d’un défi.</p>}
    </section>
    <section className="exam-overview" aria-labelledby="exam-overview-title">
      <h2 id="exam-overview-title">Ton bilan des défis</h2>

      <p className="dashboard-note">Tout le catalogue · un défi compte une seule fois. Une réussite sur la version actuelle reste acquise.</p>
      <dl className="exam-counts">
        {(['validated', 'retry', 'unattempted'] as const).map(status => <div key={status}><dt>{statusLabels[status]}</dt><dd>{count(exams, status)} <span>/ {exams.length}</span></dd></div>)}
      </dl>
      {count(exams, 'historical') > 0 && <p className="exam-other-statuses">{count(exams, 'historical')} défis tentés sur une ancienne version. Tu peux relire ces résultats et valider la version actuelle en réessayant.</p>}
      <details className="exam-theme-details">
        <summary>Voir la synthèse par thématique</summary>
        <div className="exam-theme-grid">{themes.map(entry => {
          const entries = exams.filter(exam => exam.theme === entry.title)
          const synthesis = getThemeSummary(entry.title, catalogCourses, challenges, progress.completedLessons, attempts, {})
          return <section className="exam-theme" key={entry.id} aria-label={`Bilan ${entry.title}`}>
            <h3>{entry.title}</h3>
            <dl className="theme-learning-counts">
              <div><dt>Leçons terminées</dt><dd>{synthesis.lessonsCompleted} / {synthesis.lessonsTotal}</dd></div>
              <div><dt>Défis validés</dt><dd>{synthesis.examsValidated} / {synthesis.examsTotal}</dd></div>
              <div><dt>Points à consolider</dt><dd>{synthesis.notions.length}</dd></div>
            </dl>
            <p className="dashboard-note">Les leçons terminées indiquent ta progression de lecture. Les défis et points à consolider reposent sur les réponses corrigées localement.</p>
            {synthesis.notions.length > 0 ? <ul className="theme-consolidation">{synthesis.notions.map(notion => <li key={`${notion.challengeId}:${notion.checkpointIndex}`}><a href={appHref(`/challenges/${notion.challengeId}`)}>{notion.label}</a></li>)}</ul> : <p className="dashboard-note">Aucun point précis identifié dans les résultats actuels. Cela ne prouve pas la maîtrise de la thématique.</p>}
            {synthesis.retriesWithoutNotions > 0 && <p className="dashboard-note">{synthesis.retriesWithoutNotions} défi{synthesis.retriesWithoutNotions > 1 ? 's' : ''} à retravailler sans détail structuré des points manqués. Consulte leur correction.</p>}
            <p>{count(entries, 'validated')} validés · {count(entries, 'retry')} à retravailler · {count(entries, 'unattempted')} jamais tentés</p>
            <p className="dashboard-note">{count(entries, 'pending')} en attente · {count(entries, 'unavailable')} indisponibles · {count(entries, 'historical')} historiques</p>
            <button className="catalog-button secondary" type="button" onClick={() => { setTheme(entry.title); setSearch('') }}>Afficher les défis {entry.title} →</button>
          </section>
        })}</div>
      </details>
    </section>
    <div className="catalog-filters challenge-catalog-filters"><label>Rechercher un défi<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Docker, React, sécurité…" /></label><label>Thématique<select value={theme} onChange={event => setTheme(event.target.value)}><option value="all">Toutes les thématiques</option>{themes.map(entry => <option key={entry.id} value={entry.title}>{entry.title}</option>)}</select></label>
    <label>État du défi<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">Tous les états</option>{Object.entries(statusLabels).filter(([status]) => !['pending', 'unavailable'].includes(status)).map(([status, label]) => <option key={status} value={status}>{label}</option>)}</select></label></div>
    <p className="dashboard-note">Le filtre d’état ne change pas la prochaine tentative proposée.</p>
    <p className="results-count" role="status">{filtered.length} défis affichés · {challenges.length} dans le catalogue</p>
    {filtered.length === 0 && <section className="overview-panel"><h2>Aucun défi trouvé.</h2><p>Essaie un autre mot ou change de thématique ou d’état.</p><button className="catalog-button secondary" onClick={() => { setSearch(''); setTheme('all'); setStatusFilter('all') }}>Effacer les filtres</button></section>}
    <div className="challenge-grid">
      {filtered.map(({ challenge, access, summary }) => {
        const history = attempts.filter(attempt => attempt.challengeId === challenge.id)
        return <article className="challenge-tile" key={challenge.id}>
          <div className="path-card-top"><span className="dashboard-chip">{courseFor(challenge.courseId)?.theme}</span><span className="dashboard-note">{challenge.estimatedMinutes} min</span></div>
          <h2>{access.unlocked || history.length ? <a href={appHref(`/challenges/${challenge.id}`)}>{challenge.title}</a> : challenge.title}</h2>
          <p>{courseFor(challenge.courseId)?.title} · {challenge.files.length} fichier{challenge.files.length > 1 ? 's' : ''} à lire</p>
          <p className="challenge-status">{statusLabels[summary.status]}</p>
          {history.length > 0 && <p className="dashboard-note">{history.length} tentative{history.length > 1 ? 's' : ''}</p>}
          {access.unlocked || history.length ? <a className="dashboard-cta" href={appHref(`/challenges/${challenge.id}`)}>{summary.status === 'retry' ? 'Retravailler ce défi' : history.length ? 'Voir le défi et son historique' : 'Voir ce défi'} →</a> : <><p className="dashboard-note">Prépare ce défi · {access.requiredCompleted} / {access.requiredTotal} leçons utiles terminées · {Math.min(access.completed, access.minimumCompleted)} / {access.minimumCompleted} leçons minimum dans la thématique.</p><a className="text-link" href={appHref('/courses')}>Voir les parcours →</a></>}
        </article>
      })}
    </div>
  </main>
}

export default ChallengesPage
