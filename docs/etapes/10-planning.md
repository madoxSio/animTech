# Étape 10 : planning d'activités, navigation et filtres

## Objectif

L'animateur prépare son planning de la semaine et l'envoie. La direction le reçoit en direct, le modifie si besoin, le valide ou le renvoie avec un motif. Une fois validé, il rejoint le planning de la semaine, visible de tous.

| Vue                      | Qui       | Contenu                                                                                      |
| ------------------------ | --------- | -------------------------------------------------------------------------------------------- |
| Planning > Semaine       | tous      | plannings **retenus** (validés) et activités ; la direction voit aussi le **prévu** (envoyé) |
| Planning > Mon planning  | animateur | son brouillon, l'envoi, la réponse de la direction                                           |
| Planning > Par animateur | direction | le planning de chacun, et qui n'a rien envoyé                                                |
| Planning > À valider     | direction | tous les plannings en attente, toutes semaines confondues                                    |

![Planning de la semaine, prévu et retenu](../captures/planning-prevu-retenu.png)

## 1. Le concept : une machine à états

```
             submit                    approve
 brouillon ─────────► envoyé (prévu) ─────────► validé (retenu)
     ▲   withdraw        │                          │
     └───────────────────┤ requestChanges (motif)   │ requestChanges (motif)
                         ▼                          ▼
                          à modifier ──submit──► envoyé
```

| État       | L'animateur peut   | La direction peut                            |
| ---------- | ------------------ | -------------------------------------------- |
| Brouillon  | modifier, envoyer  | rien : elle ne le voit pas                   |
| Envoyé     | reprendre          | modifier, valider, demander une modification |
| Validé     | consulter          | modifier, demander une modification          |
| À modifier | modifier, renvoyer | consulter                                    |

Toutes ces règles sont dans `domain/planning/activity-plan.ts`. Chaque méthode renvoie un **nouveau** planning ou un refus (`Result`), elle ne modifie jamais l'objet reçu.

## 2. Ne jamais valider ce qu'on n'a pas lu : la version

Samia lit le planning de Karim. Pendant ce temps, Karim le reprend, change un créneau et le renvoie. Si Samia clique sur « Valider », elle validerait un contenu qu'elle n'a pas vu.

Chaque planning porte donc un numéro de **version**, augmenté à chaque changement. Le navigateur renvoie la version affichée :

1. le domaine compare : différente → `STALE_VERSION` ;
2. le SQL recompare au moment d'écrire, car deux requêtes peuvent arriver en même temps :

```sql
ON CONFLICT (author_id, week_start) DO UPDATE SET …
WHERE activity_plans.id = $1 AND activity_plans.version = $9 - 1
```

Si aucune ligne n'est écrite, `save` renvoie `false`, et l'API répond 409. C'est le **verrou optimiste** : on ne bloque personne, on refuse la deuxième écriture.

## 3. Le temps réel

```
Karim envoie ─► SubmitMyPlan ─► AnnouncePlanChange ─► bus ─► SSE « planning:changed » { weekStart } → tous
                                                         └─► SSE « notification » → la direction
```

- `planning:changed` ne contient que la semaine, jamais le contenu : un brouillon ou un planning prévu ne fuite pas vers les autres animateurs.
- Le navigateur réagit avec `router.refresh()` : Next.js refait le rendu serveur de la page, et l'API applique les droits. Les formulaires ouverts gardent leur saisie.
- `PlanningRefresh` écoute aussi `notifications:snapshot`, envoyé à chaque reconnexion du flux : ce qui a changé pendant une coupure est rattrapé.
- Plusieurs retouches de suite par la direction ne font qu'**une** notification tant qu'elle n'est pas lue.

## 4. Dates et heures

Un créneau est « mardi, 10:00 » à l'horloge du centre, pas un instant précis. On stocke donc `date` et `time`, sans fuseau. Les activités, elles, sont en `timestamptz` : `parisDay()` donne leur jour à l'heure de Paris, pour les ranger dans la bonne semaine.

## 5. Arborescence

```
packages/shared/src/planning.ts                      contrats HTTP (Zod + types)
apps/api/src/
├── domain/planning/                                 week.ts, activity-plan.ts
├── application/ports/activity-plan-repository.ts
├── application/use-cases/                           get|save|submit|withdraw-my-plan, review-plan, edit-plan,
│                                                    get-shared-planning, get-team-plans, list-plans-to-review,
│                                                    announce-plan-change
├── infrastructure/postgres/                         010-activity-plans.ts, pg-activity-plan-repository.ts
└── interface/http/routes/planning.routes.ts
apps/web/src/
├── app/(app)/planning/                              page (semaine), mine, team, review
├── features/planning/                               components, hooks, lib
├── features/activities/components/ActivityBrowser   filtres de la liste des activités
├── components/filters/                              FilterChips, FilterSelect (réutilisables)
└── components/layout/MainNav.tsx                    SideNav, BottomNav
```

## 6. L'API

| Route                                            | Rôle      | Effet                                        |
| ------------------------------------------------ | --------- | -------------------------------------------- |
| `GET /api/planning/:week`                        | tous      | planning de la semaine                       |
| `GET` et `PUT /api/plans/mine/:week`             | animateur | lire, enregistrer son brouillon              |
| `POST /api/plans/mine/:week/submit`, `/withdraw` | animateur | envoyer, reprendre                           |
| `GET /api/plans/to-review`, `/team/:week`        | direction | en attente, par animateur                    |
| `PUT /api/plans/:id`                             | direction | modifier                                     |
| `POST /api/plans/:id/review`                     | direction | `approve` ou `request-changes` avec un motif |

`:week` est le lundi de la semaine (`2027-01-04`). Tout autre jour est refusé (400).

## 7. Navigation

`AppNav` décrit des **sections** (Animation, Jeunes, Équipe, Pilotage) qui contiennent des onglets. `MainNav` les affiche :

- ordinateur : sidebar, avec les sous-vues de l'onglet ouvert ;
- mobile : barre en bas avec les onglets `primary`, et un bouton « Menu » qui ouvre tous les onglets.

Ajouter un domaine = ajouter une ligne dans une section. Une section vide ne s'affiche pas.

## 8. Reproduire

1. Domaine et ses tests : les états, puis les refus.
2. Port, cas d'usage, faux repository en mémoire, tests.
3. Migration et repository SQL.
4. Contrat partagé, routes, branchement dans `main.ts`.
5. Front : grille en lecture, puis édition, puis validation.
6. Événement SSE, puis test e2e avec trois navigateurs.

## 9. Tests

- **Unitaires** : `activity-plan.test.ts`, `week.test.ts`, `planning.test.ts`.
- **e2e** : `planning.spec.ts` suit un planning de bout en bout avec Karim, Samia et Léa ; `activities.spec.ts` vérifie les filtres.

## Limite connue

Un créneau validé n'ouvre pas de salon ni d'inscriptions : il ne crée pas d'activité.
