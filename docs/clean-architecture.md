# La clean architecture, de A à Z

Un guide appliqué à animTech. Chaque idée est d'abord expliquée simplement, puis avec le terme technique, puis avec le code du projet.

## 1. Le problème qu'elle résout

Imagine une API où la route HTTP fait tout : elle lit la requête, vérifie les règles, écrit en SQL, envoie le WebSocket.

- Pour tester la règle « une sortie complète refuse une inscription », il faut lancer Postgres, Fastify et socket.io.
- Pour passer de socket.io au WebSocket natif, il faut toucher au code métier.
- La même règle finit copiée dans la route HTTP et dans le handler WebSocket.

**L'idée de la clean architecture** : séparer **ce que fait l'application** (le métier) de **comment elle le fait** (les technos). Le métier est le cœur, les technos sont des accessoires branchés autour.

## 2. L'analogie : la prise électrique

- Ton **ordinateur portable** (le métier) a besoin de courant. Il définit une **prise** : une forme précise.
- Le **chargeur** (la techno) s'adapte à cette prise. En France, en Angleterre, sur une batterie externe : peu importe, tant qu'il rentre dans la prise.
- Le portable ne sait pas d'où vient le courant. On change le chargeur sans ouvrir l'ordinateur.

En clean architecture :

| Analogie                          | Terme technique                                   | Dans animTech                             |
| --------------------------------- | ------------------------------------------------- | ----------------------------------------- |
| La prise définie par l'ordinateur | **Port** (une `interface` TypeScript)             | `HealthProbe`                             |
| Le chargeur qui s'y branche       | **Adapter** (une classe qui `implements` le port) | `PostgresHealthProbe`, `RedisHealthProbe` |
| L'ordinateur                      | **Cas d'usage** (use case)                        | `GetHealth`                               |
| La personne qui branche le tout   | **Composition root**                              | `main.ts`                                 |

## 3. Les 4 couches, de l'intérieur vers l'extérieur

Pense à un oignon. Plus on est au centre, plus c'est stable et important.

```
┌──────────────────────────────────────────────┐
│ interface        HTTP, WebSocket, SSE        │
│  ┌────────────────────────────────────────┐  │
│  │ application   cas d'usage + ports      │  │
│  │  ┌──────────────────────────────────┐  │  │
│  │  │ domain   entités + règles métier │  │  │
│  │  └──────────────────────────────────┘  │  │
│  └────────────────────────────────────────┘  │
│ infrastructure   Postgres, Redis (adapters)  │
└──────────────────────────────────────────────┘
```

### 3.1 `domain` : les règles du métier

**Simplement** : ce qui serait vrai même sans ordinateur. Le règlement que tu appliques sur le terrain.

**Techniquement** : des **entités** (objets avec une identité, comme `Activity`) et des **value objects** (valeurs sans identité, comme `Age`), avec leurs **invariants** (règles toujours vraies).

**Exemple animTech (étape 2)** :

- « Une activité ne peut pas dépasser sa capacité. »
- « 1 animateur pour 8 enfants de moins de 6 ans, 1 pour 12 à partir de 6 ans. »
- « On ne s'inscrit pas à une activité close. »

**Règle** : aucun `import` de librairie technique. Du TypeScript pur.

### 3.2 `application` : ce que l'utilisateur peut faire

**Simplement** : la liste des actions possibles. « Inscrire un jeune », « rejoindre un salon », « exclure un animateur ».

**Techniquement** :

