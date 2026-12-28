# Étape 4 : inscription d'un jeune en direct

## Objectif (2 points)

> « En tant que user, je fais dans un salon une action propre au thème. Le serveur la valide, je reçois aussitôt une confirmation ou un refus motivé, et tout le salon voit le résultat. »

Chez nous, l'action, c'est **inscrire un jeune à l'activité** (ou le désinscrire). Le serveur refuse avec un motif si :

| Code                                                                      | Motif affiché                                                                        |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `ACTIVITY_CLOSED`                                                         | Les inscriptions sont closes.                                                        |
| `ALREADY_ENROLLED`                                                        | Ce jeune est déjà inscrit.                                                           |
| `ACTIVITY_FULL`                                                           | Complet : plus aucune place.                                                         |
| `SCHEDULE_CONFLICT`                                                       | Ce jeune est déjà inscrit sur une activité au même moment.                           |
| `SUPERVISION_RATIO_EXCEEDED`                                              | Taux d'encadrement dépassé (1 animateur pour 8 moins de 6 ans, 1 pour 12 dès 6 ans). |
| `NOT_IN_ROOM`, `CHILD_NOT_FOUND`, `ACTIVITY_NOT_FOUND`, `INVALID_PAYLOAD` | garde-fous techniques                                                                |

## 1. Ce qui circule

```
Léa (navigateur)                 Serveur                              Karim (même salon)
      │  enrollment:add               │                                      │
      │  { activityId, childId } ───► │ valide (domaine) sous verrou        │
      │                               │ enregistre en base                  │
      │ ◄── ack { ok, data: change }  │                                      │
      │                               │ ── enrollment:changed { change } ──► │
```

- **L'ack** répond à Léa seule : confirmation ou refus motivé. Un refus ne part **qu'à elle** : le salon n'a pas à le voir.
- **`socket.to(activityId)`** prévient tout le salon, sauf la socket de Léa (elle a déjà sa réponse). Ses autres onglets reçoivent l'événement, eux.
- Le message contient **la liste complète des inscrits** (`roster`), pas seulement le changement. Le client remplace sa liste, sans calcul de son côté.

**Pourquoi WebSocket ?** L'animateur agit (client → serveur) et voit les actions des autres (serveur → client) dans le même salon, sur la même connexion. C'est bidirectionnel, et le sujet l'impose pour les interactions.

## 2. Le domaine : la règle métier

`domain/activity/activity.ts` contenait déjà `enroll()` et ses 5 refus. Deux ajouts :

- **`unenroll(childId)`** : refuse si l'activité est close ou si le jeune n'est pas inscrit.
- **`version`** : un compteur qui augmente à chaque changement accepté.

```ts
this.props.enrollments.push(enrollment);
this.props.version += 1;
return ok(enrollment);
```

**Pourquoi un numéro de version ?** Le client reçoit la liste des inscrits par deux chemins : la réponse à `room:join` et les événements `enrollment:changed`. Sur le réseau, l'ordre d'arrivée n'est pas garanti. Avec la version, la règle côté client est simple : **on garde la liste qui a le plus grand numéro**. Une vieille liste arrivée en retard ne peut plus écraser une plus récente. C'est le même principe que les numéros de séquence de WhatsApp, et la base du bonus « reprise après coupure ».

## 3. Les cas d'usage : orchestrer

`application/use-cases/enroll-child.ts`, dans l'ordre :

1. L'animateur est-il **dans le salon** (`PresenceStore`) ? Sinon `NOT_IN_ROOM`.
2. Le jeune **existe**-t-il (`ChildRepository`) ? Sinon `CHILD_NOT_FOUND`.
3. **Sous verrou** (`withLock`) : relire l'activité, lire le planning du jeune, appeler `activity.enroll(...)`, puis sauvegarder si c'est accepté.

```ts
return this.activities.withLock([activityId, childId], async (repo) => {
  const activity = await repo.findById(activityId);
  if (!activity) return fail('ACTIVITY_NOT_FOUND');
  const childSchedule = await repo.scheduleOfChild(childId);
  const result = activity.enroll({ child, childSchedule, enrolledBy: user.id, now: this.now() });
  if (!result.ok) return result;
  await repo.save(activity);
  return ok({ activity, enrollment: result.value });
});
```

Le cas d'usage ne sait pas **comment** on verrouille. Il dit seulement « fais ce travail sans que personne d'autre ne touche à cette activité ni à ce jeune ». C'est le port qui le promet, l'infrastructure qui le tient.

