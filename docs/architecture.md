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

## Le temps réel

| Canal                   | Couche                                                                                   | Rôle                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| WebSocket (socket.io)   | `interface/ws`                                                                           | salons : chat, présence, inscriptions, modération. Traduit un événement en cas d'usage, renvoie l'ack, diffuse à la room |
| SSE                     | `interface/sse`                                                                          | un flux par onglet (`GET /api/events`) : actualités, notifications, tableau de bord, planning                            |
| Bus d'événements        | port `application/ports/event-bus.ts`, adapter `infrastructure/redis/redis-event-bus.ts` | les cas d'usage publient, le relais SSE distribue aux bons flux                                                          |
| Adapter Redis socket.io | `interface/ws/socket-server.ts`                                                          | une diffusion `socket.to(room)` atteint les sockets des autres instances                                                 |

```
Cas d'usage ──publish──► EventBus (Redis pub/sub) ──► chaque instance API ──► SseHub ──► flux SSE des bons utilisateurs
```

Grâce à Redis (pub/sub pour le SSE, adapter pour socket.io, présence dans un hash), on peut lancer **plusieurs instances de l'API** derrière Traefik : un événement né sur une instance atteint les clients connectés aux autres.

Chaque fichier expliqué : [arborescence commentée](arborescence.md).

Pour comprendre les couches pas à pas : [La clean architecture, de A à Z](clean-architecture.md).

## Journal des étapes

1. [Socle : monorepo, API, front, Docker, CI](etapes/01-socle.md)
2. [Domaine, persistance, authentification, fixtures](etapes/02-domaine-auth.md)
3. [Salon WebSocket, Next.js, Traefik, tests e2e](etapes/03-salon.md)
4. [Inscription d'un jeune en direct](etapes/04-inscription.md)
5. [SSE : actualités, notifications, tableau de bord](etapes/05-sse.md)
6. [Modération : exclure un animateur d'un salon](etapes/06-moderation.md)
7. [Bonus WebSocket : en train d'écrire, reprise après coupure, photos, messages privés](etapes/07-bonus-websocket.md)
8. [Interface : shadcn/ui, thème clair et sombre, coque façon messagerie](etapes/08-interface.md)
9. [Déploiement : Azure, GHCR, HTTPS, photos sur S3](etapes/09-deploiement.md)
10. [Planning d'activités, navigation et filtres](etapes/10-planning.md)
11. [Infirmerie : carnet des soins et fiches réflexes](etapes/11-infirmerie.md)
12. [Jeunes : recherche, fiche complète, pièces jointes, inscription plus rapide, réglementation](etapes/12-jeunes-reglementation.md)
13. [Données de démo en production](etapes/13-donnees-demo.md)