- un **cas d'usage** = une classe, une méthode `execute()`. Il **orchestre** : il charge les données, appelle le domaine, sauvegarde, publie un événement ;
- les **ports** = les interfaces dont il a besoin : `ActivityRepository` (charger, sauvegarder), `EventBus` (publier), `Clock` (l'heure).

Le cas d'usage **ne sait pas** si les données viennent de Postgres ni si l'événement part en WebSocket ou en SSE.

### 3.3 `infrastructure` : les technos

**Simplement** : les chargeurs. Le code qui parle vraiment à Postgres et à Redis.

**Techniquement** : des **adapters** qui implémentent les ports. `PostgresActivityRepository implements ActivityRepository`, `RedisEventBus implements EventBus`.

### 3.4 `interface` : les portes d'entrée

**Simplement** : l'accueil. Ça reçoit la demande, la traduit, la passe au bon cas d'usage, et renvoie la réponse.

**Techniquement** : des **controllers** ou **handlers** (route Fastify, handler socket.io, flux SSE). Aucune règle métier : ils **traduisent**.

> Une route HTTP et un handler WebSocket peuvent appeler **le même cas d'usage**. La règle n'est écrite qu'une fois.

### 3.5 `main.ts` : le composition root

Le seul fichier qui connaît tout le monde. Il crée les adapters et les **injecte** dans les cas d'usage, puis donne les cas d'usage aux interfaces.

## 4. La règle de dépendance (la seule à retenir par cœur)

> **Les `import` pointent toujours vers le centre.**

```
interface ──► application ──► domain
infrastructure ──► application
```

- `domain` n'importe rien du projet.
- `application` importe `domain`, jamais `infrastructure` ni `interface`.
- `infrastructure` importe `application` (pour implémenter ses ports).

**Comment l'application utilise Postgres sans l'importer ?** Grâce à l'**inversion de dépendance** (le « D » de SOLID) : l'application **déclare** le port, l'infrastructure **s'y conforme**, et `main.ts` **branche** les deux. La flèche de dépendance est inversée par rapport au sens où circulent les données.

Dans ce projet, la règle est **vérifiée par ESLint** (`no-restricted-imports` dans `eslint.config.js`) : importer `pg` dans `application/` fait échouer la CI.

## 5. Le parcours d'une requête dans notre code

`GET /api/health`, étape par étape :

```
1. Navigateur ──GET /api/health──► Traefik ──► Fastify
2. interface/http/routes/health.routes.ts
      reçoit la requête, appelle getHealth.execute()
3. application/use-cases/get-health.ts
      appelle check() sur chaque HealthProbe (le port)
4. infrastructure/postgres/postgres-health-probe.ts   → SELECT 1
   infrastructure/redis/redis-health-probe.ts         → PING
5. Le cas d'usage construit le HealthReport (type de @animtech/shared)
6. La route choisit 200 ou 503 et répond
```

Le code clé :

```ts
// application/ports/health-probe.ts : la prise
export interface HealthProbe {
  readonly name: string;
  check(): Promise<void>;
}

// infrastructure/postgres/postgres-health-probe.ts : le chargeur
export class PostgresHealthProbe implements HealthProbe {
  readonly name = 'postgres';
  constructor(private readonly pool: pg.Pool) {}
  async check() { await this.pool.query('SELECT 1'); }
}

// application/use-cases/get-health.ts : l'ordinateur
export class GetHealth {
  constructor(private readonly probes: readonly HealthProbe[], ...) {}
  async execute(): Promise<HealthReport> { ... }
}

// main.ts : on branche
const getHealth = new GetHealth([new PostgresHealthProbe(pool), new RedisHealthProbe(redis)], ...);
```

## 6. Le même parcours demain, en temps réel

« Un animateur inscrit Lina à la sortie accrobranche » (étape 4) :

```
1. Navigateur ──socket.emit('enrollment:request', {...}, ack)──► socket.io
2. interface/ws/enrollment.handler.ts
      valide le message, appelle enrollChild.execute(...)
3. application/use-cases/enroll-child.ts
      charge l'activité via ActivityRepository (port)
      appelle activity.enroll(child) → le DOMAINE décide : ok ou refus motivé
      sauvegarde, puis eventBus.publish('enrollment.updated')
4. infrastructure : PostgresActivityRepository, RedisEventBus
5. interface/ws : renvoie l'ack { ok: false, reason: 'COMPLET' } à l'auteur
   et diffuse 'enrollment:updated' à toute la salle
   interface/sse : pousse une notification et met à jour le tableau de bord
```

Un seul cas d'usage, une seule règle, et **trois** sorties (ack WebSocket, diffusion WebSocket, SSE). C'est l'argument à donner en soutenance.

## 7. Ce que ça t'apporte concrètement

| Bénéfice                                 | Preuve dans le projet                                                   |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| Tester le métier sans base ni réseau     | `get-health.test.ts` : faux probes en 2 lignes, 100 ms                  |
| Changer de techno sans toucher au métier | passer de socket.io à `ws` = nouvel adapter dans `interface/ws`         |
| Une règle écrite une seule fois          | le même cas d'usage appelé par HTTP et WebSocket                        |
| Scalabilité                              | `RedisEventBus` : plusieurs instances de l'API partagent les événements |

## 8. Les pièges classiques

- **Logique métier dans la route** : si tu écris un `if` qui parle de capacité dans un handler, il doit descendre dans le domaine.
- **Le domaine qui importe l'ORM** : le domaine ne connaît pas les tables.
- **Un port qui ressemble à la techno** : `query(sql)` est un mauvais port, `findById(id)` est un bon port. Le port parle le langage du métier.
- **Trop de couches pour rien** : une action triviale peut rester simple. La clean architecture sert le métier, pas l'inverse.

## 9. Vocabulaire

- **Entité** : objet métier avec une identité (`Activity`, `User`).
- **Value object** : valeur sans identité, comparée par contenu (`Age`, `TimeSlot`).
- **Invariant** : règle toujours vraie pour une entité.
- **Cas d'usage** (use case, interactor) : une action utilisateur, orchestre le domaine.
- **Port** : interface définie par l'application.
- **Adapter** : implémentation d'un port avec une techno.
- **Injection de dépendances** : donner ses outils à une classe par le constructeur au lieu qu'elle les crée.
- **Inversion de dépendance** : le cœur définit l'interface, l'extérieur l'implémente.
- **Composition root** : le seul endroit où tout est assemblé (`main.ts`).

## 10. Teste-toi

1. Où va la règle « pas plus de 12 enfants de 6 ans et plus par animateur » ?
2. Le cas d'usage `EnrollChild` a besoin de lire une activité. Qu'écris-tu dans `application/` ?
3. Qui a le droit de faire `new PostgresActivityRepository(...)` ?
4. Pourquoi `get-health.test.ts` n'a pas besoin de Docker ?
5. Un handler WebSocket et une route HTTP font la même action. Combien de cas d'usage ?

<details>
<summary>Réponses</summary>

1. Dans `domain`, sur l'entité `Activity`.
2. Un port `ActivityRepository` avec `findById(id)`.
3. Seulement `main.ts`.
4. Le cas d'usage dépend d'un port, on lui donne de faux adapters.
5. Un seul.

</details>
