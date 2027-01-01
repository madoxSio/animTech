# Étape 13 : données de démo en production

## Objectif

Donner à une directrice un centre déjà vivant à tester : plannings chargés, fiches remplies, carnet de soins, échanges. Sans effacer les essais déjà faits en production.

## 1. Pourquoi pas les fixtures

`loadFixtures` **vide la base** avant de la remplir, et ne se lance seule que sur une base vide. En production, la base a déjà des données. Les données de démo suivent donc une autre règle : **ajouter, jamais modifier ni supprimer**.

```
démarrage de l'API (DEMO_DATA=true)
   │ BEGIN
   │ INSERT INTO applied_datasets ('demo-2027-01') ON CONFLICT DO NOTHING
   │      ├─ 0 ligne : déjà fait, on s'arrête
   │      └─ 1 ligne : on ajoute tout
   │ COMMIT        (une erreur → ROLLBACK, base inchangée, l'API démarre quand même)
```

La clé primaire de `applied_datasets` sert aussi de verrou : si deux API démarrent ensemble, la seconde attend la première, puis voit que c'est fait.

## 2. Ce qui est ajouté

| Domaine    | Contenu                                                                                                    |
| ---------- | ---------------------------------------------------------------------------------------------------------- |
| Équipe     | Mehdi, Chloé et Awa, en plus de Léa, Karim et Inès. Mot de passe aléatoire : personne ne s'y connecte      |
| Jeunes     | 24 de plus (45 en tout), 42 fiches remplies, 3 vides à compléter, pièces jointes PDF « spécimen »          |
| Plannings  | 28 sur 5 semaines, 13 ou 14 créneaux chacun : validés, à valider, à modifier avec un motif, brouillons     |
| Activités  | 17 sur 3 semaines, dont des complètes et une close, avec les messages du salon                             |
| Infirmerie | informations générales et 20 passages, dont un avec la famille encore à prévenir                           |
| Échanges   | messages privés, annonces et notifications qui racontent l'envoi, le renvoi et la validation des plannings |

Si une donnée existe déjà (un planning pour la même semaine, une fiche, les informations de l'infirmerie), elle est gardée telle quelle.

## 3. Arborescence

```
apps/api/src/infrastructure/demo/
├── timeline.ts        toutes les dates, calculées à partir du jour du chargement (heure de Paris)
├── people.ts          équipe, jeunes, fiches
├── plannings.ts       programmes des 6 animateurs et état de chaque planning
├── activities.ts      activités et messages des salons
├── infirmary.ts       informations générales et carnet
├── exchanges.ts       annonces et messages privés
├── pdf.ts             pièces jointes « spécimen »
├── build-plans.ts     rejoue préparer → envoyer → valider avec le domaine
├── load-demo.ts       insère le tout dans une transaction
└── demo-data.test.ts
```

## 4. Le domaine garde la main

Les données passent par les mêmes fonctions que l'application : `ActivityPlan.submit()`, `Activity.enroll()`, `createCareRecord()`, `registerChild()`. Un taux d'encadrement dépassé ou un médicament sans PAI serait refusé ici aussi.

## 5. Tout est fictif

- Téléphones dans les tranches que l'Arcep réserve à la fiction (`06 39 98`, `01 99 00`).
- Adresses mail en `.test`, établissements marqués « fictif », pièces jointes marquées « SPÉCIMEN ».
- Le registre papier d'un centre a servi de modèle de forme ; aucun nom ni lieu n'en vient.

## 6. Tests

`demo-data.test.ts` construit les données pour trois dates différentes et vérifie : règles du domaine, aucune salle réservée deux fois, aucune date dans le futur.

## Reproduire

1. Créer la table `applied_datasets` (migration `013`).
2. Écrire les données comme des fonctions de la date du jour.
3. Les faire passer par le domaine, puis insérer dans une seule transaction.
4. Pour un nouveau jeu de données, changer le nom `DEMO_DATASET` : il s'ajoutera une fois.
