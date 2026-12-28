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
    │   │   ├── activity.ts              entité Activity : enroll() et ses 5 refus, unenroll(), version
    │   │   └── supervision.ts           règle ACM : requiredStaff(âges) → nb d'animateurs nécessaires
    │   ├── chat/message.ts              createMessage() : refuse un message vide ou trop long
    │   ├── child/child.ts               type Child + ageAt(enfant, date)
    │   └── user/user.ts                 type User + rôles 'animateur' | 'direction'
    │
    ├── application/                     ② CE QU'ON PEUT FAIRE — n'importe que domain
    │   ├── ports/                       les « prises » : interfaces que l'infrastructure implémentera
    │   │   ├── activity-repository.ts   findById, list, scheduleOfChild, save, withLock (verrou)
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
    │       ├── enroll-child.ts          inscrire un jeune : dans le salon ? jeune connu ? règles, sous verrou
    │       ├── unenroll-child.ts        désinscrire un jeune, sous verrou
    │       ├── list-children.ts         liste des jeunes (menu « Jeune à inscrire »)
    │       └── get-health.ts            état de Postgres et Redis
    │
    ├── infrastructure/                  ③ LES TECHNOS — implémentent les ports
    │   ├── postgres/
    │   │   ├── pool.ts                  crée le pool de connexions pg
    │   │   ├── migrate.ts               applique les migrations au démarrage (avec verrou)
    │   │   ├── migrations/001-initial.ts   SQL : tables users, children, activities, enrollments
    │   │   ├── migrations/002-messages.ts  SQL : table messages + index (salon, date)
    │   │   ├── migrations/003-activity-version.ts  SQL : colonne version (numéro de version des inscriptions)
    │   │   ├── pg-message-repository.ts MessageRepository en SQL
    │   │   ├── migrations/index.ts      liste ordonnée des migrations
    │   │   ├── pg-activity-repository.ts   ActivityRepository en SQL, withLock = transaction + pg_advisory_xact_lock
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
    │       ├── data.ts                  comptes de test, 21 jeunes fictifs (par âge), 5 activités, un cas par refus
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
    │           ├── activity.routes.ts   GET /api/activities, GET /api/activities/:id
    │           └── child.routes.ts      GET /api/children
    │   ├── ws/
    │   │   ├── socket-server.ts         socket.io greffé sur Fastify, auth par cookie au handshake
    │   │   ├── register-handlers.ts     à chaque connexion : crée la file (guard), branche chat + inscriptions
    │   │   ├── guard.ts                 file d'attente par socket + erreur → INTERNAL_ERROR
    │   │   ├── chat.handlers.ts         room:join (avec la liste des inscrits), room:message, room:leave
    │   │   ├── enrollment.handlers.ts   enrollment:add, enrollment:remove → ack + enrollment:changed
    │   │   └── presenters.ts            entité → ChatMessage / RoomMember / ActivityRoster
    │   └── validation.ts                isUuid() : contrôle des données venant du réseau
    │   (à venir : interface/sse pour SSE)
    │
    ├── config/env.ts                    lit et valide les variables d'environnement (Zod)
    ├── testing/in-memory-activity-repository.ts   faux repository pour les tests des cas d'usage
    ├── main.ts                          ⑤ COMPOSITION ROOT : crée les adapters, les injecte, démarre
    └── seed.ts                          script : recharge les fixtures (node dist/seed.js)
