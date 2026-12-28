# Étape 1 — Socle

## Objectif

`docker compose up --build -d` lance PostgreSQL, Redis, l'API et le front. <http://localhost:8080> affiche l'état de chaque dépendance. C'est la condition éliminatoire du sujet : elle est vérifiée par la CI à chaque push.

## Arborescence ajoutée

```
.
├── package.json                 workspaces + scripts globaux
├── tsconfig.base.json           règles TypeScript communes
├── eslint.config.js             lint + garde-fou d'architecture
├── .prettierrc.json
├── .env.example
├── docker-compose.yml
├── .github/workflows/ci.yml
├── packages/shared/src/
│   └── health.ts                type HealthReport
├── apps/api/
│   ├── Dockerfile
│   └── src/
│       ├── config/env.ts
│       ├── application/
│       │   ├── ports/health-probe.ts
│       │   └── use-cases/get-health.ts (+ .test.ts)
│       ├── infrastructure/
│       │   ├── postgres/{pool,postgres-health-probe}.ts
│       │   └── redis/{client,redis-health-probe}.ts
│       ├── interface/http/
│       │   ├── server.ts
│       │   └── routes/health.routes.ts
│       └── main.ts
└── apps/web/
    ├── Dockerfile, nginx.conf, nginx-upgrade-map.conf
    ├── vite.config.ts
    └── src/{main,App}.tsx
```

## Le circuit, couche par couche

Un exemple volontairement simple (« le système est-il en bonne santé ? ») pour voir tout le chemin une fois.

1. **Port** `HealthProbe` (application) : `{ name; check(): Promise<void> }`. L'application dit de quoi elle a besoin, sans nommer de techno.
2. **Cas d'usage** `GetHealth` (application) : reçoit une liste de probes, les lance avec `Promise.allSettled` et construit un `HealthReport`. Il ne connaît ni pg ni Redis.
3. **Adapters** `PostgresHealthProbe`, `RedisHealthProbe` (infrastructure) : `implements HealthProbe`, font un `SELECT 1` et un `PING`.
4. **Route** `GET /api/health` (interface) : appelle le cas d'usage, répond 200 si tout va bien, 503 sinon. Aucune logique métier.
5. **Composition root** `main.ts` : seul fichier qui fait les `new` des adapters et les injecte.

## Concepts clés

### Inversion de dépendance

Le port est défini **par l'application** et l'infrastructure s'y conforme. Remplacer Redis par autre chose = écrire un nouvel adapter et changer une ligne dans `main.ts`.

### Injection par constructeur

```ts
constructor(
  private readonly probes: readonly HealthProbe[],
  private readonly uptime: () => number,
) {}
```

`private readonly` déclare et assigne le champ. La classe reçoit ses outils au lieu de les créer : c'est ce qui la rend testable (voir `get-health.test.ts`, faux probes en deux lignes).

### Validation de l'environnement (fail fast)

`config/env.ts` décrit les variables avec Zod, puis `z.infer` en déduit le type TypeScript. Une variable manquante arrête l'API au démarrage avec un message clair.

### Contrats partagés

`@animtech/shared` contient `HealthReport`. Le front et l'API importent le même type : si la forme change, la compilation casse des deux côtés. Les événements WebSocket et SSE suivront le même principe.

### Une seule origine

> Depuis l'étape 3, nginx et Vite sont remplacés par Traefik et Next.js (voir [03-salon.md](03-salon.md)). Le principe d'origine unique reste le même.

En dev, le proxy Vite relaie `/api` vers `localhost:3000` ; en prod, nginx relaie `/api` vers le service `api`. nginx est déjà réglé pour le temps réel :

- `Upgrade` / `Connection` : nécessaires pour qu'un WebSocket passe le proxy ;
- `proxy_buffering off` : sinon les événements SSE arrivent en paquets ;
- `proxy_read_timeout 1h` : sinon nginx coupe une connexion silencieuse au bout de 60 s.

### TypeScript strict

`noUncheckedIndexedAccess` type `tableau[i]` en `T | undefined` ; `exactOptionalPropertyTypes` interdit d'affecter `undefined` à un champ optionnel. `noEmit` : `tsc` vérifie, tsup (API) et Vite (front) produisent le JavaScript.

### Qualité et CI

- `npm run ci` = format, lint, types, tests : la même chose qu'en CI.
- Job `docker` : `docker compose up --build -d --wait` puis `curl /api/health`.
- Garde-fou d'architecture dans `eslint.config.js`.

## Vérifier

```bash
cp .env.example .env
npm install && npm run ci
docker compose up --build -d --wait
curl http://localhost:8080/api/health
```

## Pour le reproduire seul

1. Créer les workspaces, le `tsconfig.base.json` et le paquet `shared`.
2. Écrire le port, puis le cas d'usage et son test avec de faux adapters.
3. Écrire les adapters qui implémentent le port.
4. Écrire la route qui appelle le cas d'usage.
5. Tout brancher dans `main.ts`.
