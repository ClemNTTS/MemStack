# MemStack gratuit et local

Suivi au 19 décembre 2026. La branche locale `codex/local-first` part de `main` à `6da3174`. La référence locale `archive/pre-local-6da3174` conserve le code de départ. Le dernier workflow Pages réussi consulté correspond à ce commit. Le lot 6 décrit la mise en ligne séparée de la fermeture des services.

## Essayer la sauvegarde

1. Lancer `npm ci` puis `npm run dev`. Ouvrir [la page locale](http://127.0.0.1:3000/migration.html). Cette page autonome est aussi incluse dans le build de production. Dans l’application locale, ouvrir « Mon profil » puis « Mes données ».
2. Pour une répétition, utiliser [l’export fictif](../tests/fixtures/local-migration.json) sur une origine réservée aux essais. L’aperçu doit afficher une leçon, une carte, une réponse, un brouillon et 25 XP. Le document d’abonnement fictif est ignoré.
3. Enregistrer la copie, recharger, exporter le JSON puis le rouvrir dans un second profil de navigateur. Comparer les compteurs, le parcours et l’objectif de trois leçons. Le bouton d’export déclenche un téléchargement. Seule la réouverture du fichier confirme sa présence et sa lisibilité.
4. Pour une migration personnelle, utiliser « Exporter mes données » dans le profil connecté. Conserver le fichier complet à part et en privé. Il peut contenir des données d’identité et d’organisation. Ouvrir le fichier depuis la page locale, vérifier l’aperçu et les avertissements, puis créer une sauvegarde locale filtrée. Les réponses libres peuvent elles-mêmes contenir des informations personnelles. Les fichiers JSON ne sont pas chiffrés.
5. Pour changer de navigateur, domaine ou port, transférer le fichier local. Les données de `127.0.0.1` et celles de `memstack.fr` sont indépendantes. Le profil local est désormais utilisé pour les leçons, les révisions et les défis. Il ne se synchronise pas avec les données de l’ancien site. Prévoir un dernier export avant la bascule.

## Décisions d’architecture des lots 0 et 1

- `src/progress/localProfile.ts` définit le fichier `memstack.local` version 1. Le profil contient `progress`, `preferences`, `attempts` et `drafts`. Les XP et séries sont recalculés à partir des activités. Les identifiants de compte ne servent pas de clés locales.
- `localImport.ts` lit les chemins relatifs exacts de l’export personnel. Une préférence distante valide prime sur le cache. On conserve les corrections et leurs versions. Un brouillon ancien incompatible est signalé. Les nouvelles sélections QCM et les brouillons de leçon de l’onglet sont désormais inclus dans l’export de cette branche. Les anciens exports peuvent en être dépourvus.
- `localDatabase.ts` ouvre la base `memstack.local`, schéma 2, magasin `profiles`, clé `personal`. Le profil unique est enregistré en bloc pour préserver l’atomicité. Chaque écriture vérifie la révision relue dans la transaction. Un autre onglet doit recharger après un conflit. La révision exportée est distincte de la date du dernier téléchargement demandé. Une évolution de schéma est testée depuis la version 1. Mesurer le coût des écritures si l’historique devient volumineux.
- L’outil ne déclenche aucune écriture de progression distante. Réinitialiser la copie ne supprime ni compte ni ancien cache. Aucun effacement de la base en cas d’erreur. Le profil partagé reste accessible après déconnexion sur ce navigateur.
- Tests ciblés avec `node --test src/progress/localDatabase.test.ts`. Les tests utilisent `fake-indexeddb` comme dépendance de développement. Ils couvrent deux bases indépendantes, les tentatives historiques et actuelles, les doublons, les conflits, les fichiers invalides, une erreur de quota et la mise à niveau du stockage.

## Préparation de la bascule

L’inventaire en lecture seule confirme que des comptes et des organisations existent. Le projet utilise Blaze. Le workflow `content-reports.yml` est activé et programmé toutes les six heures. Un traitement réussi ne démontre pas qu’un appel facturable a eu lieu. Les identifiants, montants, fichiers personnels et résultats détaillés de l’inventaire restent hors du dépôt. Confirmer les engagements directement dans Stripe et les dépenses Google Cloud avant tout arrêt.

Proposition à valider avant publication, sans notification envoyée à ce stade.

- À J−30, annoncer la date de fin des écritures, l’export personnel et le canal d’assistance. Prévenir séparément les responsables d’organisation. Conserver la suppression de compte accessible et prévoir un export assisté lorsque la limite du service est atteinte (5 000 documents ou 8 Mio).
- À J−7, rappeler de sauvegarder les données et de vérifier une restauration sur un profil vierge. Conserver les anciens fichiers. Traiter les migrations incomplètes individuellement.
- À J, arrêter les écritures distantes seulement après accord, conserver un accès à l’export final, puis vérifier les sauvegardes. Reporter la fermeture tant que les données nécessaires ou les abonnements restent à traiter.
- En cas de retour arrière, conserver la copie IndexedDB et son export. Repartir du code de référence dans une branche dédiée, rétablir les paramètres vérifiés et tester avant toute republication autorisée. Une activité locale récente ne peut pas être réinjectée automatiquement dans l’ancien serveur.

## Résultat attendu

Un visiteur ouvre le site, choisit un parcours de développement et commence immédiatement. Après un premier chargement complet, il peut fermer le navigateur, couper Internet, revenir, terminer une leçon, réviser et corriger un défi. Il peut transférer ses données sur un autre appareil avec un fichier.

- Conserver Mémo, les 150 leçons, 450 cartes, 36 défis, parcours, prérequis pédagogiques, bibliothèque, XP, badges et séries. Garder les identifiants historiques et les échéances.
- Rendre toutes les activités gratuites. Conserver les lots de cinq cartes dues, la poursuite volontaire et les objectifs facultatifs. Retirer les plafonds journaliers.
- Garder un site statique sur GitHub Pages et le domaine actuel pendant la transition. Le site distribue le code et les contenus. Aucune progression ne quitte l'appareil. Les liens externes vers les sources restent facultatifs.
- Prévoir initialement un profil par navigateur et par origine. Deux personnes partageant le même profil navigateur partagent leurs données. Prévenir avant le premier import. Aucune synchronisation automatique ni récupération par email.
- Distinguer stockage local et coût total. Vérifier séparément le renouvellement du domaine et les services encore facturés. Un changement de domaine requiert un export puis un import.

## Lot 0 — Sécuriser la transition

- [x] Préserver le travail non commité, partir d’une branche dédiée sur `main`, conserver le commit de référence et vérifier le dernier workflow Pages réussi.
- [ ] Recenser comptes actifs, organisations, abonnements, exports nécessaires, tâches planifiées et dépenses réelles. Ne présumer ni absence d'utilisateurs ni absence de paiements.
- [x] Préparer une fenêtre d’export, un maintien des demandes de suppression et une procédure pour les fichiers volumineux.
- [x] Préparer des données de test fictives et ignorer les noms usuels des sauvegardes privées dans Git.
- [x] Documenter les décisions d’architecture et les consignes de transition. Les règles de production restent en vigueur.
- [ ] Confirmer la récupération effective des sauvegardes réelles et leur restauration avant tout arrêt.

**Critère de sortie** — Une copie récupérable des données nécessaires existe et le chemin de retour à la version précédente est documenté. Aucun service arrêté.

## Lot 1 — Construire le stockage et prouver la restauration

- [x] Définir un format de sauvegarde versionné, indépendant de Firebase. Inclure les leçons terminées, cartes, historique, préférences, objectifs, parcours actif, brouillons, tentatives et éléments de progression non recalculables.
- [x] Implémenter IndexedDB dans `src/progress/`. Réutiliser les validations de `storage.ts`, les types métier et les tests existants. Écrire la carte et son événement dans une même transaction. Confirmer l'action après validation de la transaction. Éviter les doublons en cas de double clic ou de deux onglets.
- [x] Lire l'ancien export de `AccountDataControls.tsx` produit avec `functions/src/accountLifecycle.mjs`. Filtrer par liste explicite les documents personnels de `server.documents` et les données de `localDeviceData`. Exclure identité, organisation, droits, paiements, classements et journaux techniques. Ne jamais conserver le fichier brut dans IndexedDB.
- [x] Proposer aussi la récupération explicite de `memstack.progress.v1` et des anciens caches personnels. Ne jamais fusionner automatiquement les comptes d'un appareil partagé. Un cache seul peut être incomplet.
- [x] Conserver les dates et versions historiques. Pour les conflits, privilégier les données serveur confirmées de l'export, signaler les divergences et les éléments ignorés. Préserver séparément les brouillons locaux compatibles. Ne jamais additionner deux fois les mêmes événements.
- [x] Afficher un aperçu avant import. En première version, restaurer dans un profil vide ou remplacer après sauvegarde et confirmation. Pas de fusion silencieuse. Rejeter les fichiers invalides et versions inconnues sans toucher aux données existantes.
- [x] Ajouter export JSON, date de dernière sauvegarde, rappel discret et réinitialisation confirmée. Expliquer les risques liés à l'effacement des données navigateur, à la navigation privée et à la perte de l'appareil. Afficher clairement les erreurs de stockage.

**Critère de sortie** — Tester ancien export → profil vide → export local → autre navigateur. Comparer les identifiants, dates, prochaines révisions, objectifs, brouillons et résultats. Tester une restauration répétée, un fichier tronqué, un quota de stockage atteint et une mise à niveau du schéma.

## Bilan des lots 2 et 3 sur la branche locale

L’entrée `src/main.tsx` monte directement `LocalProgressProvider` et `LearningWorkspace`. Le lot 4 a retiré l’ancien `App.tsx` et son fournisseur connecté. Le parcours local ne demande ni connexion au compte ni autorisation de paiement. La production connectée conserve ses propres règles et son historique. Les anciens liens de gestion ne sont plus disponibles dans cet atelier. Prévoir un accès distinct aux exports et à la suppression de compte avant toute bascule publique.

- `src/progress/localLearning.ts` met en file les modifications d’un même onglet et attend la fin de chaque transaction avant publication. Au premier lancement, le profil est vide. Un conflit de révision exige de recharger avant de continuer. Une erreur de lecture ne provoque aucune réinitialisation.
- Les dates de pratique et d’échéance sont des instants ISO UTC issus de l’horloge de l’appareil. Les intervalles utilisent des jours de 24 heures. Les XP, séries et objectifs affichés conservent le calendrier Europe/Paris pour maintenir la continuité avec les exports existants. La modification de l’horloge locale peut influer sur les résultats.
- Les brouillons de leçon et de défi sont supprimés dans la transaction qui enregistre la complétion ou la tentative. La [version publique v5](content/CHALLENGES.md) utilise des affirmations distinctes du questionnaire serveur. Les réponses et le barème locaux sont consultables par l’apprenant. Le service d’analyse historique reste inchangé sur le serveur et n’intervient plus dans cette interface.
- Vérification navigateur sur un build local vierge avec deux leçons Docker, reprise à l’étape 3, six cartes, 70 XP, objectif modifié, reprise d’un défi après rechargement, correction à 5/5 et historique persistant. Tests automatisés dans `src/progress/localLearning.test.ts` et `src/challenges/localChallenge.test.ts` pour les lots de cinq puis une carte, les écritures concurrentes, les 1 152 combinaisons de réponses et l’import des tentatives.
- Les tests vérifient la logique de correction. Prévoir une relecture pédagogique des 180 affirmations avant diffusion. Le bilan suivant détaille les essais hors ligne.

## Lot 2 — Rendre le parcours Développement autonome

- [x] Monter le fournisseur local depuis `src/main.tsx` à la place du couple `App.tsx` et `ProgressProvider.tsx`. Remplacer les états de connexion et synchronisation par ouverture locale, prêt, erreur et récupération. Retirer les dépendances à Auth, aux droits Premium et à la présence du réseau.
- [x] Remplacer `commitLearningAction` par des transactions locales. Garder `src/review/schedule.ts`, les règles d'échéance et les identifiants. Conserver les dates absolues pour les échéances et documenter la convention de jour pour les séries.
- [x] Adapter préférences, brouillons, profil et récompenses. Vérifier la parité des XP avant et après migration. Signaler les éventuelles différences impossibles à reconstruire.
- [x] Simplifier l'accueil autour d'une action principale. Proposer d'abord les cartes inédites en attente, puis les révisions dues, puis la prochaine leçon. Laisser le choix d'apprendre une autre notion.
- [x] Remplacer les contrôles du compte par « Mes données ». Retirer les classements distants, l'administration et l'envoi de signalements. Une commande « Copier les détails du problème » peut conserver l'utilité des signalements sans transmettre de données.

**Critère de sortie** — Depuis un navigateur vierge, terminer deux leçons le même jour, reprendre après fermeture, réviser plus de cinq cartes dues sans avancer les futures et vérifier la persistance sans compte ni appel serveur.

## Lot 3 — Corriger les défis hors ligne

- [x] Lire `docs/content/CHALLENGES.md`. Extraire la logique pure de correction, conserver les 36 dossiers, le barème de 4/5, les versions, les prérequis et les explications. Ne jamais exécuter de code utilisateur.
- [x] Définir un format pédagogique public pour les corrections locales, après révision explicite de la règle actuelle sur les corrigés serveur. Ne pas importer les clés privées actuelles dans le frontend. Préparer une nouvelle version publique si les questions actuelles doivent rester confidentielles pendant la transition.
- [x] Accepter que les réponses locales soient inspectables. Présenter les résultats comme un entraînement personnel. Ne publier aucun corrigé réutilisable contre une évaluation serveur encore active. Séparer la fin des soumissions distantes de la fermeture des exports.
- [x] Remplacer `ChallengeAccessGate` et les appels distants de `ChallengeProvider`. Sauvegarder la tentative avant d'afficher la correction, garder chaque essai distinct et les anciens résultats lisibles. Retirer tout appel au service Mistral de l’interface locale.

**Critère de sortie** — Vérifier les 36 dossiers avec des cas connus, notamment 3/5 et 4/5, la reprise d'un brouillon et une nouvelle tentative sans écraser la précédente.

## Bilan des lots 4 et 5

La branche locale de maintenance `codex/cloud-maintenance` conserve le serveur, ses procédures et ses protections au commit `6da3174`. La branche locale `archive/enterprise-workspace-wip` conserve également les cinq fichiers en cours avant le retrait de l’interface Entreprise. Aucun service distant, compte, abonnement ou déploiement n’a été modifié. Les coûts éventuels subsistent.

- Sur une copie propre de l’index Git avec Node 24, `npm ci`, les 137 tests et `npm run build` réussissent sans secret. Le cache couvre 49 ressources, soit environ 4,53 Mo avant compression. Le JavaScript principal pèse 941 ko, soit 273 ko gzip. Vite signale sa taille.
- Le contrôle statique du build ne retrouve aucun point d’accès Firebase ou Stripe. Les anciens liens tels que `#/business` affichent une page de transition. La vérification des requêtes dans un navigateur reste à reproduire avant diffusion.
- Vérification sur le build de production local après fermeture du seul onglet et arrêt du serveur. Réouverture directe d’une leçon jamais consultée, deux leçons Docker terminées, six cartes et 70 XP. À 390 × 844, un défi inédit reprend deux réponses après rechargement puis affiche 5/5. Le profil indique « Disponible hors ligne ».
- Les tests simulent l’interruption d’une installation, la réparation, le changement de version, plusieurs onglets et le retrait du worker. Restent à vérifier sur appareil réel le mode avion, l’export hors ligne suivi d’une restauration et la conservation des données après une mise à jour interrompue. Voir [la procédure](PWA.md).

## Lot 4 — Retirer Entreprise et les services distants du produit

- [x] Retirer les routes, sélecteurs, offres, démos, missions, évaluations, ressources et tests propres à Entreprise dans `src/`, `public/enterprise/` et `shared/enterprise*`. Vérifier les imports partagés avant suppression. Prévoir une page d'information temporaire pour les anciens liens et invitations.
- [x] Retirer les pages Premium, paiements, connexion, administration, gestion des équipes et leurs styles. Revoir la présentation, les métadonnées, le manifeste et les pages d'information. Expliquer les données locales et les requêtes nécessaires à l'hébergement statique.
- [x] Retirer `src/firebase/`, les dépendances et variables devenues inutiles, le script App Check dans Vite et les traitements de signalements distants. Conserver les corrections éditoriales et les tests pédagogiques.
- [x] Simplifier `package.json`, les fichiers de verrouillage et les workflows Pages et Verify. Supprimer le workflow de signalements devenu inutile. Maintenir une version de maintenance séparée du backend tant que l'export ou les opérations de clôture en dépendent.
- [x] Mettre à jour README, AGENTS, PRODUCT, ARCHITECTURE et STATUS. Archiver les procédures historiques utiles hors de la documentation active.

**Critère de sortie** — Une installation propre construit et teste la version locale sans secrets, dépendance Firebase ou Functions. Aucun écran actif ne propose de compte, abonnement ou organisation. Contrôler les requêtes réseau et le contenu du build.

## Lot 5 — Garantir le fonctionnement hors ligne

- [x] Compléter `src/pwa/install.ts` et `public/manifest.webmanifest` avec un service worker. Générer la liste des ressources du build, y compris modules chargés à la demande, leçons, images, polices, Mémo et défis. Mesurer la taille du téléchargement.
- [x] Afficher « Disponible hors ligne » uniquement après mise en cache complète. Si le téléchargement échoue, permettre de le reprendre. Conserver la version précédente jusqu'à disponibilité de la suivante.
- [x] Séparer les caches applicatifs des données IndexedDB. Proposer les mises à jour hors session. Vérifier qu'un changement de version conserve progression et brouillons. Prévoir une procédure de retrait du service worker en cas de retour arrière.
- [ ] Tester sur le build de production avec routes à fragment, sur ordinateur et mobile. Charger une fois, fermer tous les onglets, couper le réseau, rouvrir puis accéder à une leçon et un défi jamais consultés. Tester également une mise à jour interrompue.

**Critère de sortie** — Une session complète fonctionne après redémarrage en mode avion. Le premier téléchargement et les mises à jour demandent Internet. Les données restent exportables hors ligne.

## Lot 6 — Basculer puis arrêter les services

Le 19 décembre 2026, le propriétaire a confirmé le test sur téléphone, l’absence de progression à récupérer sur les anciens comptes de test et la publication sur memstack.fr. Le calendrier de notification proposé pour des utilisateurs actifs ne s’applique donc pas à cette bascule. Aucun arrêt de service, changement de facturation ou effacement n’a été autorisé. L’ancien site reste reproductible depuis le commit `6da3174`. Sa remise en ligne nécessiterait de vérifier séparément ses paramètres et autorisations.

### Publication et contrôle

- Vérifier les tests, les deux builds et la destination GitHub Pages. Le workflow Pages se lance manuellement sur `main` avec la confirmation `PUBLIER` après accord. Le workflow Verify reste automatique.
- Vérifier l’accueil, le profil, la disponibilité hors ligne et `/migration.html` sur le domaine final. Pour contrôler un import, utiliser un profil de navigateur vierge avec le fichier fictif, jamais une progression existante. Les sauvegardes et nouvelles activités restent dans ce navigateur.
- La commande `npm run build:recovery` produit séparément `dist-recovery/`. Vérifier avec `npm run preview -- --outDir dist-recovery` sur la même origine de test. L’accueil de secours propose uniquement l’export local et le script `sw.js` retire le cache applicatif. Fermer puis rouvrir les onglets en ligne pour laisser le navigateur récupérer le nouveau worker. Ne jamais effacer les données du site.
- En cas d’incident, privilégier la dernière version locale compatible avec la base existante. Si l’atelier doit rester indisponible, publier uniquement après accord le contenu de `dist-recovery/` sur la même origine. Le workflow Pages normal ne publie que `dist/`. Vérifier l’export puis rétablir un build compatible après accord.

### Suivi

La [mise en ligne du commit `39fa869`](STATUS.md) a réussi. Les cases regroupant plusieurs contrôles restent ouvertes jusqu’à leur validation complète.

- [ ] Tester la nouvelle version sur une origine de prévisualisation avec des données fictives. Vérifier la restauration, les anciens liens, la navigation clavier et mobile, les migrations et le retour arrière. Lancer `npm test` et `npm run build` à chaque lot. Tant que le serveur évolue, conserver les tests Functions et émulateurs applicables.
- [x] Avant bascule, garantir l'accès à l'ancien export jusqu'à la date annoncée. Si les deux versions coexistent, définir une date de fin des écritures distantes et proposer un dernier export. Expliquer qu'une progression locale ne remonte plus dans le cloud.
- [ ] Après accord explicite du propriétaire, publier la version locale. Vérifier la restauration sur le domaine final et conserver une possibilité de retour arrière compatible avec les sauvegardes locales.
- [ ] Après la période de migration, traiter les abonnements éventuels, clôturer les opérations de compte et vérifier les obligations de conservation. Avec autorisation distincte, retirer les services déployés, tâches, webhooks, secrets, accès et ressources facturables devenus inutiles. Vérifier la facturation réelle. Retirer ensuite les derniers fichiers backend et de configuration inutilisés du dépôt actif.
- [ ] Décider séparément de la suppression définitive du projet Firebase. Elle n'est pas nécessaire au fonctionnement local. Ne la lancer qu'après validation des sauvegardes, des dépendances du projet et accord explicite.

**Définition de fin** — Toutes les activités Développement sont gratuites et réalisables hors ligne après installation. Un export restaure la progression dans un autre navigateur. Aucun service distant ne participe à l'apprentissage. Le coût résiduel éventuel est identifié et accepté.
