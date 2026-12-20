# Arborescence commentée

Chaque fichier de `apps/` en une ligne. Les fichiers de test (`*.test.ts`) sont à côté du fichier qu'ils testent.

## Lire l'API dans le bon ordre

Du centre vers l'extérieur : `domain` → `application` → `infrastructure` → `interface` → `main.ts`.
Les `import` vont toujours vers le centre (voir [clean-architecture.md](clean-architecture.md)).

## `apps/api` — le serveur

```
apps/api/
├── Dockerfile               image de prod en 3 étapes (deps, build, runtime)
├── package.json             dépendances et scripts (dev, build, test, seed)
├── tsconfig.json            hérite de tsconfig.base.json, ajoute les types Node
├── tsup.config.ts           compile src/main.ts et src/seed.ts vers dist/
└── src/
    ├── domain/                          ① LE MÉTIER — TypeScript pur, n'importe rien
    │   ├── shared/
    │   │   ├── result.ts                type Result<T, E> : ok(valeur) ou fail(erreur), pour les refus métier
    │   │   └── time-slot.ts             value object « créneau » : début < fin, overlaps()
    │   ├── activity/
    │   │   ├── activity.ts              entité Activity : capacité, statut, inscriptions, enroll() et ses 5 refus
    │   │   └── supervision.ts           règle ACM : requiredStaff(âges) → nb d'animateurs nécessaires
    │   ├── child/child.ts               type Child + ageAt(enfant, date)
    │   └── user/user.ts                 type User + rôles 'animateur' | 'direction'
    │
    ├── application/                     ② CE QU'ON PEUT FAIRE — n'importe que domain
    │   ├── ports/                       les « prises » : interfaces que l'infrastructure implémentera
    │   │   ├── activity-repository.ts   findById, list, scheduleOfChild, save
    │   │   ├── child-repository.ts      findById, list
    │   │   ├── user-repository.ts       findById, findCredentialsByEmail
    │   │   ├── password-hasher.ts       hash, verify
    │   │   ├── token-service.ts         issue, verify (jeton de session)
    │   │   └── health-probe.ts          check() d'une dépendance
    │   └── use-cases/                   une action = une classe avec execute()
    │       ├── login.ts                 email + mot de passe → utilisateur + jeton, ou INVALID_CREDENTIALS
    │       ├── authenticate.ts          jeton → utilisateur (servira aussi pour WebSocket et SSE)
    │       ├── list-activities.ts       renvoie toutes les activités
    │       └── get-health.ts            état de Postgres et Redis
    │
    ├── infrastructure/                  ③ LES TECHNOS — implémentent les ports
    │   ├── postgres/
    │   │   ├── pool.ts                  crée le pool de connexions pg
    │   │   ├── migrate.ts               applique les migrations au démarrage (avec verrou)
    │   │   ├── migrations/001-initial.ts   SQL : tables users, children, activities, enrollments
    │   │   ├── migrations/index.ts      liste ordonnée des migrations
    │   │   ├── pg-activity-repository.ts   ActivityRepository en SQL (lignes ↔ entité Activity)
    │   │   ├── pg-child-repository.ts   ChildRepository en SQL
    │   │   ├── pg-user-repository.ts    UserRepository en SQL
    │   │   └── postgres-health-probe.ts HealthProbe : SELECT 1
    │   ├── redis/
    │   │   ├── client.ts                crée le client ioredis (pub/sub temps réel à venir)
    │   │   └── redis-health-probe.ts    HealthProbe : PING
    │   ├── security/
    │   │   ├── scrypt-password-hasher.ts   PasswordHasher avec scrypt (hash salé)
    │   │   └── jose-token-service.ts    TokenService avec JWT signé (librairie jose)
    │   └── fixtures/
    │       ├── data.ts                  comptes de test, 16 jeunes fictifs, 5 activités
    │       └── load-fixtures.ts         vide la base et insère les fixtures
    │
    ├── interface/                       ④ LES PORTES D'ENTRÉE — traduisent, ne décident rien
    │   └── http/
    │       ├── server.ts                crée Fastify, enregistre cookie + routes sous /api
    │       ├── plugins/auth.ts          requireAuth() : lit le cookie, remplit request.user, 401/403
    │       ├── presenters.ts            entité → JSON du contrat partagé (toActivitySummary…)
    │       └── routes/
    │           ├── health.routes.ts     GET /api/health
    │           ├── auth.routes.ts       POST /login, POST /logout, GET /me
    │           └── activity.routes.ts   GET /api/activities
    │           (à venir : interface/ws pour WebSocket, interface/sse pour SSE)
    │
    ├── config/env.ts                    lit et valide les variables d'environnement (Zod)
    ├── main.ts                          ⑤ COMPOSITION ROOT : crée les adapters, les injecte, démarre
    └── seed.ts                          script : recharge les fixtures (node dist/seed.js)
```

## `apps/web` — le front

```
apps/web/
├── Dockerfile               build Vite puis nginx
├── nginx.conf               sert le front, relaie /api vers l'API (réglé pour WS et SSE)
├── nginx-upgrade-map.conf   transmet l'en-tête Upgrade des WebSockets
├── index.html               page unique qui charge src/main.tsx
├── vite.config.ts           plugin React + proxy /api vers localhost:3000 en dev
├── package.json, tsconfig.json
└── src/
    ├── main.tsx             point d'entrée : monte <App/> dans <AuthProvider>
    ├── App.tsx              connecté ? liste des activités : page de connexion
    ├── styles.css           styles globaux, thème clair/sombre
    ├── api/http.ts          fetch vers /api, transforme les erreurs en HttpError
    └── features/            un dossier par fonctionnalité
        ├── auth/
        │   ├── auth-context.tsx   contexte React : utilisateur courant, login(), logout()
        │   └── LoginPage.tsx      formulaire de connexion
        └── activities/
            └── ActivitiesPage.tsx liste des activités
```

## Le reste, en bref

| Élément                    | Rôle                                                                            |
| -------------------------- | ------------------------------------------------------------------------------- |
| `packages/shared`          | types communs front/back (`AuthUser`, `ActivitySummary`, `LoginRequestSchema`…) |
| `docker-compose.yml`       | lance db, redis, api, web                                                       |
| `.github/workflows/ci.yml` | format, lint, types, tests, puis Docker + connexion des comptes de test         |
| `eslint.config.js`         | lint + interdit à domain/application d'importer les technos                     |
| `tsconfig.base.json`       | règles TypeScript communes                                                      |
| `.env.example`             | variables d'environnement (expliquées dans le README)                           |
| `docs/`                    | architecture, guide clean archi, journal des étapes                             |

## Exemple : qui appelle qui pendant une connexion

```
LoginPage.tsx ──POST /api/auth/login──► auth.routes.ts          (interface)
                                          │ valide le corps (Zod)
                                          ▼
                                       Login.execute()            (application)
                                          │ UserRepository  ──► PgUserRepository      (infrastructure)
                                          │ PasswordHasher  ──► ScryptPasswordHasher
                                          │ TokenService    ──► JoseTokenService
                                          ▼
                                       auth.routes.ts pose le cookie, renvoie toAuthUser(user)
```

`main.ts` est le seul fichier qui a écrit `new Login(new PgUserRepository(pool), new ScryptPasswordHasher(), new JoseTokenService(...))`.
