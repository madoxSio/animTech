# Étape 7 : les bonus WebSocket

## Objectif (+2 points de bonus)

| Bonus                                      | Points | Où                                                        |
| ------------------------------------------ | ------ | --------------------------------------------------------- |
| « En train d'écrire »                      | 0,5    | salons d'activité                                         |
| Reprise après coupure                      | 0,5    | salons (rattrapage) + bandeau sur toutes les pages        |
| Envoi d'images via WebSocket               | 0,5    | salons : bouton 📷                                        |
| Messages privés synchronisés multi-onglets | 0,5    | page « Messages » + badge et bandeau sur toutes les pages |

Tout passe par la **même connexion socket.io** que le chat. Aucun polling.

## 1. « En train d'écrire »

### Ce qui circule

```
Karim tape…                     Serveur                          Léa
  │ room:typing { typing: true } │                                 │
  │ (au plus 1 toutes les 2 s) ─►│ socket.volatile.to(room) ──────►│ « Karim est en train d'écrire… »
  │                              │                                 │  (s'efface seul après 4 s)
  │ envoie le message            │                                 │
  │ room:typing { false } ──────►│ ──────────────────────────────► │ efface tout de suite
```

### Les 3 idées à retenir

- **Pas de base de données, pas de cas d'usage** : c'est un état éphémère. Le serveur vérifie seulement que la socket est dans le salon, puis relaie (`chat.handlers.ts`).
- **`socket.volatile`** : si le réseau de Léa est encombré, socket.io a le droit de **jeter** ce message au lieu de le mettre en file. Un « en train d'écrire » en retard n'a aucune valeur.
- **Deux minuteurs côté client** (`features/room/hooks/use-typing.ts`) :
  - à l'émission, un **throttle** de 2 s : on ne prévient pas le serveur à chaque touche ;
  - à la réception, une **durée de vie** de 4 s : si Karim ferme l'onglet sans rien envoyer, l'indicateur s'efface seul.

```ts
const startTyping = useCallback(() => {
  const now = Date.now();
  if (now - lastSentAt.current < THROTTLE_MS) return;
  lastSentAt.current = now;
  getSocket().emit('room:typing', { roomId, typing: true });
}, [roomId]);
```

Les autres onglets de Karim ne voient rien : on filtre `user.id === currentUserId`.

## 2. Reprise après coupure

### Le problème

Karim passe dans un tunnel. socket.io se **reconnecte tout seul** (essais espacés de 1 à 5 s), mais les messages envoyés pendant la coupure ne lui ont jamais été poussés : la room ne contenait plus sa socket.

### La solution : « donne-moi tout depuis le dernier que j'ai reçu »

```
Karim (reconnexion)                         Serveur
  │ room:join { roomId, since: "10:28:30.354Z" } ──► JoinRoom.execute(user, roomId, since)
  │                                                    messages.listSince(roomId, since, 500)
  │ ◄── ack { history: [les messages manqués], members, roster… }
  │ fusion sans doublon (par id), tri par date
  │ « Reconnecté : 2 messages rattrapés. »
```

- **Côté client** (`use-room.ts`) : à chaque événement `connect`, on rejoint le salon. Si on a déjà des messages, on envoie la date du dernier (`since`).
- **Côté serveur** : `JoinRoom` choisit `listSince` au lieu de `listRecent`. On peut rattraper **plus de 50 messages**, jusqu'à 500.
- **Pas de doublon** : la requête utilise `sent_at >= since`, donc elle renvoie aussi le dernier message connu. `mergeById` (`lib/realtime/merge.ts`) l'ignore. On préfère renvoyer un message de trop qu'en perdre un qui aurait la même milliseconde.
- **Le reste de l'état** (présents, inscrits, exclus) revient dans le même ack, déjà complet. Les inscriptions gardent la version la plus récente grâce à leur numéro de version (étape 4).

### Détecter la coupure vite

