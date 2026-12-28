# Étape 6 : modération

## Objectif (1 point)

> « En tant qu'admin, je dois pouvoir exclure un user d'un salon. »

La direction exclut un animateur d'un salon d'activité, avec un motif facultatif. L'animateur est **éjecté en direct** (tous ses onglets) et ne peut plus revenir tant que la direction ne l'a pas réintégré.

## 1. Ce qui circule

```
Samia (direction)                    Serveur                                     Karim
     │ moderation:kick                    │                                          │
     │ { roomId, userId, reason } ──────► │ domaine : a-t-elle le droit ?            │
     │                                    │ enregistre l'exclusion, retire présence  │
     │                                    │ ── room:kicked { by, reason } ─────────► │ (chaque onglet)
     │                                    │    + la socket quitte la room             │
     │ ◄── ack { banned: [Karim] }        │                                          │
     │ ◄── room:presence (sans Karim) ── tout le salon                               │
     │                                    │ ── SSE notification ──────────────────► │ « Samia t'a exclu(e)… »
```

- **WebSocket** pour l'action et l'éjection : c'est une interaction dans un salon, comme l'impose le sujet.
- **SSE** en plus : Karim reçoit une notification, même s'il était sur une autre page.

## 2. Le domaine : qui peut exclure qui

`domain/moderation/room-ban.ts` :

```ts
if (moderator.role !== 'direction') return fail('FORBIDDEN');
if (target.id === moderator.id) return fail('CANNOT_KICK_SELF');
if (target.role === 'direction') return fail('CANNOT_KICK_DIRECTION');
const reason = input.reason?.trim().slice(0, MAX_REASON_LENGTH) || null;
```

La règle des droits est dans le **domaine**, pas dans le front. Masquer le bouton « Exclure » aux animateurs, c'est du confort. La vraie protection, c'est le serveur qui refuse, même si quelqu'un envoie l'événement à la main depuis la console.

## 3. Les cas d'usage

`KickFromRoom` :

1. charge l'activité et la personne visée (`ACTIVITY_NOT_FOUND`, `USER_NOT_FOUND`) ;
2. demande la décision au domaine (`decideKick`) ;
3. enregistre l'exclusion (`room_bans`) ;
4. retire la personne de la présence **pour tous ses onglets** (`removeAll`, et non `leave` qui décompte un seul onglet) et de la liste des abonnés (plus de notifications de ce salon) ;
5. crée une notification pour elle, puis publie `notification.created` et `dashboard.stale` sur le bus.

`JoinRoom` refuse désormais une personne exclue : `ROOM_BANNED`. C'est ce qui l'empêche de revenir, même en rechargeant la page ou après une reconnexion automatique.

`UnbanFromRoom` : la direction retire l'exclusion.

## 4. La porte WebSocket : éjecter les bonnes sockets

`interface/ws/moderation.handlers.ts` :

```ts
const sockets = await io.in(roomId).fetchSockets();
for (const target of sockets) {
  if (target.data.user.id !== userId) continue;
  target.emit('room:kicked', { roomId, by: toRoomMember(user), reason: ban.reason });
  target.leave(roomId);
}
```

- `io.in(roomId).fetchSockets()` : toutes les sockets de la room, **y compris sur les autres instances** grâce à l'adapter Redis (étape 5). Karim peut avoir 2 onglets sur 2 instances différentes : les deux sont trouvés.
- On compare `socket.data.user.id`, l'utilisateur authentifié au handshake : on vise une **personne**, pas une connexion.
- `target.leave(roomId)` : la socket ne reçoit plus rien du salon. Même un client modifié ne pourrait plus lire les messages.

## 5. Le front

- `features/moderation/hooks/use-moderation.ts` : la liste des exclus (reçue dans la réponse à `room:join`, pour la direction seulement), `kick` et `unban` avec ack.
- `KickButton` : un lien « Exclure » à côté de chaque membre (pour la direction, sauf soi-même). Il ouvre un champ « Motif » et un bouton « Confirmer ».
- `BannedList` : les exclus du salon, avec « Réintégrer ».
- `use-room.ts` écoute `room:kicked`. `ActivityRoom` remplace alors tout le salon par le message « Samia t'a exclu(e) de ce salon : Hors sujet » et un lien de retour.
- `MemberList` accepte maintenant une prop `action` : une fonction qui renvoie l'élément à afficher à côté d'un membre. La liste reste générique : elle ne sait rien de la modération.

## 6. Tests

- **Unitaires (63)** : `decideKick` (droits, motif nettoyé ou coupé), `KickFromRoom` (exclusion, présence, abonnés, notification, événements), `UnbanFromRoom`.
- **e2e (22)**, `e2e/tests/moderation.spec.ts` :
  - Samia exclut Karim avec un motif. Karim voit le message, n'a plus de champ de saisie et reçoit la notification. Samia voit Karim disparaître des membres et apparaître dans les exclus.
  - Karim recharge : refusé. Samia le réintègre : il revient.
  - un animateur ne voit aucun bouton « Exclure ».

Le test réintègre Karim dans un bloc `finally`, même s'il échoue en cours de route. Sans cela, l'exclusion resterait en base et ferait échouer les tests suivants.

## Pour la soutenance

- **Démo** : Samia et Karim dans « Sortie accrobranche ». Samia exclut Karim : son écran change instantanément. Il recharge : toujours refusé.
- **Phrase clé** : « Les droits sont vérifiés dans le domaine, côté serveur. On éjecte la personne, pas une connexion : toutes ses sockets, sur toutes les instances, grâce à l'adapter Redis. »
