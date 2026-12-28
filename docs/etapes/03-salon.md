# Étape 3 — Salon WebSocket, Next.js, Traefik, tests de bout en bout

## Objectif

- **Salon en direct** (2 points) : rejoindre le salon d'une activité, voir qui est connecté, échanger des messages en temps réel.
- Front passé sur **Next.js** : rendu serveur, arborescence par routes.
- **Traefik** remplace nginx comme reverse proxy.
- **Tests e2e** Playwright qui rejouent la démo à 2 navigateurs, lancés en CI.

## Le salon : ce qui circule

| Événement       | Sens             | Contenu               | Réponse                                                                                                            |
| --------------- | ---------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `room:join`     | client → serveur | `{ roomId }`          | ack : historique (50 derniers) + membres ; `room:presence` aux autres                                              |
| `room:message`  | client → serveur | `{ roomId, content }` | ack : message enregistré ou refus (`EMPTY_MESSAGE`, `MESSAGE_TOO_LONG`, `NOT_IN_ROOM`) ; `room:message` aux autres |
| `room:leave`    | client → serveur | `{ roomId }`          | `room:presence` au salon                                                                                           |
| `room:presence` | serveur → salon  | `{ roomId, members }` | —                                                                                                                  |
| `room:message`  | serveur → salon  | le message            | —                                                                                                                  |

**Pourquoi WebSocket** : l'animateur écrit et reçoit en continu, dans les deux sens. Une connexion ouverte, des messages de quelques octets, aucune requête par message.

**Pas de long polling** : le client force `transports: ['websocket']`. socket.io n'utilise donc jamais son repli en long polling, interdit par le sujet.

## Le salon, couche par couche

| Couche         | Fichier                                         | Rôle                                                                                   |
| -------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| shared         | `chat.ts`                                       | contrat typé des événements (`ClientToServerEvents`, `ServerToClientEvents`, `Ack<T>`) |
| domain         | `chat/message.ts`                               | un message n'est ni vide ni trop long                                                  |
| application    | `join-room`, `send-message`, `leave-room`       | orchestrent ; `SendMessage` refuse un non-membre                                       |
| infrastructure | `pg-message-repository`, `redis-presence-store` | messages en base, présence dans Redis                                                  |
| interface      | `ws/socket-server`, `ws/chat.handlers`          | auth au handshake, traduction événement → cas d'usage                                  |
| main.ts        |                                                 | branchement                                                                            |

Le guide pas à pas de cette partie est dans le fichier `atelier-etape-3-salon.md` du projet.

### Points de robustesse

- **Auth au handshake** : le cookie httpOnly est vérifié une fois à la connexion (`io.use`). Une socket sans session est refusée (`UNAUTHENTICATED`).
- **Données du réseau validées** : `roomId` doit être un UUID, `content` une chaîne. Sinon, refus motivé au lieu d'une erreur SQL.
- **File d'attente par socket** (`guard`) : les événements d'une même socket sont traités dans l'ordre, et une erreur répond `INTERNAL_ERROR` sans faire tomber le serveur.
- **Présence multi-onglets** : compteur par utilisateur dans un hash Redis. Fermer un onglet sur deux ne fait pas disparaître l'animateur.
- **Scalabilité** : la présence est dans Redis, pas en mémoire. (Le bus Redis entre instances socket.io viendra avec l'étape 5.)

## Next.js

### Pourquoi

- **Rendu serveur (SSR)** : la liste des activités et le titre du salon arrivent dans le HTML, sans attendre le JavaScript.
- **Arborescence = routes** : `app/(app)/activities/[id]/page.tsx` est l'URL `/activities/:id`. On sait où est chaque page.
- **Serveur et client séparés** : les composants serveur lisent les données, et seuls les composants marqués `'use client'` tournent dans le navigateur (formulaire, salon).

### Comment l'authentification traverse le SSR

1. `proxy.ts` (le « middleware » de Next 16) : pas de cookie `animtech_session` → redirection vers `/login`.
2. `(app)/layout.tsx` (serveur) appelle `GET /api/auth/me` **en transmettant le cookie** (`lib/api/server.ts`, adresse interne `http://api:3000`). Une 401 renvoie vers `/login`.
3. L'utilisateur est passé au navigateur par `UserProvider`. Les composants client le lisent avec `useUser()`.
4. Le navigateur ouvre le WebSocket sur la même origine. Le cookie part tout seul.

### Composant serveur ou client ?

| Fichier                             | Type    | Pourquoi                                                                     |
| ----------------------------------- | ------- | ---------------------------------------------------------------------------- |
| `activities/page.tsx`               | serveur | lit l'API, rend le HTML                                                      |
| `activities/[id]/page.tsx`          | serveur | lit l'activité (404 si inconnue), puis affiche `ChatRoom`                    |
| `ChatRoom.tsx`, `use-room.ts`       | client  | socket, état, saisie                                                         |
| `LoginForm.tsx`, `LogoutButton.tsx` | client  | formulaire, navigation                                                       |
| `lib/realtime/socket.ts`            | client  | `getSocket()` crée la socket au premier appel, dans le navigateur uniquement |

## Traefik

```
:8080 ──► Traefik ──PathPrefix(/api)──► api:3000   (HTTP, WebSocket, et SSE à venir)
                 └─PathPrefix(/)─────► web:3000   (Next.js)
```

- Configuration par **fichier** (`infra/traefik/dynamic.yml`) plutôt que par labels Docker : pas besoin de monter `docker.sock` dans le conteneur, ce qui serait un accès root à la machine. Les règles sont lisibles en un coup d'œil.
- `priority: 100` sur `/api` : la règle la plus précise passe avant `/`.
- **WebSocket** : Traefik relaie l'`Upgrade` nativement, sans réglage.
- **SSE** : Traefik transmet les flux `text/event-stream` immédiatement, sans tampon.
- Tableau de bord sur <http://localhost:8081> : routeurs, services, état.
- `ping` : sert au healthcheck du conteneur.

## Tests de bout en bout

`make up && make e2e` : 11 scénarios Playwright, chacun avec des navigateurs isolés (un contexte par compte).

- connexion : redirection sans session, mauvais mot de passe, les 3 comptes de test ;
- SSR de la liste, 404 sur un salon inconnu ;
- chat : 2 animateurs se voient et échangent ; refus d'un message vide ; présence avec 2 onglets ; départ ; historique après rechargement.

En CI, le job Docker lance la stack complète, puis ces tests.

## Mode développement

```bash
make dev-api     # base + Redis en Docker, API en local sur :3000
make dev-web     # Next.js sur :3001
```

En dev, Next.js relaie `/api` vers l'API (`rewrites`). Ses rewrites ne relaient pas les WebSockets, donc le navigateur se connecte directement à `NEXT_PUBLIC_SOCKET_URL` (`http://localhost:3000`). Le cookie de `localhost` est envoyé quel que soit le port.

## Pour le reproduire seul

1. Écrire le contrat des événements dans `shared`.
2. Domaine, puis ports, puis cas d'usage avec leurs tests.
3. Adapters (SQL, Redis).
4. Handlers WebSocket : valider, appeler, choisir à qui envoyer (`ack`, `socket.to`, `io.to`).
5. Front : une socket unique, un hook qui écoute et nettoie, un composant qui affiche.
6. Un test e2e qui ouvre 2 navigateurs.
