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
    │   ├── chat/message.ts              createMessage() : refuse un message vide ou trop long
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
    │   │   ├── health-probe.ts          check() d'une dépendance
    │   │   ├── message-repository.ts    save, listRecent
    │   │   ├── presence-store.ts        join, leave, members (qui est dans quel salon)
    │   │   └── clock.ts, id-generator.ts   l'heure et les ids, remplaçables dans les tests
    │   └── use-cases/                   une action = une classe avec execute()
    │       ├── login.ts                 email + mot de passe → utilisateur + jeton, ou INVALID_CREDENTIALS
    │       ├── authenticate.ts          jeton → utilisateur (servira aussi pour WebSocket et SSE)
    │       ├── list-activities.ts       renvoie toutes les activités
    │       ├── get-activity.ts          renvoie une activité (page du salon)
    │       ├── join-room.ts             entrer dans un salon : présence + historique + membres
    │       ├── send-message.ts          écrire : membre du salon ? message valide ? enregistre
    │       ├── leave-room.ts            sortir d'un salon, renvoie les membres restants
    │       └── get-health.ts            état de Postgres et Redis
    │
    ├── infrastructure/                  ③ LES TECHNOS — implémentent les ports
    │   ├── postgres/
    │   │   ├── pool.ts                  crée le pool de connexions pg
    │   │   ├── migrate.ts               applique les migrations au démarrage (avec verrou)
    │   │   ├── migrations/001-initial.ts   SQL : tables users, children, activities, enrollments
    │   │   ├── migrations/002-messages.ts  SQL : table messages + index (salon, date)
    │   │   ├── pg-message-repository.ts MessageRepository en SQL
    │   │   ├── migrations/index.ts      liste ordonnée des migrations
    │   │   ├── pg-activity-repository.ts   ActivityRepository en SQL (lignes ↔ entité Activity)
    │   │   ├── pg-child-repository.ts   ChildRepository en SQL
    │   │   ├── pg-user-repository.ts    UserRepository en SQL
    │   │   └── postgres-health-probe.ts HealthProbe : SELECT 1
    │   ├── redis/
    │   │   ├── client.ts                crée le client ioredis (pub/sub temps réel à venir)
    │   │   ├── redis-health-probe.ts    HealthProbe : PING
    │   │   └── redis-presence-store.ts  PresenceStore : un hash par salon, compte les onglets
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
    │           └── activity.routes.ts   GET /api/activities, GET /api/activities/:id
    │   ├── ws/
    │   │   ├── socket-server.ts         socket.io greffé sur Fastify, auth par cookie au handshake
    │   │   ├── chat.handlers.ts         room:join, room:message, room:leave, disconnecting
    │   │   └── presenters.ts            entité → ChatMessage / RoomMember
    │   └── validation.ts                isUuid() : contrôle des données venant du réseau
    │   (à venir : interface/sse pour SSE)
    │
    ├── config/env.ts                    lit et valide les variables d'environnement (Zod)
    ├── main.ts                          ⑤ COMPOSITION ROOT : crée les adapters, les injecte, démarre
    └── seed.ts                          script : recharge les fixtures (node dist/seed.js)
```

## `apps/web` — le front Next.js

```
apps/web/
├── Dockerfile               build Next.js en mode standalone, image Node minimale
├── next.config.ts           standalone, paquet shared, proxy /api en dev
├── package.json, tsconfig.json
└── src/
    ├── proxy.ts             avant chaque page : pas de cookie de session → /login
    ├── app/                 LES ROUTES (un dossier = une URL)
    │   ├── layout.tsx       <html> commun + styles
    │   ├── page.tsx         / → redirige vers /activities
    │   ├── login/page.tsx   /login : formulaire
    │   └── (app)/           groupe « connecté » (les parenthèses n'apparaissent pas dans l'URL)
    │       ├── layout.tsx   serveur : lit l'utilisateur via l'API, en-tête, UserProvider
    │       └── activities/
    │           ├── page.tsx         /activities : liste rendue côté serveur
    │           └── [id]/page.tsx    /activities/:id : titre côté serveur + salon côté client
    ├── features/            LE CODE PAR FONCTIONNALITÉ
    │   ├── auth/            LoginForm, LogoutButton, user-context (utilisateur courant)
    │   ├── activities/      ActivityCard
    │   └── room/            ChatRoom (affichage) + use-room.ts (logique temps réel)
    ├── lib/                 LES OUTILS TECHNIQUES
    │   ├── api/server.ts    fetch côté serveur, transmet le cookie à l'API
    │   ├── api/client.ts    fetch côté navigateur vers /api
    │   ├── api/types.ts     nom du cookie de session
    │   └── realtime/socket.ts   socket.io unique, WebSocket uniquement (pas de long polling)
    └── styles/globals.css
```

Règle de lecture : `app/` décide **quoi afficher à quelle URL**, `features/` contient **les briques**, `lib/` **les technos**. C'est la même séparation que l'API, version front.

## `e2e` — les tests de bout en bout

```
e2e/
├── playwright.config.ts     base http://localhost:8080, format mobile
└── tests/
    ├── helpers.ts           comptes de test, fixture openAs (un navigateur par compte)
    ├── auth.spec.ts         redirection, mauvais mot de passe, les 3 comptes
    ├── activities.spec.ts   rendu serveur, salon inconnu = 404
    └── chat.spec.ts         2 navigateurs : présence, message en direct, refus, onglets, historique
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
