# Étape 5 : SSE (actualités, notifications, tableau de bord)

## Objectif (5 points)

| Fonctionnalité                                             | Points | Qui       |
| ---------------------------------------------------------- | ------ | --------- |
| Fil d'actualités en temps réel                             | 1      | animateur |
| Publication d'actualités                                   | 1      | direction |
| Notifications qui me concernent, sur n'importe quelle page | 2      | animateur |
| Tableau de bord en temps réel                              | 1      | direction |

## 1. Le concept : Server-Sent Events

Le SSE est une **réponse HTTP qui ne se termine jamais**. Le serveur garde la connexion ouverte et écrit dedans quand il a quelque chose à dire.

```
GET /api/events                         ← le navigateur ouvre le flux, une seule fois
HTTP/1.1 200
Content-Type: text/event-stream

retry: 3000                             ← « si ça coupe, reconnecte-toi dans 3 s »

event: news:snapshot                    ← nom de l'événement
data: [{"id":"…","title":"Planning…"}]  ← contenu (JSON)
                                        ← ligne vide = fin du message
: ping                                  ← commentaire : garde la connexion en vie

event: notification
data: {"text":"Karim dans Piscine : On part !"}
```

Côté navigateur, c'est l'API native `EventSource` :

```ts
const es = new EventSource('/api/events');
es.addEventListener('notification', (e) => console.log(JSON.parse(e.data)));
```

### SSE ou WebSocket ?

|             | SSE                                                   | WebSocket                         |
| ----------- | ----------------------------------------------------- | --------------------------------- |
| Sens        | serveur → client seulement                            | les deux sens                     |
| Protocole   | HTTP normal                                           | protocole à part (`Upgrade`)      |
| Reconnexion | **automatique**, intégrée au navigateur               | à gérer (socket.io le fait)       |
| Auth        | le cookie part tout seul                              | cookie au handshake               |
| Pour nous   | actus, notifications, tableau de bord : on **reçoit** | salons : on **agit** et on reçoit |

Les actus, les notifications et le tableau de bord vont dans un seul sens : le serveur informe. Le SSE suffit, il est plus simple, et c'est ce qu'impose le sujet. Pour **publier** une actu, le navigateur fait un simple `POST /api/news`.

Ce n'est pas du polling : le navigateur ne redemande rien. Il ouvre **une** connexion et le serveur pousse.

## 2. L'architecture : le bus d'événements

Problème : la notification naît dans un cas d'usage (Karim écrit un message), mais le flux SSE de Léa est peut-être ouvert **sur une autre instance** de l'API. Il faut un intermédiaire.

```
Karim écrit ─► SendMessage ─► ReportRoomActivity ─┐
                                                   ▼ publish
Samia publie ─► PublishNews ───────────────► EventBus (Redis pub/sub, canal animtech:events)
                                                   │ chaque instance est abonnée
                                                   ▼
                                    register-sse.ts : qui doit recevoir quoi ?
                                                   ▼
                                    SseHub ─► flux SSE de Léa (sur cette instance)
```

- **Port** `application/ports/event-bus.ts` : `publish(event)` et `subscribe(handler)`. Les cas d'usage ne savent pas que c'est Redis.
- **Adapter** `infrastructure/redis/redis-event-bus.ts` : `PUBLISH` sur un canal Redis, et une 2e connexion Redis en `SUBSCRIBE` (une connexion abonnée ne peut plus rien faire d'autre, d'où le `duplicate()`). Les dates sont reconstruites au `JSON.parse`.
- **Tests** : `testing/in-memory-event-bus.ts` garde la liste des événements publiés, ce qui permet de vérifier qu'un cas d'usage a bien publié.

Les événements (`AppEvent`) :

