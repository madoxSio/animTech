# Étape 12 : jeunes, fiche complète, inscription plus rapide, réglementation

## Objectif

- Trouver un jeune par son nom et voir sa fiche et son planning.
- Remplir une fiche d'inscription complète, avec les vaccins en pièce jointe.
- Inscrire un jeune à une activité en deux gestes, en voyant les refus avant d'essayer.
- Lire l'essentiel de la réglementation, avec les textes officiels.

## 1. Ce qui circule

Tout passe en **HTTP** : ce sont des lectures et des formulaires, personne n'attend un changement en direct. L'inscription elle-même reste en **WebSocket** (`enrollment:add`), comme à l'étape 4.

| Route                                     | Qui       | Rôle                                                         |
| ----------------------------------------- | --------- | ------------------------------------------------------------ |
| `GET /api/children/files`                 | tous      | liste : âge, activités à venir, pièces manquantes            |
| `GET /api/children/:id`                   | tous      | fiche et planning, allégés pour un animateur                 |
| `POST /api/children`, `PUT …/:id`         | direction | créer, modifier une fiche                                    |
| `POST …/:id/documents?kind=vaccines`      | direction | ajouter une pièce jointe                                     |
| `GET`, `DELETE …/:id/documents/:document` | direction | ouvrir, supprimer une pièce jointe                           |
| `GET /api/activities/:id/candidates`      | tous      | chaque jeune avec le refus que donnerait le serveur, ou rien |

## 2. Voir le refus avant d'essayer

La règle de l'étape 4 a été extraite de `Activity.enroll()` dans une méthode qui ne modifie rien :

```ts
refusalFor(child, childSchedule): EnrollmentRefusal | null
```

- `enroll()` l'appelle, puis inscrit : la règle n'existe qu'à **un seul endroit**.
- `ListCandidates` l'appelle pour chaque jeune : l'écran affiche « Déjà sur « Sortie accrobranche » » avant le clic.

Ce n'est qu'une **indication**. Entre l'affichage et le clic, un collègue peut prendre la dernière place. Le serveur revérifie donc tout, sous verrou, au moment de l'inscription. C'est pour cela que le bouton reste cliquable.

Le hook `use-candidates.ts` recharge la liste à chaque nouvelle `version` des inscrits, donc aussi quand c'est un collègue qui inscrit.

## 3. La recherche

`apps/web/src/lib/search.ts` : `normalize()` retire les accents, la casse et les tirets ; `matchesName()` exige que **chaque mot** tapé soit dans « prénom nom ». « petit maelys » trouve « Maëlys Petit ».

Le filtre tourne dans le navigateur : réponse immédiate même avec un mauvais réseau. Pour plusieurs milliers de jeunes, il faudrait chercher côté serveur.

## 4. La fiche

Les champs suivent la fiche d'inscription 2026-2027 de l'Ifac pour Aulnay-sous-Bois (enfant, deux responsables, personnes autorisées, photos, pièces à fournir). La partie santé reprend les rubriques de fiches sanitaires d'autres structures Ifac, car celle d'Aulnay est une image scannée.

- **Table `child_records`** (migration 012) : la fiche est un document JSON (`jsonb`), toujours lu et écrit en entier. Les champs qui servent aux règles (nom, date de naissance) restent des colonnes de `children`.
- **Table `child_documents`** : le fichier est en base, pas dans S3. Supprimer un jeune supprime ses documents dans la même transaction (`ON DELETE CASCADE`), sans fichier oublié ailleurs.
- **Type réel** : `createDocument()` lit les premiers octets (`%PDF-`, signature PNG…). Renommer un fichier en `.pdf` ne suffit pas.
- **Envoi** : le fichier part tel quel en `application/octet-stream`, 3 Mo maximum. Son nom est dans un en-tête, pas dans l'adresse, car les adresses sont écrites dans les logs.

## 5. Qui voit quoi

| Donnée                                       | Animateur | Direction |
| -------------------------------------------- | --------- | --------- |
| Santé, téléphones, personnes autorisées      | oui       | oui       |
| Adresse, email, lieu de naissance, assurance | non       | oui       |
| Pièces jointes (dont vaccins)                | non       | oui       |
| Créer, modifier                              | non       | oui       |

Le tri est fait **sur le serveur** (`withoutAdministrativeData`, et `FORBIDDEN` dans les cas d'usage). Masquer côté écran ne protégerait rien.

Ces données sont des données de santé de mineurs. Tant que le site est un site de test avec des comptes connus, **toutes les fiches et pièces jointes doivent être fictives**. Avant de vraies données, il faut au moins : des comptes personnels, un hébergement conforme, une durée de conservation et un journal des accès.

## 6. La réglementation

Le contenu est dans `features/regulations/content.ts`, avec la date de vérification et les liens vers les textes. Pour mettre à jour : relire les textes, corriger le contenu, changer `CHECKED_ON`.

Les taux affichés et les constantes de `domain/activity/supervision.ts` doivent rester cohérents : l'application applique 1 pour 8 et 1 pour 12, les taux les plus stricts.

## 7. Tests

- **Unitaires** : `child-record.test.ts` (validation, pièces manquantes, version allégée, type réel des fichiers), `list-candidates.test.ts`.
- **e2e** : `children.spec.ts` (recherche, filtres, création, vaccins, droits, réglementation) et deux cas de recherche dans `enrollment.spec.ts`.

## Reproduire

1. Domaine : `child-record.ts`, `child-document.ts`, puis `refusalFor()` dans `activity.ts`.
2. Port `child-file-repository.ts`, puis les cas d'usage.
3. Migrations 009 et 012, puis `pg-child-file-repository.ts`.
4. Types partagés `packages/shared/src/child.ts`, puis routes `child.routes.ts`.
5. Front : `features/children`, `CandidatePicker`, `features/regulations`, et les deux entrées dans `AppNav`.
