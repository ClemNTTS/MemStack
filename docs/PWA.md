# MemStack sur téléphone

MemStack peut être ajoutée à l’écran d’accueil et s’ouvrir dans une fenêtre dédiée, sans la barre d’adresse du navigateur. Le manifeste décrit l’application, son point d’entrée, sa portée, ses couleurs et ses icônes. Les métadonnées Apple couvrent aussi les versions de Safari utilisant ces indications.

## Installation

- Sur **Android**, ouvrir la version locale sur une origine HTTPS dans Chrome ou un navigateur compatible. Dans le profil, « Installer MemStack » apparaît si le navigateur propose son invitation native. Sinon, ouvrir le menu du navigateur et choisir « Installer l’application » ou « Ajouter à l’écran d’accueil ».
- Sur **iPhone ou iPad**, ouvrir le site dans Safari, ouvrir le menu de partage, choisir « Sur l’écran d’accueil », puis « Ajouter ». Si l’option est présente, laisser « Ouvrir comme app web » activée.
- Le profil contient les instructions et n’affiche pas la section d’installation dans une fenêtre déjà en mode autonome. Aucun dialogue d’installation ne s’ouvre automatiquement.

Selon le navigateur, l’installation peut produire une application autonome ou un raccourci. L’invitation native Android dépend de l’éligibilité et des choix du navigateur. Son absence ne doit pas bloquer les instructions manuelles. Sur iOS, l’application ne peut pas déclencher directement le dialogue d’ajout.

## Préparer le mode hors ligne

Construire avec `npm run build` puis lancer `npm run preview`. Sur le même ordinateur, utiliser l’adresse de boucle locale affichée par Vite. Sur un téléphone, utiliser une origine de test HTTPS autorisée. Le serveur de développement ne prépare aucun cache hors ligne. Cette procédure concerne la branche locale et ne décrit pas le site publié.

1. Ouvrir MemStack en ligne dans le navigateur ou la fenêtre installée qui servira à apprendre. Attendre « Disponible hors ligne » dans « Mon profil ». L’icône sur l’écran d’accueil ne garantit pas la fin du téléchargement.
2. En cas d’interruption, vérifier la connexion et l’espace disponible puis choisir « Réessayer ». L’application conserve la version active pendant le téléchargement de la suivante.
3. Fermer tous les onglets, passer en mode avion et rouvrir l’application. Tester une nouvelle leçon, les cartes, un défi déverrouillé et la reprise d’un brouillon. Exporter le fichier JSON et contrôler sa restauration dans un profil de test distinct. Les sources externes nécessitent toujours Internet.
4. Revenir en ligne pour vérifier les mises à jour dans le profil. Terminer sa session et fermer les autres onglets avant « Appliquer et recharger ». Vérifier la progression et les brouillons après activation.

## Stockage et maintenance

Le service worker conserve les ressources statiques dans Cache Storage. Les leçons et les défis font partie du JavaScript distribué. IndexedDB conserve la progression. Un changement de navigateur, de port, de domaine ou de contexte de stockage peut ouvrir un profil vierge. L’effacement des données du site peut supprimer les deux stockages. Garder une sauvegarde JSON privée sur un autre support.

Le build affiche le nombre de ressources et leur volume avant compression. Voir [l’architecture](ARCHITECTURE.md) pour le retrait du service worker et [le bilan des essais](MIGRATION_LOCALE.md) pour les limites de validation.
