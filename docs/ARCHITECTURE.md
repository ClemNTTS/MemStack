# Architecture de l’atelier local

La branche `codex/local-first` produit un site statique. Le navigateur exécute React, calcule les échéances, corrige les défis et enregistre la progression. L’hébergeur distribue les fichiers de l’application. Aucun secret serveur ni service d’identité n’est nécessaire au parcours pédagogique.

## Entrée et navigation

`src/main.tsx` monte `LocalProgressProvider` et `LearningWorkspace`. Le fournisseur attend la lecture d’IndexedDB avant de rendre l’atelier. Un profil absent crée un état initial en mémoire. Un échec de lecture propose de réessayer et préserve le stockage existant.

`src/navigation/browser.ts` utilise le chemin en développement à la racine et un fragment dans le build ou sous un préfixe. Toujours construire les liens avec `appHref` et les chemins publics avec `appAsset`. Le fragment rend une URL comme `/#/today?start=lesson` rechargeable sans réécriture sur le serveur.

| Route logique | Responsabilité |
| --- | --- |
| `/` | Proposer les cartes inédites, puis les révisions dues, puis la prochaine leçon |
| `/courses`, `/courses/:id` | Explorer les parcours et choisir le parcours actif |
| `/today` | Respecter les actions explicites `?start=lesson` et `?start=cards` |
| `/reviews` | Proposer des lots volontaires de cinq cartes dues au maximum |
| `/library`, `/lessons/:id` | Relire les leçons terminées sans modifier les échéances |
| `/challenges`, `/challenges/:id` | Vérifier les prérequis, pratiquer et consulter les tentatives |
| `/profile` | Régler l’objectif, suivre les acquis, exporter et importer les données, contrôler le mode hors ligne |

## Données et transactions

La base IndexedDB `memstack.local` en version 2 contient un magasin `profiles`. Sa clé `personal` désigne un seul profil par origine et par espace de stockage du navigateur. Les appareils, ports et navigateurs ne se synchronisent pas.

1. `src/progress/localLearning.ts` sérialise les actions dans chaque onglet et transmet la révision de la dernière écriture confirmée.
2. `localDatabase.ts` relit l’enregistrement et contrôle sa révision dans une transaction. Une modification concurrente entraîne un refus. Recharger l’onglet avant de recommencer.
3. `localProfile.ts` contrôle les identifiants, dates, brouillons, préférences et tentatives. Une réponse de carte modifie ensemble l’échéance et l’historique. Une complétion ou une soumission retire son brouillon dans la même transaction.
4. Le fournisseur publie le nouvel état après la fin de la transaction. Un abandon ou un dépassement de quota ne doit jamais être annoncé comme une réussite.

Les instants sont enregistrés en UTC à partir de l’horloge de l’appareil. `src/review/schedule.ts` travaille en jours de 24 heures. Les XP et les séries sont recalculés dans `src/progress/gamification.ts` en jours civils de Paris. Les réponses aux défis ne changent ni la complétion des leçons ni le calendrier des cartes.

## Transfert de profil

La version du fichier JSON `memstack.local` est 1, indépendante de la version IndexedDB. Le fichier contient `progress`, `preferences`, `attempts` et `drafts` sous `profile`. La révision de concurrence reste propre à chaque appareil.

`src/progress/localImport.ts` distingue les sauvegardes locales, les exports de l’ancien compte et les caches historiques. Les exports de compte sont filtrés par chemins autorisés. La progression personnelle confirmée et les préférences enregistrées sur l’ancien serveur priment en cas de divergence avec son cache. Identité, données d’organisation et de paiement sont exclues. Les réponses libres peuvent contenir des informations personnelles.

L’import présente un aperçu. Remplacer ou réinitialiser un profil exige un export demandé pour sa révision courante, puis une confirmation. Le navigateur ne garantit pas que le téléchargement a été conservé. Vérifier le fichier sur un profil vierge avant toute opération irréversible. Voir le [protocole de restauration](MIGRATION_LOCALE.md).

## Catalogue et défis

Le catalogue versionné sous `src/data/catalog/` conserve ses identifiants et les corrections éditoriales. `src/review/catalogPlan.ts` détermine les cartes à découvrir et la prochaine leçon. `src/review/dailyQueue.ts` sélectionne les échéances atteintes.

Les 36 dossiers de [défis locaux](content/CHALLENGES.md) utilisent le questionnaire v5, le barème v4 et le format de tentative v3. Les affirmations et réponses publiques de `src/challenges/localStatements.ts` sont indépendantes des anciennes grilles privées. `localChallenge.ts` vérifie les prérequis et les cinq choix avant la correction. La lecture des anciens formats conserve les résultats historiques. Le navigateur ne peut garantir l’intégrité d’un score vis-à-vis d’un tiers.

## Distribution et cache hors ligne

`npm run build` génère le site sous `dist/`. Le plugin Vite `scripts/offline-build.ts` inventorie les ressources finales, calcule leurs empreintes SHA-256 et génère `sw.js` à partir de `src/pwa/worker.js`. Les fichiers publiés doivent correspondre à cette liste. Modifier un fichier après le build peut faire échouer le contrôle d’intégrité.

Le service worker s’exécute dans un contexte sécurisé, en HTTPS ou sur une adresse locale compatible. Tester avec `npm run preview`. Le serveur de développement n’enregistre pas le worker. Le cache dépend du périmètre d’enregistrement et de la version. Le téléchargement groupé inclut les ressources des leçons jamais ouvertes. L’installation échoue si une ressource requise est indisponible ou incohérente. L’ancienne version active reste utilisable pendant la préparation de la suivante.

Le worker sert les fichiers connus depuis Cache Storage. Les liens externes restent hors de ce périmètre. L’application attend une vérification de disponibilité avant d’annoncer le mode hors ligne. Le profil permet de relancer la préparation et de demander l’activation d’une mise à jour après fermeture des autres onglets. La suppression des anciens caches applicatifs à l’activation laisse IndexedDB intact. Effacer toutes les données du site dans le navigateur effacerait aussi la progression.

### Retrait du worker en cas de retour arrière

La commande `npm run build:recovery` produit une page d’export indépendante sans enregistrement de worker dans `dist-recovery/`. Après autorisation explicite de publication, servir `scripts/retire-worker.js` sous le nom `sw.js`, à la même adresse et sans mise en cache HTTP de ce fichier. Lors de son activation, ce worker retire uniquement les caches MemStack de son périmètre et se désinscrit. Il ne modifie pas IndexedDB. Fermer tous les onglets et rouvrir le site en ligne. Vérifier la désinscription et la conservation des données. Garder le fichier disponible pour les appareils qui se reconnecteront plus tard.

## Maintenance de la version connectée

Le commit `6da3174` conserve le code et les guides de la version connectée. Les références locales `archive/pre-local-6da3174` et `codex/cloud-maintenance` permettent de retrouver respectivement le point de départ et la ligne de maintenance. Utiliser par exemple `git show 6da3174:docs/ARCHITECTURE.md` dans le dépôt qui possède cet historique. La sauvegarde Git ne contient pas les données des comptes. Suivre le [plan de transition](MIGRATION_LOCALE.md) avant toute bascule. Toute publication ou modification des ressources distantes exige une autorisation distincte du propriétaire.
