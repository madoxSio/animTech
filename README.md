# animTech — temps réel pour les équipes d'animation

Projet final ESGI « Web en Temps Réel ». Les animateurs échangent en direct dans le salon de chaque activité ou sortie et y inscrivent des jeunes ; la direction publie des annonces, suit l'activité en direct et modère.

## Équipe

| Prénom | NOM         | Classe      |
| ------ | ----------- | ----------- |
| Madox  | À COMPLÉTER | À COMPLÉTER |

## Stack

- **Monorepo npm workspaces** : `apps/api` (Node 22, Fastify, socket.io), `apps/web` (Next.js 16, rendu serveur, Tailwind CSS + shadcn/ui, thème clair et sombre), `packages/shared` (types partagés front/back), `e2e` (tests Playwright)
- **PostgreSQL 16** (données) et **Redis 7** (présence, pub/sub temps réel)
- **Traefik** est le reverse proxy : `/api` vers l'API, le reste vers Next.js. Une seule origine pour HTTP, WebSocket et SSE.

## Lancer le projet en local

Prérequis : Docker et Docker Compose.

```bash
git clone https://github.com/madoxSio/animTech.git
cd animTech
cp .env.example .env        # valeurs prêtes pour le local
docker compose up --build -d     # ou : make up
```

Puis ouvrir <http://localhost:8080> et se connecter avec un compte de test (plus bas). Tableau de bord Traefik : <http://localhost:8081>.

Raccourcis : `make up`, `make down`, `make logs s=api`, `make seed`, `make reset`, `make ci`, `make e2e`. `make` seul liste toutes les commandes.

Vérifier l'API directement : `curl http://localhost:8080/api/health`.

### Variables d'environnement (`.env`)

| Variable                 | Rôle                                                                                                | Valeur locale                                          |
| ------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `POSTGRES_USER`          | Utilisateur PostgreSQL créé au premier lancement                                                    | `animtech`                                             |
| `POSTGRES_PASSWORD`      | Mot de passe de cet utilisateur                                                                     | `animtech`                                             |
| `POSTGRES_DB`            | Nom de la base                                                                                      | `animtech`                                             |
| `POSTGRES_PORT`          | Port de PostgreSQL exposé sur la machine                                                            | `5432`                                                 |
| `REDIS_PORT`             | Port de Redis exposé sur la machine                                                                 | `6379`                                                 |
| `DATABASE_URL`           | Connexion PostgreSQL quand l'API tourne hors Docker (dans Docker, `docker-compose.yml` la remplace) | `postgres://animtech:animtech@localhost:5432/animtech` |
| `REDIS_URL`              | Connexion Redis hors Docker (idem)                                                                  | `redis://localhost:6379`                               |
| `API_PORT`               | Port d'écoute de l'API                                                                              | `3000`                                                 |
| `LOG_LEVEL`              | Niveau de logs de l'API                                                                             | `info`                                                 |
| `JWT_SECRET`             | Clé de signature des sessions, 32 caractères minimum, à changer en production                       | `local-dev-secret-change-me-in-production-0123456789`  |
| `SESSION_TTL_SECONDS`    | Durée de validité d'une session                                                                     | `28800` (8 h)                                          |
| `COOKIE_SECURE`          | Cookie de session envoyé seulement en HTTPS (`true` en production)                                  | `false`                                                |
| `SEED_ON_START`          | Charge les fixtures au démarrage si la base est vide                                                | `true`                                                 |
| `IMAGE_STORAGE`          | Où ranger les photos : `s3` (Docker et production) ou `postgres` (API lancée hors Docker)           | `postgres` (`s3` dans Docker)                          |
| `S3_ENDPOINT`            | Adresse du service S3 (dans Docker : `http://storage:8333`)                                         | `http://localhost:8333`                                |
| `S3_BUCKET`              | Bucket des photos, créé au démarrage s'il n'existe pas                                              | `animtech-images`                                      |
| `S3_ACCESS_KEY_ID`       | Identifiant S3                                                                                      | `animtech`                                             |
| `S3_SECRET_ACCESS_KEY`   | Clé secrète S3, à changer en production                                                             | `animtech-local-secret`                                |
| `WEB_PORT`               | Port du site sur la machine                                                                         | `8080`                                                 |
| `TRAEFIK_DASHBOARD_PORT` | Port du tableau de bord Traefik                                                                     | `8081`                                                 |
| `API_INTERNAL_URL`       | Adresse de l'API pour le rendu serveur de Next.js hors Docker (dans Docker : `http://api:3000`)     | `http://localhost:3000`                                |
| `NEXT_PUBLIC_SOCKET_URL` | Adresse du WebSocket pour `make dev-web` uniquement ; vide en Docker (même origine)                 | `http://localhost:3000`                                |