| Événement              | Publié par                              | Va vers                                       |
| ---------------------- | --------------------------------------- | --------------------------------------------- |
| `news.published`       | `PublishNews`                           | tous les flux (`news`)                        |
| `notification.created` | `PublishNews`, `ReportRoomActivity`     | les flux du destinataire (`notification`)     |
| `notifications.read`   | `MarkNotificationsRead`                 | les autres onglets du même utilisateur        |
| `dashboard.stale`      | `ReportRoomActivity`, `TrackConnection` | recalcul du tableau de bord pour la direction |

**Même principe pour socket.io** : `@socket.io/redis-adapter` fait passer `socket.to(room).emit(...)` par Redis. Une diffusion atteint donc aussi les sockets connectées aux autres instances.

## 3. Les cas d'usage

### Actualités

- `PublishNews` : refuse si ce n'est pas la direction (`FORBIDDEN`). Valide via le domaine (`createNews` : titre et texte obligatoires, longueurs max). Enregistre, crée une notification « Nouvelle annonce » pour chaque autre utilisateur, puis publie sur le bus.
- `ListNews` : les 20 dernières.

### Notifications : « qui me concernent »

Une notification me concerne si elle vient d'**un de mes salons**, c'est-à-dire un salon que j'ai déjà rejoint. `JoinRoom` m'y abonne (table `room_followers`).

`ReportRoomActivity` est appelé par les handlers WebSocket **après** une action réussie (message, inscription, entrée ou sortie) :

```ts
const recipients = followers.filter((id) => id !== event.actor.id && !present.includes(id));
```

- pas l'auteur : il sait ce qu'il vient de faire ;
- pas ceux qui sont **dans** le salon : ils l'ont déjà vu en direct par WebSocket ;
- les autres reçoivent « Karim dans Piscine : On part ! » ou « Karim dans Piscine : a inscrit Aya (complet) ».

Puis il publie `dashboard.stale`, car le tableau de bord a changé.

**Pourquoi un cas d'usage à part, plutôt que dans `SendMessage` ?** Envoyer un message et prévenir les absents sont deux responsabilités. `SendMessage` reste simple et testé seul, et les notifications évoluent sans y toucher.

### Tableau de bord

- `GetDashboard` : toutes les activités avec places, présents dans le salon (`memberCounts`, une seule requête Redis en pipeline), messages du jour (un `GROUP BY`), et la liste des connectés.
- `TrackConnection` : un flux SSE ouvert = un onglet connecté. Comme pour la présence dans un salon, c'est un compteur par utilisateur : fermer un onglet sur deux ne vous déconnecte pas.

## 4. L'interface SSE

### `sse-stream.ts` : ouvrir un flux avec Fastify

```ts
reply.hijack();
res.writeHead(200, {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
});
res.write(`retry: ${RETRY_MS}\n\n`);
const heartbeat = setInterval(() => res.write(': ping\n\n'), HEARTBEAT_MS);
```

- `reply.hijack()` : « Fastify, je gère la réponse moi-même ». Sinon, Fastify la fermerait à la fin du handler.
- `no-cache, no-transform` : aucun proxy ne doit garder ou compresser le flux.
- `X-Accel-Buffering: no` : demande aux proxys (nginx…) de ne pas mettre en tampon.
- **Battement de cœur** : un commentaire toutes les 25 s, pour que ni Traefik ni un proxy d'entreprise ne coupent une connexion « silencieuse ».
- `res.on('close')` : l'onglet est fermé, on retire le flux du hub.

### `events.routes.ts` : l'état complet, puis les événements

```ts
deps.hub.add(client);                       // 1. on écoute d'abord
await deps.trackConnection.connect(user);
client.send('news:snapshot', …);            // 2. puis on envoie l'état actuel
client.send('notifications:snapshot', …);
if (user.role === 'direction') client.send('dashboard', …);
```

C'est le même schéma que `room:join` (étape 4) : **s'abonner avant de lire**. Un événement qui arrive pendant la lecture n'est pas perdu, et le client ignore les doublons (par id).

