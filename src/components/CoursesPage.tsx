import { appHref } from '../navigation/browser'
import { useState } from 'react'
import { catalogCourses, catalogLessons } from '../data/catalog'
import { useLocalProgress } from '../progress/LocalProgressProvider'
import { useLearningPreference } from '../progress/learningPreference'
import { planLearning } from '../review/catalogPlan'
import { CourseProgress, PageHeading, courseMetadata, prerequisitesLabel, themes } from './CatalogShared'
import WorkshopBackground from './WorkshopBackground'
import CourseJourney from './CourseJourney'

function CoursesPage({ courseId }: { courseId?: string }) {
  const { progress, profile } = useLocalProgress()
  const { activeCourseId, setActiveCourseId, saving, error: saveError } = useLearningPreference()
  const [theme, setTheme] = useState('all')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const selected = catalogCourses.find(course => course.id === courseId)
  async function activate(id: string) {
    setError('')
    if (!await setActiveCourseId(id)) setError('Impossible de sauvegarder ce parcours. Vérifie le stockage de ce navigateur puis réessaie.')
  }
  if (courseId && !selected) return <main className="dashboard"><PageHeading eyebrow="Parcours introuvable" title="Un autre chemin ?" description="Ce parcours n’existe pas dans le catalogue." /><a className="dashboard-cta" href={appHref('/courses')}>Explorer les parcours</a></main>
  if (selected) {
    const metadata = courseMetadata(selected.id)!
    const plan = planLearning(selected, progress)
    const active = activeCourseId === selected.id
    return <main className="dashboard">
      <WorkshopBackground stage="rest" beat={0} />
      <a className="text-link breadcrumb" href={appHref('/courses')}>← Tous les parcours</a>
      <PageHeading eyebrow={selected.theme} title={selected.title} description="Un chemin court, une notion à la fois. Les révisions t’accompagnent ensuite." />
      <section className="course-intro"><div><span className="dashboard-chip">{selected.lessonIds.length} leçons</span><p className="muted">Prérequis : {prerequisitesLabel(selected.id)}</p><CourseProgress course={selected} progress={progress} /></div><div className="course-activation">{active ? <span className="active-indicator">● Ton parcours actif</span> : <button className="catalog-button" type="button" disabled={saving} onClick={() => { void activate(selected.id) }}>{saving ? 'Sauvegarde…' : 'Choisir ce parcours'}</button>}<p className="dashboard-note">Ton parcours actif est enregistré dans ce navigateur.<br />Découverte libre, dans l’ordre du parcours.</p></div></section>
      {(saveError || error) && <p className="inline-error" role="alert">{saveError || error}</p>}
      <ol className="learning-path" aria-label={`Leçons de ${selected.title}`}>
        {selected.lessonIds.map((id, index) => {
          const lesson = catalogLessons.find(lesson => lesson.id === id)!
          const completed = Object.hasOwn(progress.completedLessons, id)
          const next = plan.nextLesson?.id === id
          const available = active && plan.lesson?.id === id
          const state = completed ? 'Terminée' : available ? 'Prochaine leçon conseillée' : next ? 'Prochaine leçon' : 'À venir'
          return <li className="path-step" key={id} data-completed={completed} data-next={next}>
            <span className="path-node" aria-hidden="true">{completed ? '✓' : String(index + 1).padStart(2, '0')}</span>
            <article className="path-card"><div className="path-card-top"><span className="dashboard-chip">{state}</span><span className="dashboard-note">{lesson.estimatedMinutes} min</span></div><h2>{lesson.title}</h2><p>{metadata.lessons.find(lesson => lesson.id === id)?.objective}</p>{completed ? <a className="text-link" href={appHref(`/lessons/${id}`)}>Relire la leçon →</a> : available ? <a className="dashboard-cta" href={appHref('/today?start=lesson')}>{profile.drafts['lesson:' + id] ? 'Reprendre la leçon' : 'Découvrir avec Mémo'} →</a> : null}</article>
          </li>
        })}
      </ol>
      {selected.id === 'docker-basics' && <section className="overview-panel retention-note"><p className="lesson-category">Passer à la pratique</p><h2>Du concept au diagnostic.</h2><p>Retrouve les images, les volumes et les réseaux dans des situations à résoudre. Les défis vérifient tes réponses et conservent tes tentatives séparément de tes cartes.</p><a className="text-link" href={appHref('/challenges')}>Découvrir les défis →</a></section>}
    </main>
  }
  const filtered = catalogCourses.filter(course => (theme === 'all' || course.theme === theme) && `${course.title} ${course.theme}`.toLocaleLowerCase('fr-FR').includes(search.toLocaleLowerCase('fr-FR')))
  return <main className="dashboard">
    <WorkshopBackground stage="rest" beat={0} />
    <CourseJourney progress={progress} activeCourseId={activeCourseId} saving={saving} activationError={saveError || error} onActivate={activate} />
    <details className="journey-catalog"><summary>Explorer tous les parcours <span>{catalogCourses.length} parcours · accès libre au catalogue</span></summary>
    <div className="catalog-filters"><label>Rechercher un parcours<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Docker, React, sécurité…" /></label><label>Thème<select value={theme} onChange={event => setTheme(event.target.value)}><option value="all">Tous les thèmes</option>{themes.map(theme => <option key={theme.id} value={theme.title}>{theme.title}</option>)}</select></label></div>
    <p className="results-count" role="status">{filtered.length} parcours · {catalogLessons.length} leçons dans le catalogue</p>
    {filtered.length === 0 && <section className="overview-panel"><h2>Aucun chemin trouvé.</h2><p>Essaie un autre mot ou change de thème.</p><button className="catalog-button secondary" onClick={() => { setSearch(''); setTheme('all') }}>Effacer les filtres</button></section>}
    <div className="catalog-grid">{filtered.map(course => <article className="catalog-course" data-active={course.id === activeCourseId} key={course.id}><div className="path-card-top"><span className="dashboard-chip">{course.theme}</span>{course.id === activeCourseId && <span className="active-indicator">● Actif</span>}</div><h2><a href={appHref(`/courses/${course.id}`)}>{course.title}</a></h2><p>Pour commencer : {courseMetadata(course.id)?.lessons[0].objective}</p><CourseProgress course={course} progress={progress} /><a className="text-link" href={appHref(`/courses/${course.id}`)}>Voir le parcours →</a></article>)}</div>
    </details>
  </main>
}

export default CoursesPage
