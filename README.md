# MemStack

MemStack est une application gratuite pour apprendre le développement sans compte. Une leçon courte introduit une notion, des cartes la font revenir au bon moment et des défis permettent de l’appliquer. La progression reste dans le navigateur.

## Lancer l’atelier

Utiliser Node.js 24 ou plus récent et npm depuis la racine du dépôt.

```sh
npm ci
npm run dev
```

Ouvrir [l’atelier de développement](http://127.0.0.1:3000/). Aucun compte de service ni secret n’est nécessaire. Le parcours Docker permet de découvrir les premières cartes en quelques minutes.

## Vérifier la version distribuée

```sh
npm test
npm run build
npm run preview
```

Ouvrir l’adresse indiquée par Vite. La version construite utilise des routes à fragment, par exemple `/#/courses`. Dans **Mon profil → Accès hors ligne**, attendre « Disponible hors ligne ». Fermer les onglets, couper le réseau puis rouvrir le site à la même adresse. Le premier téléchargement, les mises à jour et les liens vers les sources externes nécessitent une connexion.

## Emporter sa progression

Dans **Mon profil → Mes données**, exporter le fichier JSON. Pour le restaurer, ouvrir le même panneau dans le navigateur de destination, sélectionner le fichier et vérifier l’aperçu. Les anciens exports de compte sont également acceptés pour la progression personnelle.

Un navigateur partagé donne accès au même profil local. Un changement de port, de domaine ou de navigateur ouvre un espace distinct. Les fichiers exportés sont en clair. Les garder en lieu sûr, hors du dépôt, surtout avant de vider les données du site.

## Repères

- [Produit et règles pédagogiques](docs/PRODUCT.md)
- [Architecture et stockage](docs/ARCHITECTURE.md)
- [Catalogue](docs/CURRICULUM.md), [rédaction des leçons](docs/content/WORKFLOW.md) et [défis](docs/content/CHALLENGES.md)
- [État de la migration](docs/STATUS.md) et [plan de transition](docs/MIGRATION_LOCALE.md)

La publication sur GitHub Pages est manuelle depuis `main`. Le workflow Verify teste les changements sans publication. La page `/migration.html` permet de gérer les sauvegardes sans ouvrir l’atelier. Voir [le lot 6](docs/MIGRATION_LOCALE.md) pour le retour arrière.