## Développer sans reconstruire les images

```bash
npm install
docker compose up -d db redis   # seulement la base et Redis
make dev-api                    # base + Redis en Docker, API en local (port 3000)
make dev-web                    # front Next.js (http://localhost:3001)
npm test                        # tests unitaires
npm run typecheck               # vérification TypeScript
make up && make e2e             # tests de bout en bout (2 navigateurs)
```

## Documentation

- [Architecture](docs/architecture.md)
- [La clean architecture, de A à Z](docs/clean-architecture.md)
- [Journal des étapes](docs/architecture.md#journal-des-étapes)

## Qualité

`npm run ci` lance format, lint, types et tests, comme la CI GitHub Actions.

## Fixtures et comptes de test

Les fixtures (4 comptes, 21 jeunes fictifs, 5 activités, 4 plannings) sont **chargées automatiquement** au premier démarrage, quand la base est vide (`SEED_ON_START=true`). Les dates des activités et les âges des jeunes sont calculés à partir du jour du chargement : relance `make seed` avant une démo pour repartir sur des activités à venir.

Pour remettre la base à zéro avec les fixtures :

```bash
make seed        # ou : docker compose exec api node dist/seed.js
```

Hors Docker : `npm run seed -w @animtech/api`.

| Rôle              | Email                     | Mot de passe    |
| ----------------- | ------------------------- | --------------- |
| admin (direction) | `direction@animtech.test` | `Direction123!` |
| user (animateur)  | `lea@animtech.test`       | `Animateur123!` |
| user (animateur)  | `karim@animtech.test`     | `Animateur123!` |
| user (animateur)  | `ines@animtech.test`      | `Animateur123!` |

Toutes les données sont fictives : aucun prénom, date de naissance ou donnée de santé réelle.

### Ouvrir deux comptes en même temps

Les fenêtres d'un même navigateur partagent leurs cookies, donc la même session. Pour avoir Léa et Karim côte à côte :

- Léa sur <http://localhost:8080> et Karim sur <http://127.0.0.1:8080> (les cookies sont rangés par nom d'hôte) ;
- ou une fenêtre normale et une fenêtre privée ;
- ou deux navigateurs différents.

### Scénarios de démo prévus dans les fixtures

| Activité                | À faire                                                    | Résultat attendu                                                                                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Piscine                 | inscrire Aya                                               | accepté, vu en direct par le salon                                                                                                                                                                                                                 |
| Piscine                 | inscrire Lina                                              | refus : déjà inscrite sur l'accrobranche au même moment                                                                                                                                                                                            |
| Atelier cuisine         | inscrire un jeune (1 place restante), à deux en même temps | un seul accepté, l'autre reçoit « Complet »                                                                                                                                                                                                        |
| Éveil musical (3-5 ans) | inscrire Ismaël                                            | refus : taux d'encadrement dépassé (1 animateur pour 8 moins de 6 ans)                                                                                                                                                                             |
| Sortie cinéma           | —                                                          | inscriptions closes, pas de formulaire Planning : Karim a un planning en attente pour la semaine suivante. Connecte-toi en direction, ouvre **Planning > À valider**, valide-le : il apparaît en direct dans le planning de la semaine des autres. |

          |

### Bonus à montrer

| Bonus                 | À faire                                                                                                                        | Résultat attendu                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| En train d'écrire     | Karim tape un message sans l'envoyer                                                                                           | Léa voit « Karim est en train d'écrire… », qui disparaît à l'envoi       |
| Reprise après coupure | Karim : outils de développement → Réseau → « Hors ligne » (ou couper le Wi-Fi) ; Léa écrit 2 messages ; Karim repasse en ligne | bandeau « Connexion perdue », puis « Reconnecté : 2 messages rattrapés » |
| Photo par WebSocket   | 📷 dans un salon, choisir une image de moins de 1 Mo                                                                           | la photo apparaît chez tout le salon ; un fichier texte est refusé       |
| Messages privés       | Léa ouvre 2 onglets, Karim lui écrit depuis « Messages »                                                                       | le badge monte sur les 2 onglets ; lu sur l'un, remis à zéro sur l'autre |

## Site déployé

- Adresse : _à compléter après le premier déploiement_ (`https://<sous-domaine>.duckdns.org`)
- Mêmes comptes de test qu'en local.
- Chaque merge sur `main` avec une CI verte construit les images, les pousse sur GHCR et les déploie sur une VM Azure : voir [l'étape 9](docs/etapes/09-deploiement.md).
