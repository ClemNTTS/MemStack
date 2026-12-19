import type { Lesson } from '../types/lesson.ts'

export function homeAction(pending: number, due: number, lesson?: Lesson) {
  if (pending) return {
    title: pending === 1 ? 'Une carte à découvrir' : `${pending} cartes à découvrir`,
    description: 'Retrouve les notions de tes dernières leçons avant de retourner chaque carte.',
    label: 'Découvrir mes cartes',
    route: '/today?start=cards',
  }
  if (due) return {
    title: due === 1 ? 'Une carte à réviser' : `${due} cartes à réviser`,
    description: due > 5 ? 'Commence par cinq cartes. Tu choisiras ensuite si tu veux continuer.' : 'Essaie de te rappeler chaque réponse avant de la révéler.',
    label: 'Commencer la révision',
    route: '/reviews?start=cards',
  }
  if (lesson) return {
    title: lesson.title,
    description: `${lesson.estimatedMinutes} min · ${lesson.cardIds.length} nouvelles cartes`,
    label: 'Découvrir cette leçon',
    route: '/today?start=lesson',
  }
  return {
    title: 'Parcours terminé !',
    description: 'Tes cartes reviendront à leur prochaine échéance.',
    label: 'Explorer les parcours',
    route: '/courses',
  }
}
