import { appHref } from '../navigation/browser'
import LegalLinks from '../legal/LegalLinks'
import { legalConfig } from '../legal/legalConfig'

export default function TransitionPage() {
  return <main className="legal-page">
    <p className="legal-eyebrow">MEMSTACK · VERSION LOCALE</p>
    <h1>Ce lien appartient à l’ancienne version</h1>
    <p>Tu peux maintenant apprendre le développement gratuitement, sans compte. Cet atelier ne traite plus les invitations d’équipe ni les demandes de connexion. Ouvrir ce lien ne modifie aucun ancien compte ou abonnement.</p>
    <a href={appHref('/')}>Ouvrir mon atelier →</a>
    <section>
      <h2>Tu as déjà exporté ta progression ?</h2>
      <p>Ouvre <a href={appHref('/profile')}>Mon profil → Mes données</a>, sélectionne ton fichier JSON et vérifie l’aperçu. Seule ta progression personnelle de développement peut être restaurée. Les données d’équipe restent exclues.</p>
      <p>Pour toute demande concernant l’ancienne version, écris à {legalConfig.supportEmail}. Garde tes mots de passe, tes liens d’invitation et tes sauvegardes privés.</p>
    </section>
    <LegalLinks />
  </main>
}
