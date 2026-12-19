import { useState } from 'react'
import { ArrowRight, BookOpen, RotateCcw, Zap } from 'lucide-react'
import { appAsset, appHref } from '../navigation/browser'
import { catalogCourses, catalogLessons } from '../data/catalog'
import { localChallenges } from '../data/challenges'
import LegalLinks from '../legal/LegalLinks'
import './landing.css'

function SampleCard() {
  const [revealed, setRevealed] = useState(false)
  return <section className="discover-sample" aria-labelledby="sample-title">
    <div className="discover-sample-heading">
      <img src={appAsset('/memo/learning.webp')} width="60" height="56" alt="" />
      <p>Une carte avec Mémo<br /><span>Docker · exemple</span></p>
    </div>
    <h2 id="sample-title">Quelle différence entre une image et un conteneur Docker ?</h2>
    <p id="sample-answer" aria-live="polite">
      {revealed
        ? 'L’image est un modèle. Le conteneur est une instance créée à partir de ce modèle. Une même image peut servir à lancer plusieurs conteneurs.'
        : 'Essaie de le dire avec tes mots avant de retourner la carte.'}
    </p>
    <button type="button" aria-controls="sample-answer" aria-expanded={revealed} onClick={() => setRevealed(value => !value)}>
      <RotateCcw size={17} aria-hidden="true" />{revealed ? 'Masquer la réponse' : 'Révéler la réponse'}
    </button>
    <small>Cet exemple ne modifie pas ta progression.</small>
  </section>
}

export default function LandingPage() {
  return <main className="discover">
    <div className="discover-intro">
      <div>
        <p className="discover-label">MemStack · Gratuit et sans compte</p>
        <h1>Apprends à coder.<br /><span>Retiens les bases.</span></h1>
        <p>Du Web au déploiement, explore {catalogCourses.length} parcours de développement. Mémo t’aide à comprendre une notion, puis à la retrouver de mémoire quelques jours plus tard.</p>
        <div className="discover-actions">
          <a href={appHref('/courses')}>Explorer les parcours <ArrowRight size={18} aria-hidden="true" /></a>
          <a href={appHref('/')}>Ouvrir mon atelier</a>
        </div>
      </div>
      <SampleCard />
    </div>
    <div className="discover-method">
      <section>
        <BookOpen aria-hidden="true" />
        <h2>{catalogLessons.length} leçons courtes</h2>
        <p>Lis un exemple, réponds à une question et découvre le raisonnement qui mène à la réponse.</p>
      </section>
      <section>
        <RotateCcw aria-hidden="true" />
        <h2>Des révisions espacées</h2>
        <p>Indique ce que tu as retrouvé de mémoire. Les cartes oubliées reviennent plus vite, par lots de cinq au maximum.</p>
      </section>
      <section>
        <Zap aria-hidden="true" />
        <h2>{localChallenges.length} défis pratiques</h2>
        <p>Après les leçons préparatoires, examine un dossier, vérifie cinq affirmations et consulte la correction expliquée.</p>
      </section>
    </div>
    <section className="discover-data">
      <h2>Ta progression reste dans ce navigateur</h2>
      <p>Pour changer d’appareil ou garder une copie avant d’effacer les données du site, exporte ta progression depuis <a href={appHref('/profile')}>Mon profil → Mes données</a>.</p>
    </section>
    <LegalLinks />
  </main>
}
