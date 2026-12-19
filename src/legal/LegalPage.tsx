import { appHref } from '../navigation/browser'
import LegalLinks from './LegalLinks'
import { legalConfig } from './legalConfig'
import './legal.css'

export const legalTitles: Record<string, string> = {
  '/legal': 'Mentions légales',
  '/privacy': 'Confidentialité',
  '/terms': 'Conditions d’utilisation',
}
export const legalPaths = Object.keys(legalTitles)

function Publisher() {
  return <>
    <section>
      <h2>Éditeur et contact</h2>
      <p>{legalConfig.publisherName} publie MemStack. Pour une question sur le site, tes données ou un ancien compte, écris à {legalConfig.supportEmail}. Ne joins ni mot de passe ni sauvegarde personnelle.</p>
    </section>
    <section>
      <h2>Hébergement</h2>
      <p>Le site public est hébergé sur GitHub Pages. Ton navigateur y télécharge les fichiers de l’application et les ressources pédagogiques. Le stockage de ta progression se fait sur ton appareil.</p>
      <a href={appHref('/privacy')}>Comprendre le stockage local</a>
    </section>
  </>
}

function Privacy() {
  return <>
    <section>
      <h2>Ce que garde ton navigateur</h2>
      <p>MemStack enregistre tes préférences, les leçons terminées, les cartes, les dates de révision, les brouillons et les tentatives de défis dans une base locale appelée IndexedDB. L’application calcule tes XP et tes séries à partir de cet historique.</p>
      <p>Les personnes qui partagent ton profil de navigateur sur ce site peuvent consulter et modifier cette progression. Un autre navigateur ou un autre appareil ne la reçoit pas automatiquement.</p>
    </section>
    <section>
      <h2>Ce qui passe par le réseau</h2>
      <p>Le chargement du site et la recherche de mises à jour nécessitent des requêtes vers l’hébergeur. Celui-ci reçoit notamment l’adresse IP de ta connexion et les chemins des fichiers demandés. L’application locale n’envoie pas tes réponses ni tes sauvegardes à un serveur.</p>
      <p>Le navigateur conserve aussi une copie des fichiers du site pour l’utilisation hors ligne. Les liens vers des sources externes ouvrent des sites qui ont leurs propres pratiques de confidentialité.</p>
    </section>
    <section>
      <h2>Conserver ou effacer une copie</h2>
      <p>Dans <a href={appHref('/profile')}>Mon profil → Mes données</a>, tu peux exporter ta progression, importer un fichier ou réinitialiser ton profil local après export. Les fichiers JSON ne sont pas chiffrés. Garde-les dans un emplacement privé.</p>
      <p>Effacer les données du site ou fermer une fenêtre privée peut faire disparaître ta progression. Les fichiers téléchargés et les données de l’ancienne version connectée sont distincts. Une réinitialisation locale ne les efface pas.</p>
      <p>Pour une question sur tes anciennes données, contacte {legalConfig.supportEmail} sans envoyer de fichier personnel.</p>
    </section>
  </>
}

function Terms() {
  return <>
    <section>
      <h2>Apprendre gratuitement</h2>
      <p>Cette version de MemStack permet d’étudier le développement sans inscription. Tu peux suivre plusieurs leçons par jour et réviser toutes les cartes arrivées à échéance. Certains défis demandent d’abord de terminer les leçons associées.</p>
    </section>
    <section>
      <h2>Utiliser les exercices</h2>
      <p>Les extraits de code servent à comprendre des situations techniques. MemStack ne les exécute pas. Les corrections sont accessibles sur l’appareil et les résultats servent à ton entraînement personnel.</p>
    </section>
    <section>
      <h2>Changer d’appareil</h2>
      <p>Avant de quitter ce navigateur, télécharge une sauvegarde dans <a href={appHref('/profile')}>Mon profil → Mes données</a>. Vérifie le fichier sur le nouvel appareil avant d’effacer l’original. L’application ne peut pas retrouver une progression perdue sans copie.</p>
    </section>
  </>
}

export default function LegalPage({ path }: { path: string }) {
  return <main className="legal-page">
    <a href={appHref('/discover')}>← Découvrir MemStack</a>
    <p className="legal-eyebrow">MEMSTACK · VERSION LOCALE</p>
    <h1>{legalTitles[path]}</h1>
    {!legalConfig.approved && <aside className="legal-draft">Document en préparation. L’éditeur doit encore vérifier et compléter ces informations avant publication.</aside>}
    {path === '/legal' && <Publisher />}
    {path === '/privacy' && <Privacy />}
    {path === '/terms' && <Terms />}
    <LegalLinks />
  </main>
}
