# État de la migration locale

Ce relevé concerne la branche `codex/local-first`. [Le plan détaillé](MIGRATION_LOCALE.md) suit les travaux et les conditions de bascule. Le contenu de cette branche ne décrit pas les paramètres actuels du site publié.

## Repères vérifiables

| Référence | Portée |
| --- | --- |
| `6da3174` | Point de départ connecté, conservé par la référence locale `archive/pre-local-6da3174` |
| `f7e3463` | Profil IndexedDB, export JSON, lecture sélective des exports de compte et tests sur données fictives |
| `ebea0e8` | Atelier accessible sans compte, apprentissage local, profil et 36 défis v5 |
| Lots 4 et 5 | Distribution statique indépendante des services connectés et préparation du cache pour la réouverture hors ligne |

Les [règles produit](PRODUCT.md) décrivent l’usage. L’[architecture](ARCHITECTURE.md) décrit les transactions, le format des sauvegardes et la génération du cache.

## Vérifications à reproduire avant diffusion

- Partir d’une installation propre avec Node.js 24 ou ultérieur. Exécuter `npm ci`, `npm test`, `npm run build` puis `npm run preview`. Conserver les résultats du commit réellement testé.
- Sur une origine vierge, terminer deux leçons le même jour. Recharger pendant une leçon et pendant un défi. Vérifier les échéances, les XP et la reprise des brouillons.
- Utiliser [l’export fictif](../tests/fixtures/local-migration.json) pour contrôler les imports. Exporter le profil obtenu et le restaurer dans un autre navigateur. Contrôler aussi les refus en cas de fichier invalide et d’onglet concurrent.
- Sur ordinateur et téléphone, attendre la disponibilité hors ligne. Fermer tous les onglets, couper le réseau puis rouvrir le site. Essayer une leçon jamais ouverte, une illustration, une révision due, un défi déverrouillé et un export.
- Interrompre une mise à jour. Vérifier que la version précédente reste utilisable, reprendre le téléchargement puis contrôler la conservation du profil après activation. Tester les anciens liens et le retour arrière.
- Faire relire les 180 affirmations de la version locale. Les tests de combinaisons contrôlent le calcul des résultats et ne constituent pas une validation éditoriale.

## Avant toute fermeture de service

La branche locale de maintenance `codex/cloud-maintenance` conserve l’environnement connecté pour les opérations de transition. Les guides historiques sont consultables avec `git show 6da3174:docs/STATUS.md` ou `git show 6da3174:README.md`. Une autre copie du dépôt peut nécessiter la récupération préalable de l’historique Git.

Confirmer l’accès aux exports réels et leur restauration, l’assistance aux titulaires de comptes, les engagements en cours et les coûts résiduels. La suppression de fichiers dans le dépôt ne désactive ni les services déployés ni leur facturation. La publication, le changement de facturation et l’arrêt des services requièrent des autorisations distinctes.
