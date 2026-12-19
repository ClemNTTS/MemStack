import { appHref } from '../navigation/browser'
import { useLocalProgress } from '../progress/LocalProgressProvider'
import { useLearningPreference } from '../progress/learningPreference'
import { activityDay } from '../progress/gamification'
import { planLearning, getRelearningSuggestions } from '../review/catalogPlan'
import { homeAction } from '../review/homeAction'
import { catalogCourses } from '../data/catalog'
import { CourseProgress, learningStats } from './CatalogShared'
import WorkshopBackground from './WorkshopBackground'
import LearningRewards from './LearningRewards'
import './homeHub.css'

function Dashboard() {
  const { progress } = useLocalProgress()
  const { activeCourseId, dailyLessonGoal } = useLearningPreference()
  const course = catalogCourses.find(course => course.id === activeCourseId)!
  const plan = planLearning(course, progress)
  const { due } = learningStats(progress)
  const action = homeAction(plan.pendingCardIds.length, due, plan.lesson)
  const today = activityDay(new Date())
  const discoveredToday = Object.values(progress.completedLessons).filter(at => activityDay(new Date(at)) === today).length
  const suggestions = getRelearningSuggestions(progress)

  return <main className="dashboard home-page">
    <WorkshopBackground stage="rest" beat={0} />
    <section className="dashboard-session" aria-labelledby="today-title">
      <div>
        <p className="lesson-category">Aujourd’hui avec Mémo</p>
        <h1 id="today-title">{action.title}</h1>
        <p>{action.description}</p>
      </div>
      <a className="dashboard-cta" href={appHref(action.route)}>{action.label} <span aria-hidden="true">↗</span></a>
    </section>
    <div className="home-hub dashboard-columns">
      <section className="overview-panel" aria-labelledby="active-course">
        <p className="lesson-category">Ton parcours actif</p>
        <h2 id="active-course">{course.title}</h2>
        <CourseProgress course={course} progress={progress} />
        {plan.lesson && action.route !== '/today?start=lesson' &&
          <p><a className="text-link" href={appHref('/today?start=lesson')}>Passer à la leçon « {plan.lesson.title} » →</a></p>}
        <a className="text-link" href={appHref(`/courses/${course.id}`)}>Voir mon parcours →</a>
      </section>
      <LearningRewards hub />
    </div>
    <div className="home-goal">
      <span>Objectif du jour · {discoveredToday} / {dailyLessonGoal} leçon{dailyLessonGoal > 1 ? 's' : ''}</span>
      <a className="text-link" href={appHref('/profile')}>Ma progression et mes badges →</a>
    </div>
    {suggestions.length > 0 && <section className="relearning-section" aria-labelledby="relearning-title">
      <div className="section-heading"><h2 id="relearning-title">À relire si tu le souhaites</h2></div>
      <div className="relearning-grid">
        {suggestions.map(({ lesson, forgottenCardCount }) => <article className="overview-panel" key={lesson.id}>
          <h3>{lesson.title}</h3>
          <p className="muted">{forgottenCardCount} carte{forgottenCardCount > 1 ? 's oubliées' : ' oubliée'} sur plusieurs jours.</p>
          <a className="text-link" href={appHref(`/lessons/${lesson.id}`)}>Revoir avec Mémo →</a>
        </article>)}
      </div>
    </section>}
  </main>
}

export default Dashboard
