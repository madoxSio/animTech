# Étape 11 : infirmerie

## Objectif

Remplacer le carnet papier : relever chaque blessé, noter les soins, savoir si le SAMU, les pompiers et la famille ont été appelés. Le tableau reste simple : nom, prénom, âge, soins, SAMU, pompiers, famille.

## 1. Ce qui circule

```
Léa (animatrice)                     Serveur                               Samia (direction)
     │ POST /api/infirmary/records        │                                       │
     │ ─────────────────────────────────► │ domaine : soin valide ?               │
     │                                    │ enregistre soin + appels déjà passés  │
     │                                    │ ── SSE notification ────────────────► │ « Urgent, infirmerie… »
     │ ◄───────────── SSE infirmary:changed (vide) ─────────────────────────────► │
     │                                    │ ◄── GET /api/infirmary ────────────── │ chacun recharge
```

L'événement `infirmary:changed` **ne contient aucune donnée**. Il dit seulement « recharge ». Chaque navigateur refait la requête, et l'API renvoie à chacun ce qu'il a le droit de voir. Les droits restent donc à un seul endroit, et aucune donnée de santé ne part dans un flux diffusé à tous. La notification ne donne ni le nom du jeune, ni le soin.

## 2. Le domaine

`domain/infirmary/care-record.ts` :

| Règle                                                                                       | Fonction           |
| ------------------------------------------------------------------------------------------- | ------------------ |
| Ce qui s'est passé et les soins sont obligatoires, pas d'heure dans le futur                | `createCareRecord` |
| Un médicament est refusé sans PAI valide et ordonnance                                      | `createCareRecord` |
| Coup à la tête, saignement persistant ou état léthargique : SAMU et famille à appeler       | `pendingCalls`     |
| SAMU appelé ou pompiers intervenus : famille à prévenir                                     | `pendingCalls`     |
| La direction voit tout ; l'équipe voit les dernières 24 heures et les soins qu'elle a notés | `canView`          |

Un signe d'alerte **n'empêche jamais** d'enregistrer, même sans appel : on trace d'abord, et la case reste rouge tant que l'appel n'est pas noté.

## 3. Un carnet qui ne se réécrit pas

Il n'y a aucune route pour modifier ou supprimer un soin. On **ajoute** un suivi (`care_follow_ups`) : SAMU appelé, pompiers intervenus, famille prévenue, note ou correction. Chaque suivi est daté et signé. Les « Oui / Non » du tableau se déduisent des suivis : rien n'est stocké deux fois.

## 4. La base

Migration `011-infirmary` :

- `care_records` : le soin, lié au jeune ;
- `care_follow_ups` : les suivis ;
- `infirmary_info` : une seule ligne (clé primaire booléenne toujours vraie) pour le responsable, l'adjoint et la trousse de secours ;
- le type de notification `infirmary`.

Si un jeune est supprimé, ses soins le sont aussi (`ON DELETE CASCADE`).

## 5. Le front

- `use-infirmary.ts` : garde le carnet et le recharge sur `infirmary:changed`, ainsi qu'à la reconnexion du flux SSE (`notifications:snapshot` est envoyé à chaque ouverture).
- `CareTable` : un vrai tableau sur ordinateur, des cartes empilées sur téléphone, avec le même HTML.
- `CareFilters` : nom ou prénom (sans tenir compte des accents), jour, type.
- `guides.ts` : le contenu des fiches réflexes. Pour en ajouter une, ajouter un objet à `GUIDES`.

## 6. Données de santé

- Arrêté du 20 février 2003 : un registre précise les soins donnés aux mineurs, et le directeur veille à sa confidentialité. D'où la visibilité limitée de l'équipe.
- Réponses de l'API en `Cache-Control: no-store`.
- Un bandeau rappelle que la version de test n'accepte que des données fictives.

**Avant de vraies données**, il reste à traiter : comptes personnels à la place des comptes de test, durée de conservation, journal des consultations, chiffrement, information des familles et cadre d'hébergement (HDS à vérifier).

## 7. Tests

- **Unitaires** : `care-record.test.ts` (refus, appels à faire, droits), `infirmary.test.ts` (notification sans donnée de santé, accès après 24 heures, informations réservées à la direction).
- **e2e**, `e2e/tests/infirmary.spec.ts` : signe d'alerte vu en direct par la direction, médicament refusé sans PAI, droits et filtre, fiche réflexe.

## Reproduire

1. Écrire `care-record.ts` et ses tests, sans base ni HTTP.
2. Définir le port `InfirmaryRepository`, puis les cas d'usage avec le faux dépôt en mémoire.
3. Ajouter la migration et `PgInfirmaryRepository`.
4. Ajouter les routes, puis brancher le tout dans `main.ts`.
5. Ajouter `infirmary.changed` au bus et au relais SSE.
6. Construire la page et le hook.