- Le navigateur prévient quand il perd le réseau (événement `offline`) : on ferme alors la connexion tout de suite (`socket.io.engine.close()`), et socket.io lance ses essais de reconnexion. C'est aussi ce qui fait marcher la case « Hors ligne » des outils de développement pendant la démo.
- Si la connexion meurt **sans prévenir** (Wi-Fi qui décroche), c'est le **ping** de socket.io qui la détecte : le serveur envoie un ping toutes les 10 s et attend la réponse 5 s (`pingInterval`, `pingTimeout` dans `socket-server.ts`). Une connexion morte est donc repérée en 15 s au plus, au lieu de 45 s par défaut.

### L'état de connexion, partout

`lib/realtime/socket.ts` retient si la socket a déjà été connectée. `use-connection-status.ts` l'expose avec **`useSyncExternalStore`**, le hook React prévu pour lire une source extérieure (ici, socket.io) :

```ts
export function useConnectionStatus(): ConnectionStatus {
  return useSyncExternalStore(subscribe, connectionStatus, () => 'connecting');
}
```

- `connecting` : pas encore connecté (premier chargement) ;
- `online` : connecté ;
- `offline` : on **a été** connecté, et on ne l'est plus. Le bandeau « Connexion perdue. Reconnexion automatique en cours… » s'affiche et le bouton Envoyer se désactive : on n'envoie rien qui risquerait de partir deux fois.

### Et le SSE ?

`EventSource` se reconnecte aussi tout seul (`retry: 3000`), et le serveur renvoie l'état complet à l'ouverture du flux (étape 5). Les notifications et le tableau de bord sont donc déjà « repris » sans code en plus.

## 3. Photos par WebSocket

### Ce qui circule

```
Léa choisit une photo             Serveur                                  Salon
  │ contrôle immédiat : type + 1 Mo │                                        │
  │ room:image { roomId, data: ArrayBuffer } ──►                             │
  │                                 │ inspectImage() : lit les 1ers octets   │
  │                                 │ message + octets en 1 transaction      │
  │ ◄── ack { message, image.url }  │ ── room:message (avec image.url) ─────►│ <img src="/api/messages/:id/image">
```

- **socket.io transporte le binaire nativement** : `file.arrayBuffer()` côté navigateur, `Buffer` côté Node. Pas de base64, qui grossit le fichier d'un tiers.
- **L'affichage passe par HTTP** (`GET /api/messages/:id/image`) : le navigateur met l'image en cache, et on ne pousse pas 1 Mo à chaque membre à chaque reconnexion. Seul l'**envoi** est en WebSocket, comme le demande le bonus.

### La sécurité, dans le domaine

`domain/chat/image.ts` ne croit ni le nom du fichier ni le type annoncé par le navigateur. Il lit la **signature** (les premiers octets) :

```ts
if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';
```

