# animTech — temps réel pour les équipes d'animation

Projet final ESGI « Web en Temps Réel ». Les animateurs échangent en direct dans le salon de chaque activité ou sortie et y inscrivent des jeunes ; la direction publie des annonces, suit l'activité en direct et modère.

## Équipe

| Prénom | NOM         | Classe      |
| ------ | ----------- | ----------- |
| Madox  | À COMPLÉTER | À COMPLÉTER |

## Stack

- **Monorepo npm workspaces** : `apps/api` (Node 22, Fastify), `apps/web` (React, Vite), `packages/shared` (types partagés front/back)
- **PostgreSQL 16** (données) et **Redis 7** (présence, pub/sub temps réel)
- **nginx** sert le front et relaie `/api` vers l'API (une seule origine, WebSocket et SSE compris)

## Lancer le projet en local

Prérequis : Docker et Docker Compose.

```bash
git clone https://github.com/madoxSio/animTech.git
cd animTech
cp .env.example .env        # valeurs prêtes pour le local
docker compose up --build -d
```

Puis ouvrir <http://localhost:8080>. La page affiche l'état de l'API, de PostgreSQL et de Redis.

Vérifier l'API directement : `curl http://localhost:8080/api/health`.

### Variables d'environnement (`.env`)

| Variable            | Rôle                                                                                                | Valeur locale                                          |
| ------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `POSTGRES_USER`     | Utilisateur PostgreSQL créé au premier lancement                                                    | `animtech`                                             |
| `POSTGRES_PASSWORD` | Mot de passe de cet utilisateur                                                                     | `animtech`                                             |
| `POSTGRES_DB`       | Nom de la base                                                                                      | `animtech`                                             |
| `POSTGRES_PORT`     | Port de PostgreSQL exposé sur la machine                                                            | `5432`                                                 |
| `REDIS_PORT`        | Port de Redis exposé sur la machine                                                                 | `6379`                                                 |
| `DATABASE_URL`      | Connexion PostgreSQL quand l'API tourne hors Docker (dans Docker, `docker-compose.yml` la remplace) | `postgres://animtech:animtech@localhost:5432/animtech` |
| `REDIS_URL`         | Connexion Redis hors Docker (idem)                                                                  | `redis://localhost:6379`                               |
| `API_PORT`          | Port d'écoute de l'API                                                                              | `3000`                                                 |
| `LOG_LEVEL`         | Niveau de logs de l'API                                                                             | `info`                                                 |
| `WEB_PORT`          | Port du site sur la machine                                                                         | `8080`                                                 |

## Développer sans reconstruire les images

```bash
npm install
docker compose up -d db redis   # seulement la base et Redis
npm run dev:api                 # API avec rechargement auto (port 3000)
npm run dev:web                 # front Vite (http://localhost:5173)
npm test                        # tests unitaires
npm run typecheck               # vérification TypeScript
```

## Documentation

- [Architecture](docs/architecture.md)
- [La clean architecture, de A à Z](docs/clean-architecture.md)
- [Journal des étapes](docs/architecture.md#journal-des-étapes)

## Qualité

`npm run ci` lance format, lint, types et tests, comme la CI GitHub Actions.

## Fixtures et comptes de test

À venir (étape 2).

## Site déployé

À venir.