## 4. Le problème de la dernière place (concurrence)

Atelier cuisine : 1 place. Léa et Karim cliquent **en même temps**.

Sans verrou :

```
Léa   : lit l'activité (1 place) ──────────────── enregistre Noah ✔
Karim :      lit l'activité (1 place) ──────────────── enregistre Adam ✔   → 7 inscrits sur 6 ❌
```

La file d'attente `guard` ne protège pas ce cas : elle ordonne les événements **d'une même socket**, mais Léa et Karim ont chacun la leur.

Avec `withLock` :

```
Léa   : verrou ✔ → lit (1 place) → enregistre Noah → libère
Karim : verrou… attend ……………………………… ✔ → lit (0 place) → ACTIVITY_FULL
```

### Comment c'est fait dans PostgreSQL

`infrastructure/postgres/pg-activity-repository.ts` :

```ts
async withLock(keys, work) {
  return this.transaction(async (client) => {
    for (const key of [...keys].sort()) {
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
    }
    return work(new PgActivityRepository(this.pool, client));
  });
}
```

- **`pg_advisory_xact_lock`** : un verrou « conseil » posé sur une clé (ici l'id de l'activité, puis l'id du jeune). Une 2e transaction qui demande la même clé **attend**. Le verrou est rendu tout seul au `COMMIT` ou au `ROLLBACK`.
- **`hashtextextended`** : transforme l'UUID en nombre, la forme qu'attend le verrou.
- **`.sort()`** : tout le monde prend les verrous dans le même ordre, ce qui évite l'interblocage (deadlock : A attend B qui attend A).
- **Pourquoi aussi le jeune ?** Pour qu'on ne puisse pas inscrire Lina en même temps sur deux activités qui se chevauchent.
- **`new PgActivityRepository(this.pool, client)`** : un repository lié à **cette** transaction. Toutes les lectures et écritures du `work` passent par la même connexion, donc par le même verrou.

Le test e2e « deux animateurs visent la dernière place » rejoue exactement cette course : il passe 8 fois sur 8.

## 5. La porte WebSocket

`interface/ws/enrollment.handlers.ts` :

```ts
socket.on('enrollment:add', ({ activityId, childId }, ack) =>
  guard(async () => {
    if (!isUuid(activityId) || !isUuid(childId)) return ack({ ok: false, error: 'INVALID_PAYLOAD' });
    if (!socket.rooms.has(activityId)) return ack({ ok: false, error: 'NOT_IN_ROOM' });

    const result = await deps.enrollChild.execute(user, activityId, childId);
    if (!result.ok) return ack({ ok: false, error: result.error });

    const payload = toEnrollmentChange(result.value, 'enrolled', user);
    ack({ ok: true, data: payload });
    socket.to(activityId).emit('enrollment:changed', payload);
  }, ack),
);
```

C'est le même schéma que `room:message` : **valider ce qui vient du réseau → appeler le cas d'usage → ack → diffuser**. Le handler ne contient aucune règle métier.

### Refactor : une seule file par socket

Avant, `chat.handlers.ts` créait sa propre file `guard`. Avec un deuxième fichier de handlers, il en faut **une seule par socket**, partagée. Sinon, un `room:join` et un `enrollment:add` envoyés coup sur coup pourraient se doubler.

- `guard.ts` : `createGuard(onError)` fabrique la file.
- `register-handlers.ts` : à chaque connexion, crée la file et la passe aux deux modules.

```ts
io.on('connection', (socket) => {
  const guard = createGuard(deps.onError);
  registerChatHandlers(io, socket, guard, deps);
  registerEnrollmentHandlers(socket, guard, deps);
});
```

### `room:join` renvoie aussi la liste des inscrits

Le salon **est** l'activité. La réponse à `room:join` contient donc `roster` (inscrits, places, version), en plus de l'historique et des membres.

Autre changement : on fait `socket.join(roomId)` **avant** de lire l'état. Ainsi, un changement qui arrive pendant la lecture n'est pas perdu : soit il est déjà dans la lecture, soit il arrive par l'événement. Côté client, les doublons sont absorbés (messages dédoublonnés par id, liste des inscrits par version).

## 6. Le front

### La nouvelle arborescence

```
src/
├── app/            routes : chargent les données et assemblent
├── components/     briques génériques sans métier (ui/, layout/)
├── features/       une fonctionnalité = components/ + hooks/
└── lib/            technos : api/, realtime/, format/
```

Le détail est dans [arborescence.md](../arborescence.md).

### Le parcours

1. `app/(app)/activities/[id]/page.tsx` (**serveur**) charge l'activité et la liste des jeunes (`GET /api/children`), puis affiche `ActivityRoom`.
2. `features/room/components/ActivityRoom.tsx` (**client**) assemble la page :

   ```tsx
   const enrollment = useEnrollment(roomId);
   const { sync } = enrollment;
   const { messages, members, error, send } = useRoom(roomId, (snapshot) => sync(snapshot.roster));
   ```

   `useRoom` rejoint le salon et passe la liste reçue à `useEnrollment`, via le callback `onJoined`.

3. `features/enrollment/hooks/use-enrollment.ts` :
   - garde `roster`, toujours la version la plus récente (`newest`) ;
   - écoute `enrollment:changed` et le retire au démontage (`socket.off`) ;
   - `enroll` / `unenroll` : émettent avec un **délai max de 5 s** (`socket.timeout(5000)`) et transforment l'ack en `Promise`.
4. `EnrollmentPanel.tsx` affiche les places, les inscrits, le formulaire, le motif du refus, et « Karim a inscrit Aya. » quand c'est quelqu'un d'autre.

### `settle` : de l'ack à la Promise

`lib/realtime/emit.ts` :

```ts
export function settle<T>(resolve: (data: T) => void, reject: (error: SocketError) => void) {
  return (timeout: Error | null, res: Ack<T>) => {
    if (timeout) return reject(new SocketError('TIMEOUT'));
    if (!res.ok) return reject(new SocketError(res.error));
    resolve(res.data);
  };
}
```

Avec `socket.timeout(ms)`, socket.io appelle l'ack avec **une erreur en 1er argument** si le serveur ne répond pas à temps. `settle` traite les 3 cas : délai dépassé, refus, succès. Les composants font ensuite un simple `try { await enroll(id) } catch (err) { … }`.

### `useEffectEvent`

```ts
const joined = useEffectEvent((snapshot: RoomSnapshot) => onJoined?.(snapshot));
```

Le `useEffect` de `useRoom` ne doit dépendre que de `roomId` : sinon, il quitterait et rejoindrait le salon à chaque rendu. `useEffectEvent` (React 19.2) permet d'appeler la **dernière version** de `onJoined` sans la mettre dans les dépendances.

## 7. Tests

- **Unitaires (Vitest, 42)** : `unenroll`, `version`, `EnrollChild` et `UnenrollChild` avec un faux repository en mémoire (`src/testing/`), qui vérifie aussi les clés verrouillées.
- **e2e (Playwright, 16)**, `e2e/tests/enrollment.spec.ts` :
  - Léa inscrit Aya et Karim la voit apparaître, avec places et « Léa a inscrit Aya. » ;
  - conflit de créneau (Lina, Piscine) ;
  - taux d'encadrement (Ismaël, Éveil musical) ;
  - activité close (Sortie cinéma) ;
  - course à la dernière place : un seul gagne, l'autre reçoit « Complet ».

Chaque test remet la base dans son état de départ (il désinscrit ce qu'il a inscrit). La suite peut donc tourner plusieurs fois d'affilée.

## 8. Pour la soutenance

- **Démo** : Léa sur `localhost:8080`, Karim sur `127.0.0.1:8080`, salon « Atelier cuisine ». Chacun choisit un jeune et ils cliquent ensemble : un seul passe.
- **Phrase clé** : « Le client ne décide rien : il demande. Le serveur valide sous verrou, répond à l'auteur par l'ack et diffuse au salon la liste à jour, avec un numéro de version. »

## Pour le reproduire seul

1. Domaine : la règle et ses refus en `Result`, plus une version.
2. Cas d'usage : présence, existence, puis règle **sous verrou**, enfin sauvegarde.
3. Port `withLock`, et son adapter Postgres (transaction + `pg_advisory_xact_lock`).
4. Contrat dans `shared` : événements C→S avec ack, événement S→C de diffusion.
5. Handler : valider, appeler, ack, `socket.to(room).emit`.
6. Front : un hook qui garde l'état le plus récent, écoute, nettoie, et transforme l'ack en Promise.
7. Un test e2e qui rejoue la course.
