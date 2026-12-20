# Étape 2 — Domaine, persistance, authentification, fixtures

## Objectif

- Le **métier** existe : activités, jeunes, utilisateurs et les règles d'inscription, testées sans base.
- Les données vivent dans PostgreSQL (migrations automatiques au démarrage).
- On se connecte avec un compte de test ; la session est un cookie httpOnly qui servira aussi pour WebSocket et SSE.
- Le front affiche la liste des activités.

## Arborescence ajoutée

```
apps/api/src/
├── domain/
│   ├── shared/{result,time-slot}.ts
│   ├── activity/{activity,supervision}.ts   (+ tests)
│   ├── child/child.ts
│   └── user/user.ts
├── application/
│   ├── ports/{user,activity,child}-repository.ts
│   ├── ports/{password-hasher,token-service}.ts
│   └── use-cases/{login,authenticate,list-activities}.ts
├── infrastructure/
│   ├── postgres/migrate.ts + migrations/001-initial.ts
│   ├── postgres/pg-{user,activity,child}-repository.ts
│   ├── security/scrypt-password-hasher.ts, jose-token-service.ts
│   └── fixtures/{data,load-fixtures}.ts
├── interface/http/
│   ├── plugins/auth.ts          requireAuth(…)
│   ├── presenters.ts            domaine → JSON
│   └── routes/{auth,activity}.routes.ts
├── main.ts                      branche tout
└── seed.ts                      recharge les fixtures
packages/shared/src/{auth,activity,api-error}.ts
apps/web/src/
├── api/http.ts
├── features/auth/{auth-context.tsx, LoginPage.tsx}
└── features/activities/ActivitiesPage.tsx
```

## Le domaine : le cœur

### Entité `Activity`

- Une **entité** a une identité (`id`) et protège ses **invariants** : on ne modifie pas ses données de l'extérieur, on appelle ses méthodes.
- `private constructor` + `static restore(props)` : impossible de créer une activité invalide (capacité ≤ 0, encadrement négatif).
- `enroll(...)` applique les règles dans l'ordre et renvoie un `Result` :

| Refus                        | Règle                                       |
| ---------------------------- | ------------------------------------------- |
| `ACTIVITY_CLOSED`            | inscriptions closes                         |
| `ALREADY_ENROLLED`           | jeune déjà inscrit                          |
| `ACTIVITY_FULL`              | plus de place                               |
| `SCHEDULE_CONFLICT`          | le jeune a déjà une activité sur ce créneau |
| `SUPERVISION_RATIO_EXCEEDED` | taux d'encadrement dépassé                  |

### Value object `TimeSlot`

Pas d'identité, comparé par sa valeur. Il garantit `fin > début` et sait dire s'il chevauche un autre créneau (`a.start < b.end && b.start < a.end`).

### Le taux d'encadrement (`supervision.ts`)

Règle ACM : 1 adulte pour 8 moins de 6 ans, 1 pour 12 à partir de 6 ans. Pour un groupe mixte :
`requis = ceil(moins6 / 8 + plus6 / 12)`. C'est une fonction pure, testée avec `it.each` (tableau de cas).

### `Result<T, E>` plutôt qu'une exception

Un refus d'inscription n'est pas un bug, c'est une réponse normale. `Result` oblige l'appelant à traiter les deux cas (`if (!result.ok) …`), et le code d'erreur partira tel quel dans l'**ack WebSocket** de l'étape 4 : « refus motivé » demandé par le sujet.

## Application : cas d'usage et ports

- `Login` : cherche l'utilisateur, vérifie le mot de passe, émet un jeton. Si l'email est inconnu, il vérifie quand même un faux hash : la réponse prend le même temps, on ne peut pas deviner quels emails existent (**timing attack**).
- `Authenticate` : jeton → utilisateur. Il sera réutilisé tel quel par WebSocket et SSE.
- Les ports `PasswordHasher` et `TokenService` : le cas d'usage ne sait pas qu'on utilise scrypt et JWT. Le test `login.test.ts` les remplace par des faux.

## Infrastructure

- **Migrations** : du SQL versionné, appliqué au démarrage, suivi dans `schema_migrations`. Un **verrou consultatif** (`pg_advisory_lock`) évite que deux instances de l'API migrent en même temps.
- **Repositories** : traduisent lignes SQL ↔ entités. `json_agg` récupère une activité et ses inscriptions en une seule requête. `save` est une **transaction** (tout ou rien).
- **scrypt** (dans Node, sans dépendance native) : hash lent et salé. On ne stocke jamais le mot de passe.
- **jose** : signe un JWT HS256 avec `sub` (id) et `role`, durée limitée.

## Interface HTTP

| Route                   | Rôle                                                              |
| ----------------------- | ----------------------------------------------------------------- |
| `POST /api/auth/login`  | valide le corps avec Zod, pose le cookie `animtech_session`       |
| `POST /api/auth/logout` | supprime le cookie                                                |
| `GET /api/auth/me`      | utilisateur courant (sert au front pour savoir s'il est connecté) |
| `GET /api/activities`   | liste des activités, connexion requise                            |

- `requireAuth(authenticate, roles?)` : un **preHandler** Fastify qui remplit `request.user`, renvoie 401 sinon, ou 403 si le rôle ne convient pas (servira pour la direction).
- **Presenters** : convertissent une entité en JSON du contrat partagé. Le domaine ne sait pas comment il est affiché.

### Pourquoi un cookie httpOnly et pas un header `Authorization`

- `httpOnly` : le JavaScript de la page ne peut pas lire le jeton (protège contre le vol par XSS).
- **Temps réel** : `EventSource` (SSE) ne permet pas d'ajouter un header. Le navigateur envoie le cookie automatiquement, y compris à l'ouverture d'un WebSocket sur la même origine. Une seule authentification pour HTTP, WS et SSE.
- `sameSite: 'lax'` limite le CSRF ; `secure` en production (HTTPS).

## Fixtures

- `SEED_ON_START=true` : base vide au démarrage → fixtures chargées. Le correcteur n'a rien à faire, donc pas de risque de « comptes de test inutilisables ».
- `node dist/seed.js` : remise à zéro manuelle.
- Les dates sont calculées par rapport à aujourd'hui : les activités sont toujours « à venir » le jour de la démo.
- Jeux prévus pour la démo : « Atelier cuisine » à 1 place (refus `ACTIVITY_FULL`), « Piscine » qui chevauche l'accrobranche (`SCHEDULE_CONFLICT`), « Sortie cinéma » close, « Éveil musical » pour les moins de 6 ans.

## Front

- `AuthProvider` (**React Context**) : garde l'utilisateur courant, appelle `/auth/me` au chargement. Toute la page sait qui est connecté sans le passer de composant en composant.
- Dossiers par **fonctionnalité** (`features/auth`, `features/activities`) plutôt que par type de fichier : chaque étape ajoutera un dossier.

## Vérifier

```bash
npm run ci
docker compose up --build -d --wait
```

Ouvrir <http://localhost:8080>, se connecter avec `lea@animtech.test` / `Animateur123!`.
La CI vérifie aussi que les deux comptes de test se connectent.

## Pour le reproduire seul

1. Écrire l'entité et ses tests **avant** toute base de données.
2. Déclarer les ports dont le cas d'usage a besoin.
3. Écrire le cas d'usage et le tester avec de faux adapters.
4. Écrire la migration SQL, puis les adapters qui implémentent les ports.
5. Écrire la route : valider l'entrée, appeler le cas d'usage, présenter la sortie.
6. Brancher dans `main.ts`.