```

## `apps/web` — le front Next.js

```
apps/web/
├── Dockerfile               build Next.js en mode standalone, image Node minimale
├── next.config.ts           standalone, paquet shared, proxy /api en dev
└── src/
    ├── proxy.ts             avant chaque page : pas de cookie de session → /login
    ├── app/                 ① LES ROUTES : un dossier = une URL, fichiers fins
    │   ├── layout.tsx       <html> commun + styles
    │   ├── page.tsx         / → redirige vers /activities
    │   ├── login/page.tsx   /login
    │   └── (app)/           groupe « connecté » (les parenthèses n'apparaissent pas dans l'URL)
    │       ├── layout.tsx   serveur : lit l'utilisateur, AppHeader, UserProvider
    │       └── activities/
    │           ├── page.tsx         /activities : liste rendue côté serveur
    │           └── [id]/page.tsx    /activities/:id : activité + jeunes côté serveur, salon côté client
    │
    ├── components/          ② LES BRIQUES GÉNÉRIQUES : ne connaissent aucun métier
    │   ├── ui/              Button, Card, Badge, Field, Alert
    │   └── layout/          AppHeader (en-tête de l'appli connectée)
    │
    ├── features/            ③ LE CODE PAR FONCTIONNALITÉ : composants + hooks du métier
    │   ├── auth/
    │   │   ├── components/  LoginForm, LogoutButton
    │   │   └── context/     user-context : l'utilisateur courant pour les composants client
    │   ├── activities/
    │   │   └── components/  ActivityCard
    │   ├── room/
    │   │   ├── components/  ActivityRoom (assemble la page), MemberList, MessageList, MessageForm
    │   │   └── hooks/       use-room : rejoindre, écouter, envoyer (WebSocket)
    │   └── enrollment/
    │       ├── components/  EnrollmentPanel : places, inscrits, formulaire, refus
    │       └── hooks/       use-enrollment : inscrire, désinscrire, garder la version la plus récente
    │
    ├── lib/                 ④ LES OUTILS TECHNIQUES : aucun JSX
    │   ├── api/             server.ts (fetch côté serveur avec cookie), client.ts (fetch navigateur), types.ts
    │   ├── realtime/        socket.ts (socket unique), emit.ts (ack → Promise), errors.ts (codes → français)
    │   └── format/date.ts   dates et heures en Europe/Paris
    └── styles/globals.css
```

Règles de rangement :

- `app/` ne fait que **charger les données et assembler**. Pas de logique.
- `components/` : réutilisable partout, **sans métier**. Un `Button` ne sait pas ce qu'est une inscription.
- `features/<x>/` : tout ce qui concerne une fonctionnalité. Ses `components/` affichent, ses `hooks/` contiennent la logique temps réel.
- `lib/` : les technos (HTTP, socket.io, formatage), comme `infrastructure/` côté API.
- Une feature peut utiliser `components/` et `lib/`, mais `components/` n'importe jamais une feature.

## `e2e` — les tests de bout en bout

```
e2e/
├── playwright.config.ts     base http://localhost:8080, format mobile
└── tests/
    ├── helpers.ts           comptes de test, fixture openAs (un navigateur par compte)
    ├── auth.spec.ts         redirection, mauvais mot de passe, les 3 comptes
    ├── activities.spec.ts   rendu serveur, salon inconnu = 404
    ├── chat.spec.ts         2 navigateurs : présence, message en direct, refus, onglets, historique
    └── enrollment.spec.ts   inscription vue en direct, conflit, encadrement, activité close, course à la dernière place
```

## Le reste, en bref

| Élément                    | Rôle                                                                          |
| -------------------------- | ----------------------------------------------------------------------------- |
| `packages/shared`          | types communs front/back (`AuthUser`, `ActivitySummary`, contrats WebSocket…) |
| `docker-compose.yml`       | lance db, redis, api, web, traefik                                            |
| `infra/traefik/`           | règles du reverse proxy : `/api` → api, le reste → web                        |
| `Makefile`                 | raccourcis (`make up`, `make e2e`, `make seed`…)                              |
| `.github/workflows/ci.yml` | format, lint, types, tests, puis Docker + comptes de test + tests e2e         |
| `eslint.config.js`         | lint + interdit à domain/application d'importer les technos                   |
| `tsconfig.base.json`       | règles TypeScript communes                                                    |
| `.env.example`             | variables d'environnement (expliquées dans le README)                         |
| `docs/`                    | architecture, guide clean archi, journal des étapes                           |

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
