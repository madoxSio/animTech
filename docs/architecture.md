# Architecture

## Vue d'ensemble

```
Navigateur ──HTTP / WebSocket / SSE──► Traefik ──/api──► API Fastify + socket.io ──► PostgreSQL
                                          │                                        └──► Redis
                                          └──/────► Next.js (rendu serveur) ──API_INTERNAL_URL──► API
```

Le navigateur ne parle qu'à **une seule origine** (Traefik). Pas de CORS, et le même cookie d'authentification servira pour HTTP, WebSocket et SSE.

## Monorepo

```
animtech/
├── apps/
│   ├── api/          API Node 22 + Fastify
│   └── web/          front Next.js (App Router, rendu serveur)
├── packages/
│   └── shared/       types partagés front/back (contrats HTTP, WS, SSE)
├── e2e/              tests de bout en bout Playwright
├── infra/traefik/    configuration du reverse proxy
├── docs/             architecture et journal des étapes
├── .github/workflows CI
└── docker-compose.yml
```

## Clean architecture de l'API

```
apps/api/src/
├── domain/           entités et règles métier, TypeScript pur
├── application/
│   ├── ports/        interfaces dont le métier a besoin (repository, event bus…)
│   └── use-cases/    une action = une classe avec execute()
├── infrastructure/   adapters : implémentations des ports (pg, ioredis)
├── interface/        points d'entrée : HTTP, WebSocket, SSE
├── config/           lecture et validation de l'environnement
└── main.ts           composition root : branche les adapters dans les cas d'usage
```

**Règle de dépendance** : les flèches pointent vers le centre.

```
interface ──► application ──► domain
infrastructure ──► application (implémente ses ports)
main.ts connaît tout le monde
```

- `domain` et `application` n'importent jamais `pg`, `ioredis`, `fastify` ou `socket.io`.
- Cette règle est **vérifiée par ESLint** (`no-restricted-imports` dans `eslint.config.js`) : la CI casse si elle est violée.
- Conséquence : les cas d'usage se testent avec de faux adapters, sans base ni réseau.

## Où ira le temps réel

| Canal                 | Couche                                                             | Rôle                                                                |
| --------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------- |
| WebSocket (socket.io) | `interface/ws`                                                     | traduit un événement entrant en appel de cas d'usage, renvoie l'ack |
| SSE                   | `interface/sse`                                                    | ouvre un flux par utilisateur et y écrit les événements             |
| Event bus             | port dans `application/ports`, adapter Redis dans `infrastructure` | le cas d'usage publie, les interfaces WS/SSE diffusent              |

Redis pub/sub permet de lancer plusieurs instances de l'API : un événement publié sur une instance atteint les clients connectés aux autres.

Chaque fichier expliqué : [arborescence commentée](arborescence.md).

Pour comprendre les couches pas à pas : [La clean architecture, de A à Z](clean-architecture.md).

## Journal des étapes

1. [Socle : monorepo, API, front, Docker, CI](etapes/01-socle.md)
2. [Domaine, persistance, authentification, fixtures](etapes/02-domaine-auth.md)
3. [Salon WebSocket, Next.js, Traefik, tests e2e](etapes/03-salon.md)
4. [Inscription d'un jeune en direct](etapes/04-inscription.md)
