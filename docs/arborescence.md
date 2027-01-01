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
    │   ├── chat/
    │   │   ├── message.ts               createMessage() : refuse un message vide ou trop long (une photo seule est permise)
    │   │   └── image.ts                 inspectImage() : format reconnu par les premiers octets (PNG, JPEG, WebP, GIF), 1 Mo max
    │   ├── direct/direct-message.ts     createDirectMessage() : pas à soi-même, ni vide, ni trop long
    │   ├── child/child.ts               type Child + ageAt(enfant, date)
    │   ├── infirmary/
    │   │   ├── care-record.ts           createCareRecord(), pendingCalls() (qui reste à appeler), canView() (qui voit quoi)
    │   │   └── infirmary-info.ts        responsable, trousse de secours… : textes nettoyés, longueur max
    │   ├── child/child-record.ts        fiche : validation, pièces manquantes, version allégée
    │   ├── child/child-document.ts      pièce jointe : type réel du fichier, taille
    │   ├── moderation/room-ban.ts       decideKick() : direction seulement, pas soi-même, pas la direction
    │   ├── news/news.ts                 createNews() : titre et texte obligatoires, longueurs max
    │   ├── notification/notification.ts createNotification() : non lue, texte raccourci si trop long
    │   ├── planning/
    │   │   ├── activity-plan.ts         entité ActivityPlan : créneaux, envoi, validation, renvoi, qui peut modifier quoi
    │   │   └── week.ts                  semaine du lundi au dimanche, jour à l'heure de Paris
    │   └── user/user.ts                 type User + rôles 'animateur' | 'direction'
    │
    ├── application/                     ② CE QU'ON PEUT FAIRE — n'importe que domain
    │   ├── ports/                       les « prises » : interfaces que l'infrastructure implémentera
    │   │   ├── activity-repository.ts   findById, list, scheduleOfChild, save, withLock (verrou)
    │   │   ├── child-repository.ts      findById, list
    │   │   ├── user-repository.ts       findById, findByIds, listAll, findCredentialsByEmail
    │   │   ├── password-hasher.ts       hash, verify
    │   │   ├── token-service.ts         issue, verify (jeton de session)
    │   │   ├── health-probe.ts          check() d'une dépendance
    │   │   ├── message-repository.ts    save, saveWithImage, findImage, listRecent, listSince (rattrapage)
    │   │   ├── direct-message-repository.ts   save, conversation, markRead, unreadCounts
    │   │   ├── presence-store.ts        qui est dans quel salon, qui est connecté
    │   │   ├── event-bus.ts             publish / subscribe des événements temps réel (AppEvent)
    │   │   ├── news-repository.ts       save, listRecent
    │   │   ├── notification-repository.ts   saveMany, listForUser, unreadCount, markAllRead
    │   │   ├── follower-repository.ts   follow, unfollow, followers (les salons « à moi »)
    │   │   ├── activity-plan-repository.ts   findById, findByAuthorAndWeek, list, save (false si version dépassée)
    │   │   ├── infirmary-repository.ts  save, addFollowUp, findById, listAll, listForStaff, findInfo, saveInfo
    │   │   ├── room-ban-repository.ts   save, remove, isBanned, bannedUserIds
    │   │   └── clock.ts, id-generator.ts   l'heure et les ids, remplaçables dans les tests
    │   └── use-cases/                   une action = une classe avec execute()
    │       ├── login.ts                 email + mot de passe → utilisateur + jeton, ou INVALID_CREDENTIALS
    │       ├── authenticate.ts          jeton → utilisateur (servira aussi pour WebSocket et SSE)
    │       ├── list-activities.ts       renvoie toutes les activités
    │       ├── get-activity.ts          renvoie une activité (page du salon)
    │       ├── join-room.ts             entrer dans un salon : présence + historique (ou rattrapage depuis une date) + membres
    │       ├── send-message.ts          écrire : membre du salon ? message valide ? enregistre
    │       ├── send-image.ts            envoyer une photo : membre du salon ? vraie image ? enregistre message + octets
    │       ├── get-message-image.ts     servir une photo, sauf à une personne exclue du salon
    │       ├── send-direct-message.ts   message privé : destinataire connu ? message valide ? enregistre
    │       ├── get-conversation.ts      les 100 derniers messages privés entre deux personnes
    │       ├── mark-conversation-read.ts   marque lus les messages reçus d'une personne
    │       ├── list-contacts.ts         tout le monde sauf soi, avec le nombre de non-lus
    │       ├── leave-room.ts            sortir d'un salon, renvoie les membres restants
    │       ├── enroll-child.ts          inscrire un jeune : dans le salon ? jeune connu ? règles, sous verrou
    │       ├── unenroll-child.ts        désinscrire un jeune, sous verrou
    │       ├── list-children.ts         liste des jeunes (noms affichés dans un salon)
    │       ├── list-candidates.ts       chaque jeune + le refus que donnerait le serveur pour cette activité
    │       ├── list-child-files.ts      page « Jeunes » : ce qui manque au dossier, activités à venir
    │       ├── get-child-file.ts        fiche + planning, allégée pour un animateur
    │       ├── save-child.ts            créer ou modifier une fiche (direction)
    │       ├── child-documents.ts       ajouter, lire, supprimer une pièce jointe (direction)
    │       ├── publish-news.ts          direction seulement : enregistre, notifie tout le monde, publie sur le bus
    │       ├── list-news.ts             20 dernières actus
    │       ├── get-notifications.ts     20 dernières notifications + nombre de non lues
    │       ├── mark-notifications-read.ts   tout marquer lu (et prévenir les autres onglets)
    │       ├── report-room-activity.ts  après une action dans un salon : notifie les abonnés absents, tableau de bord à rafraîchir
    │       ├── track-connection.ts      un flux SSE ouvert = utilisateur connecté
    │       ├── get-dashboard.ts         activités + présents + messages du jour + connectés
    │       ├── kick-from-room.ts        exclure : décision du domaine, retrait de la présence et des abonnés, notification
    │       ├── unban-from-room.ts       réintégrer (direction seulement)
    │       ├── get-my-plan.ts, save-my-plan.ts   lire et enregistrer le brouillon de l'animateur
    │       ├── submit-my-plan.ts, withdraw-my-plan.ts   envoyer à la direction, reprendre
    │       ├── review-plan.ts           direction : valider, ou demander une modification avec un motif
    │       ├── edit-plan.ts             direction : modifier un planning envoyé ou validé
    │       ├── get-shared-planning.ts   planning d'une semaine : validés (+ envoyés pour la direction) + activités
    │       ├── get-team-plans.ts        direction : un planning (ou rien) par animateur
    │       ├── list-plans-to-review.ts  direction : les plannings en attente
    │       ├── announce-plan-change.ts  notifications + événement planning.changed
    │       ├── get-infirmary.ts         le carnet, limité à ce que la personne a le droit de voir
    │       ├── record-care.ts           noter un soin, prévenir la direction
    │       ├── add-follow-up.ts         compléter un soin : SAMU, pompiers, famille, note
    │       ├── update-infirmary-info.ts informations de la structure (direction seulement)
    │       └── get-health.ts            état de Postgres et Redis
    │
    ├── infrastructure/                  ③ LES TECHNOS — implémentent les ports
    │   ├── postgres/
    │   │   ├── pool.ts                  crée le pool de connexions pg
    │   │   ├── migrate.ts               applique les migrations au démarrage (avec verrou)
    │   │   ├── migrations/001-initial.ts   SQL : tables users, children, activities, enrollments
    │   │   ├── migrations/002-messages.ts  SQL : table messages + index (salon, date)
    │   │   ├── migrations/003-activity-version.ts  SQL : colonne version (numéro de version des inscriptions)
    │   │   ├── migrations/004-news-notifications.ts  SQL : tables news, notifications, room_followers
    │   │   ├── migrations/005-room-bans.ts  SQL : table room_bans, type de notification « moderation »
    │   │   ├── migrations/006-message-images.ts  SQL : type et taille de la photo sur messages, octets dans message_images
    │   │   ├── migrations/007-direct-messages.ts  SQL : table direct_messages (lu ou non), index par paire
    │   │   ├── migrations/008-stored-images.ts  SQL : table stored_images (clé → octets), reprend les photos de 006
    │   │   ├── migrations/010-activity-plans.ts  SQL : tables activity_plans et activity_plan_items, notification « planning »
    │   │   ├── pg-activity-plan-repository.ts   ActivityPlanRepository en SQL, version vérifiée à l'écriture
    │   │   ├── migrations/011-infirmary.ts  SQL : tables care_records, care_follow_ups, infirmary_info
    │   │   ├── pg-infirmary-repository.ts  InfirmaryRepository en SQL
    │   │   ├── pg-direct-message-repository.ts   DirectMessageRepository en SQL
    │   │   ├── pg-room-ban-repository.ts   RoomBanRepository en SQL
    │   │   ├── pg-news-repository.ts, pg-notification-repository.ts, pg-follower-repository.ts
    │   │   ├── pg-message-repository.ts MessageRepository en SQL (le message ; la photo va dans ImageStorage)
    │   │   ├── migrations/index.ts      liste ordonnée des migrations
    │   │   ├── pg-activity-repository.ts   ActivityRepository en SQL, withLock = transaction + pg_advisory_xact_lock
    │   │   ├── pg-child-repository.ts   ChildRepository en SQL
    │   │   ├── pg-user-repository.ts    UserRepository en SQL
    │   │   └── postgres-health-probe.ts HealthProbe : SELECT 1
    │   ├── redis/
    │   │   ├── client.ts                crée le client ioredis (pub/sub temps réel à venir)
    │   │   ├── redis-health-probe.ts    HealthProbe : PING
    │   │   ├── redis-presence-store.ts  PresenceStore : un hash par salon + un hash « connectés », compte les onglets
    │   │   └── redis-event-bus.ts       EventBus : Redis pub/sub sur le canal animtech:events
    │   ├── security/
    │   │   ├── scrypt-password-hasher.ts   PasswordHasher avec scrypt (hash salé)
    │   │   └── jose-token-service.ts    TokenService avec JWT signé (librairie jose)
    │   ├── storage/
    │   │   ├── s3-image-storage.ts      ImageStorage sur un service S3 (SeaweedFS en local et sur la VM, AWS S3… plus tard)
    │   │   ├── pg-image-storage.ts      ImageStorage dans Postgres (dev sans Docker)
    │   │   └── create-image-storage.ts  choisit l'adapter selon IMAGE_STORAGE
    │   ├── demo/                        données de démo ajoutées une fois en production (DEMO_DATA)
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
    │           ├── child.routes.ts      GET /api/children
    │           ├── message.routes.ts    GET /api/messages/:id/image (la photo, avec contrôle d'accès)
    │           ├── news.routes.ts       GET /api/news, POST /api/news (direction)
    │           ├── planning.routes.ts   GET /api/planning/:week, /api/plans/… (brouillon, envoi, validation)
    │           ├── infirmary.routes.ts  GET /api/infirmary, POST records et follow-ups, PUT info (direction)
    │           ├── notification.routes.ts   GET /api/notifications, POST /api/notifications/read
    │           └── dashboard.routes.ts  GET /api/dashboard (direction)
    │   ├── ws/
    │   │   ├── socket-server.ts         socket.io greffé sur Fastify, auth par cookie au handshake
    │   │   ├── register-handlers.ts     à chaque connexion : crée la file (guard), branche chat, inscriptions, modération, messages privés
    │   │   ├── guard.ts                 file d'attente par socket + erreur → INTERNAL_ERROR
    │   │   ├── chat.handlers.ts         room:join (avec rattrapage), room:message, room:image, room:typing, room:leave
    │   │   ├── direct.handlers.ts       room personnelle user:<id> ; dm:contacts, dm:history, dm:send, dm:read
    │   │   ├── enrollment.handlers.ts   enrollment:add, enrollment:remove → ack + enrollment:changed
    │   │   ├── moderation.handlers.ts   moderation:kick (éjecte les sockets de la personne), moderation:unban
    │   │   └── presenters.ts            entité → ChatMessage / RoomMember / ActivityRoster
    │   ├── sse/
    │   │   ├── events.routes.ts         GET /api/events : ouvre le flux, envoie l'état complet, puis les événements
    │   │   ├── sse-stream.ts            en-têtes text/event-stream, format « event: / data: », battement de cœur
    │   │   ├── sse-hub.ts               les flux ouverts sur cette instance : toAll, toUser, toRole
    │   │   └── register-sse.ts          bus → hub : actus à tous, notification à son destinataire, tableau de bord à la direction
    │   └── validation.ts                isUuid() : contrôle des données venant du réseau
    │
    ├── config/env.ts                    lit et valide les variables d'environnement (Zod)
    ├── testing/                     fausses implémentations des ports pour les tests (activités, messages, messages privés, présence, bus…)
    ├── main.ts                          ⑤ COMPOSITION ROOT : crée les adapters, les injecte, démarre
    └── seed.ts                          script : recharge les fixtures (node dist/seed.js)
```

## `apps/web` — le front Next.js

```
apps/web/
├── Dockerfile               build Next.js en mode standalone, image Node minimale
├── components.json          configuration shadcn/ui (où ranger les composants, alias)
├── postcss.config.mjs       branche Tailwind CSS dans le build
├── next.config.ts           standalone, paquet shared, proxy /api en dev
└── src/
    ├── proxy.ts             avant chaque page : pas de cookie de session → /login
    ├── app/                 ① LES ROUTES : un dossier = une URL, fichiers fins
    │   ├── layout.tsx       <html> commun, police Geist, script du thème sombre
    │   ├── icon.svg         icône d'onglet (le logo)
    │   ├── apple-icon.png   icône du raccourci sur iPhone (180 × 180, PNG sans transparence)
    │   ├── manifest.ts      /manifest.webmanifest : nom et icônes du raccourci Android (public/icons/)
    │   ├── page.tsx         / → redirige vers /activities
    │   ├── login/page.tsx   /login
    │   └── (app)/           groupe « connecté » (les parenthèses n'apparaissent pas dans l'URL)
    │       ├── layout.tsx   serveur : lit l'utilisateur ; providers, AppShell (nav + cloche + menu), bandeaux
    │       ├── activities/
    │       │   ├── page.tsx         /activities : liste rendue côté serveur
    │       │   └── [id]/page.tsx    /activities/:id : activité + jeunes côté serveur, salon côté client
    │       ├── news/page.tsx        /news : actus côté serveur, puis en direct ; formulaire pour la direction
    │       ├── planning/            /planning (semaine), /planning/mine (animateur), /planning/team et /planning/review (direction)
    │       ├── infirmary/page.tsx   /infirmary : le carnet des soins
    │       ├── infirmary/guides/page.tsx   /infirmary/guides : les fiches réflexes
    │       ├── messages/page.tsx    /messages : les contacts et leurs non-lus
    │       ├── messages/[userId]/page.tsx   /messages/:id : la conversation privée
    │       └── dashboard/page.tsx   /dashboard : direction seulement
    │
    ├── components/          ② LES BRIQUES GÉNÉRIQUES : ne connaissent aucun métier
    │   ├── ui/              composants shadcn/ui copiés dans le projet : button, card, badge, input, label, avatar,
    │   │                    alert, popover, dropdown-menu, progress, skeleton, textarea, tooltip, tabs, sheet…
    │   ├── layout/          AppShell (structure), MainNav (sidebar, barre du bas, menu mobile), Logo, UserMenu, PageHeader, Toast,
    │   │                    ConnectionBanner (« Connexion perdue… »), theme.ts (clair / sombre)
    │   ├── filters/         FilterChips (pastilles), FilterSelect (liste déroulante)
    │   └── chat/            ChatBubble (bulle de message), ChatScroller (liste qui défile vers le bas)
    │
    ├── features/            ③ LE CODE PAR FONCTIONNALITÉ : composants + hooks du métier
    │   ├── auth/
    │   │   ├── components/  LoginForm
    │   │   └── context/     user-context : l'utilisateur courant pour les composants client
    │   ├── activities/
    │   │   └── components/  ActivityCard, ActivityBrowser (filtres par jour, état, nom)
    │   ├── planning/
    │   │   ├── components/  WeekBoard (grille), WeekExplorer (filtres), PlanItemsBoard (modifier), PlanEditor, TeamPlans, PlanCard…
    │   │   ├── hooks/       use-plan-action : appel HTTP, erreur, rafraîchissement
    │   │   └── lib/         libellés et conversion vers les cartes de la grille
    │   ├── room/
    │   │   ├── components/  ActivityRoom (assemble la page), MemberList, MessageList, MessageForm (texte + photo),
    │   │   │                TypingIndicator, RecoveryNotice (« Reconnecté : 2 messages rattrapés »)
    │   │   └── hooks/       use-room : rejoindre, rattraper, écouter, envoyer ; use-typing : « en train d'écrire »
    │   ├── enrollment/
    │   │   ├── components/  EnrollmentPanel : places, inscrits, formulaire, refus
    │   │   └── hooks/       use-enrollment : inscrire, désinscrire, garder la version la plus récente
    │   ├── notifications/
    │   │   ├── context/     NotificationsProvider : état des notifications, alimenté par le flux SSE
    │   │   └── components/  NotificationBell (cloche + liste), NotificationToast (bandeau à l'arrivée)
    │   ├── news/components/ NewsFeed (fil en direct), PublishNewsForm (direction)
    │   ├── dashboard/components/  DashboardView (tableau en direct)
    │   ├── messages/
    │   │   ├── context/     DirectMessagesProvider : contacts, non-lus, dernier message reçu (toutes les pages)
    │   │   ├── hooks/       use-conversation : historique, écoute, envoi, lecture
    │   │   └── components/  ContactList, ConversationView, DirectMessageToast
    │   ├── navigation/components/  AppNav : les sections et onglets selon le rôle, le badge des non-lus
    │   ├── infirmary/
    │   │   ├── guides.ts    contenu des fiches réflexes
    │   │   ├── errors.ts    code de refus → phrase affichée
    │   │   ├── hooks/       use-infirmary : le carnet, rechargé quand l’API signale un changement
    │   │   └── components/  InfirmaryView, CareForm, CareFilters, CareTable, FollowUpPanel, EmergencyCard, InfoCard, GuideCard
    │   └── moderation/
    │       ├── hooks/       use-moderation : exclure, réintégrer, liste des exclus
    │       └── components/  KickButton (motif + confirmation), BannedList
    │
    ├── lib/                 ④ LES OUTILS TECHNIQUES : aucun JSX
    │   ├── api/             server.ts (fetch serveur avec cookie), session.ts (currentUser), client.ts (fetch navigateur)
    │   ├── realtime/        socket.ts (+ état de connexion), use-connection-status.ts, event-stream.ts (EventSource unique),
    │   │                    emit.ts, merge.ts (fusion sans doublon), errors.ts
    │   ├── format/          date.ts (Europe/Paris), initials.ts (avatars)
    │   └── utils.ts         cn() : assemble les classes Tailwind
    └── styles/globals.css   Tailwind + thème (couleurs en variables, clair et sombre)
```

Règles de rangement :

- `app/` ne fait que **charger les données et assembler**. Pas de logique.
- `components/` : réutilisable partout, **sans métier**. Un `Button` ne sait pas ce qu'est une inscription.
- `features/<x>/` : tout ce qui concerne une fonctionnalité. Ses `components/` affichent, ses `hooks/` contiennent la logique temps réel.
- `lib/` : les technos (HTTP, socket.io, formatage), comme `infrastructure/` côté API.
- Une feature peut utiliser `components/` et `lib/`, mais `components/` n'importe jamais une feature. Une règle ESLint le vérifie.

## `e2e` — les tests de bout en bout

```
e2e/
├── playwright.config.ts     base http://localhost:8080, format mobile
└── tests/
    ├── helpers.ts           comptes de test, fixture openAs (un navigateur par compte)
    ├── auth.spec.ts         redirection, mauvais mot de passe, les 3 comptes
    ├── activities.spec.ts   rendu serveur, salon inconnu = 404
    ├── chat.spec.ts         2 navigateurs : présence, message en direct, refus, onglets, historique
    ├── enrollment.spec.ts   inscription vue en direct, conflit, encadrement, activité close, course à la dernière place
    ├── realtime.spec.ts     SSE : annonce en direct, notification sur une autre page et 2 onglets, tableau de bord, droits
    ├── moderation.spec.ts   exclusion en direct, retour refusé, réintégration, boutons invisibles pour un animateur
    ├── typing-recovery.spec.ts   « en train d'écrire », coupure simulée puis rattrapage des messages manqués
    ├── images.spec.ts       photo vue par tout le salon, refus d'un fichier texte et d'un faux PNG
    ├── infirmary.spec.ts    signe d'alerte en direct, médicament refusé, droits d'accès, filtre, fiche réflexe
    └── direct-messages.spec.ts   message privé sur 2 onglets, lecture synchronisée, confidentialité
```

## Le reste, en bref

| Élément                        | Rôle                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared`              | types communs front/back (`AuthUser`, contrats WebSocket…) ; `limits.ts` : constantes sans dépendance, importables par le front |
| `docker-compose.yml`           | lance db, redis, storage (S3), api, web, traefik : la version locale, construite depuis le code                                 |
| `deploy/`                      | production : `docker-compose.prod.yml` (images GHCR), Traefik en HTTPS, `init-server.sh` (prépare la VM)                        |
| `infra/traefik/`               | règles du reverse proxy : `/api` → api, le reste → web                                                                          |
| `Makefile`                     | raccourcis (`make up`, `make e2e`, `make seed`…)                                                                                |
| `.github/workflows/ci.yml`     | format, lint, types, tests, puis Docker + comptes de test + tests e2e                                                           |
| `.github/workflows/deploy.yml` | après une CI verte sur main : images vers GHCR, puis déploiement SSH sur la VM Azure                                            |
| `eslint.config.js`             | lint + interdit à domain/application d'importer les technos                                                                     |
| `tsconfig.base.json`           | règles TypeScript communes                                                                                                      |
| `.env.example`                 | variables d'environnement (expliquées dans le README)                                                                           |
| `docs/`                        | architecture, guide clean archi, journal des étapes                                                                             |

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