**Reconnexion** : si le réseau coupe, `EventSource` se reconnecte tout seul au bout de 3 s (`retry`). Le serveur renvoie alors l'état complet : rien n'est perdu, sans gestion de `Last-Event-ID` (l'état tient en un message).

### `sse-hub.ts` et `register-sse.ts`

- `SseHub` connaît les flux ouverts **sur cette instance** : `toAll`, `toUser(userId)`, `toRole('direction')`.
- `register-sse.ts` traduit un événement du bus en envoi SSE. Le tableau de bord est **regroupé** (300 ms) : 10 événements rapprochés ne donnent qu'un seul recalcul.

## 5. Le front

### Une seule connexion par onglet

`lib/realtime/event-stream.ts` :

```ts
let source: EventSource | null = null;
export function getEventSource() {
  source ??= new EventSource('/api/events');
  return source;
}

export function useServerEvent(event, handler) {
  const onEvent = useEffectEvent(handler);
  useEffect(() => {
    const es = getEventSource();
    const listener = (e) => onEvent(JSON.parse(e.data));
    es.addEventListener(event, listener);
    return () => es.removeEventListener(event, listener);
  }, [event]);
}
```

- Un seul `EventSource` partagé : le navigateur limite à 6 connexions HTTP/1.1 par site. Un flux par fonctionnalité les épuiserait vite.
- `useServerEvent('notification', handler)` : n'importe quel composant s'abonne à un événement, typé grâce à `ServerSentEvents` (dans `shared`).

### Notifications sur toutes les pages

`app/(app)/layout.tsx` enveloppe toutes les pages connectées dans `NotificationsProvider`, et affiche `NotificationToast`. Ces composants restent montés quand on change de page, donc le flux ne se coupe pas.

- **Cloche** (`NotificationBell`) : nombre de non lues, liste ; l'ouvrir marque tout comme lu (`POST /api/notifications/read`), et vos autres onglets se mettent à jour (`notifications:read`).
- **Bandeau** (`NotificationToast`) : 6 s, cliquable vers le salon ou les actus.

### Actus et tableau de bord : rendu serveur, puis en direct

`/news` et `/dashboard` chargent les données côté serveur (HTML complet dès l'arrivée), puis `NewsFeed` et `DashboardView` prennent le relais avec `useServerEvent`.

## 6. Tests

- **Unitaires (54)** : `createNews`, `createNotification`, `PublishNews` (droits, destinataires, événements publiés), `ReportRoomActivity` (abonnés absents seulement, prénom du jeune, tableau de bord).
- **e2e (20)**, `e2e/tests/realtime.spec.ts`, avec 3 navigateurs :
  - Samia publie : la nouvelle actu apparaît chez Karim et Léa reçoit un bandeau ;
  - Karim écrit dans Piscine : Léa, sur une autre page, reçoit la notification **dans ses 2 onglets**, et la lire la marque lue dans les deux ;
  - le tableau de bord de Samia suit Karim : connecté, présent, message, inscription, départ ;
  - un animateur n'a accès ni au tableau de bord ni à la publication (403).

## 7. Pour la soutenance

- **Démo** : Samia sur `/dashboard`. Karim (sur `127.0.0.1`) entre dans Piscine, écrit, inscrit un jeune : le tableau bouge. Léa, sur la page Actus, reçoit la notification.
- **Phrase clé** : « WebSocket quand l'utilisateur agit, SSE quand le serveur informe. Les cas d'usage publient sur un bus Redis, donc ça marche aussi avec plusieurs instances de l'API. »

## Pour le reproduire seul

1. Port `EventBus` + adapter Redis pub/sub (+ une version en mémoire pour les tests).
2. Cas d'usage qui **publient** un événement après avoir enregistré.
3. Route SSE : `hijack`, en-têtes, `retry`, battement de cœur, s'abonner puis envoyer l'état.
4. Un hub qui sait à qui envoyer, branché au bus.
5. Front : un `EventSource` unique et un hook `useServerEvent`, et des providers dans le layout pour que ce soit actif sur toutes les pages.