- **SVG refusé** : c'est du texte qui peut contenir du JavaScript.
- **1 Mo maximum**, vérifié trois fois : dans le navigateur (retour immédiat), dans le domaine (la règle), et par `maxHttpBufferSize` de socket.io (un paquet trop gros est coupé avant même d'être lu).
- La route HTTP vérifie la session, refuse une personne exclue du salon et envoie `X-Content-Type-Options: nosniff`.
- La constante `MAX_IMAGE_BYTES` vit dans `packages/shared/src/limits.ts`, un fichier **sans aucun import** : Next.js peut l'utiliser à l'exécution, pas seulement pour les types.

Les octets sont dans une table à part (`message_images`) : charger l'historique d'un salon ne lit jamais les photos.

> En démo, utilise une photo de paysage ou de matériel, jamais d'enfant.

## 4. Messages privés multi-onglets

### L'astuce : une room par personne

Dès la connexion, chaque socket rejoint la room **`user:<son id>`** (`direct.handlers.ts`). Léa avec 2 onglets = 2 sockets dans `user:lea`.

```
Karim                     Serveur                                   Léa (onglet 1)  Léa (onglet 2)
  │ dm:send { toUserId: lea, content } ──►                                │               │
  │                         │ SendDirectMessage : Léa existe ? texte valide ? enregistre │
  │ ◄── ack                 │ socket.to('user:lea').to('user:karim')     │               │
  │                         │ ── dm:message ─────────────────────────────►│──────────────►│ badge +1, bandeau
  │ (ses autres onglets) ◄──┘
```

- `socket.to(A).to(B)` envoie aux deux rooms **sauf à la socket qui envoie** : elle a déjà son message par l'ack. Les autres onglets de Karim reçoivent aussi son message.
- Avec l'**adapter Redis** (étape 5), ça marche même si les onglets de Léa sont sur deux instances différentes.

### La lecture, synchronisée

```
Léa (onglet 1) ouvre la conversation ─ dm:read { withUserId: karim } ──► Serveur : read_at = maintenant
                                                                          │ socket.to('user:lea') ── dm:read ──► onglet 2 : badge à 0
```

### Côté front

- `DirectMessagesProvider` (dans le layout connecté, donc **sur toutes les pages**) : connecte la socket, charge les contacts et leurs non-lus (`dm:contacts`), écoute `dm:message` et `dm:read`. Il retient dans une ref la conversation ouverte : un message de cette personne n'augmente pas le badge.
- `use-conversation.ts` : historique (`dm:history`), écoute, envoi, et `markRead` à l'ouverture et à chaque message reçu.
- `MessagesLink` : le lien « Messages » de l'en-tête, avec le badge.

### SQL

```sql
CREATE INDEX direct_messages_pair_idx
  ON direct_messages (LEAST(from_id, to_id), GREATEST(from_id, to_id), sent_at DESC);
```

Une conversation, c'est « Léa→Karim **ou** Karim→Léa ». En rangeant la paire dans un ordre fixe (le plus petit id d'abord), les deux sens tombent dans le **même** index.

## 5. Tests

- **Unitaires (77)** : `inspectImage` (signatures, SVG, taille), `SendImage` et `GetMessageImage`, `JoinRoom` (rattrapage de plus de 50 messages, refus), `createDirectMessage`, les cas d'usage des messages privés (ordre, non-lus, lecture, refus).
- **e2e (30)** :
  - `typing-recovery.spec.ts` : l’indicateur apparaît chez Léa et pas chez Karim, puis disparaît. Un test passe le navigateur de Karim « hors ligne » et vérifie qu’il revient. Pour une coupure sans prévenir, `page.routeWebSocket` de Playwright se place entre le navigateur et le serveur et **ferme la connexion** ; on vérifie le bandeau, le bouton désactivé, puis « Reconnecté : 2 messages rattrapés ».
  - `images.spec.ts` : un PNG envoyé par Léa s'affiche chez Karim (l'image est vraiment chargée : 8 px de large). Un `.txt` est refusé par le navigateur, un faux PNG par le serveur.
  - `direct-messages.spec.ts` : Léa a 2 onglets, Karim lui écrit, les 2 badges montent ; elle lit sur l'un, l'autre repasse à 0 ; sa réponse apparaît chez Karim et sur son autre onglet. Samia ne voit pas la conversation.

Un bug trouvé par ces tests : sur mobile, le champ de message ne rétrécissait pas (`min-width` implicite d'un `<input>` dans un flex), et le bouton Envoyer sortait de l'écran. Corrigé avec `minWidth: 0`.

## Pour la soutenance

- **Démo** :
  1. Karim tape, Léa voit « en train d'écrire ».
  2. On coupe le Wi-Fi de Karim. Léa écrit. On rallume : « 2 messages rattrapés ».
  3. Léa envoie une photo.
  4. Léa a 2 onglets, Karim lui écrit en privé.
- **Phrases clés** :
  - « Le "en train d'écrire" est volatile : socket.io peut le jeter, il ne vaut rien en retard. »
  - « À la reconnexion, le client dit "je m'étais arrêté à telle date", le serveur renvoie la suite. »
  - « Le format d'une image se lit dans ses octets, pas dans son nom. »
  - « Chaque personne a sa room `user:<id>` : un message privé atteint tous ses onglets, sur toutes les instances. »
