# Étape 8 : l'interface avec shadcn/ui

## Objectif

Rendre l'appli **sobre, pro et facile à prendre en main**, dans l'esprit d'une messagerie, sans rien changer au temps réel. La démo vaut 3 points : une interface claire aide le jury à _voir_ ce qui se passe en direct.

| Capture                                                            | Ce qu'on voit                                       |
| ------------------------------------------------------------------ | --------------------------------------------------- |
| [Salon (ordi, clair)](../captures/desktop-light-salon.png)         | bulles, « en train d'écrire », panneau inscriptions |
| [Tableau de bord (sombre)](../captures/desktop-dark-dashboard.png) | chiffres clés et jauges en direct                   |
| [Activités (mobile)](../captures/mobile-light-activites.png)       | cartes, barre d'onglets en bas                      |
| [Messages (mobile, sombre)](../captures/mobile-dark-messages.png)  | conversation privée                                 |
| [Connexion](../captures/desktop-light-login.png)                   | logo animTech                                       |

## 1. Tailwind et shadcn/ui : qui fait quoi

- **Tailwind CSS v4** : des classes utilitaires (`flex`, `rounded-2xl`, `bg-primary`…) écrites directement dans le JSX. Plus de gros fichier CSS à maintenir.
- **shadcn/ui** n'est **pas une bibliothèque installée** : c'est un générateur. `npx shadcn add button` **copie** le code du composant dans `src/components/ui/button.tsx`. Le code nous appartient, on peut le modifier.
- Sous le capot, les composants interactifs (menu, popover, onglets) utilisent **Radix UI**, qui gère le clavier, le focus et l'accessibilité.

Fichiers de configuration :

- `apps/web/components.json` : où shadcn range les composants (`@/components/ui`) et la fonction utilitaire `cn` (`@/lib/utils`).
- `apps/web/postcss.config.mjs` : branche Tailwind dans le build de Next.js.

Pour ajouter un composant plus tard :

```bash
cd apps/web && npx shadcn@latest add dialog
```

## 2. Le thème : des variables CSS

`src/styles/globals.css` définit les couleurs une seule fois, en variables. Tous les composants les utilisent.

```css
:root {
  --primary: oklch(0.52 0.1 190); /* le vert-bleu animTech */
  --radius: 0.75rem;
}
.dark {
  --primary: oklch(0.72 0.11 188);
}
```

- `oklch` : un format de couleur où la luminosité est fiable, ce qui garde un bon contraste en clair comme en sombre.
- J'ai ajouté `--success` et `--warning` (places restantes, bandeau « Connexion perdue »).
- Changer la couleur de marque = changer **une ligne**.

### Le thème sombre sans flash

`components/layout/theme.ts` contient un petit script injecté dans le `<head>` (`app/layout.tsx`). Il s'exécute **avant** l'affichage : il lit le choix enregistré (ou celui du système) et pose la classe `dark` sur `<html>`. Sans lui, la page s'afficherait en clair une fraction de seconde.

## 3. La coque de l'appli

```
┌──────────────┬──────────────────────────────── 🔔  (S) ┐
│ animTech     │                                          │
│ ▸ Activités  │            contenu de la page            │
│   Messages ③ │                                          │
│   Actus      │                                          │
│   Tableau…   │                                          │
└──────────────┴──────────────────────────────────────────┘
Sur mobile : logo en haut, les 4 onglets en bas (comme une messagerie).
```

- `AppShell` (components/layout) dessine la structure. Il reçoit la navigation et les actions en **props** (`nav`, `actions`) : il ne connaît aucune fonctionnalité.
- `MainNav` affiche une liste d'onglets, en barre latérale sur ordi et en barre du bas sur mobile (une seule liste, deux mises en page via `md:`).
- `features/navigation/AppNav` construit cette liste : il sait que « Messages » a un badge de non-lus et que « Tableau de bord » est réservé à la direction.
- `UserMenu` : avatar, « Changer de thème », « Déconnexion ».
- `Logo` : le pictogramme (bulle de discussion) et le mot **anim**_Tech_. Il sert aussi d'icône d'onglet (`app/icon.svg`).

### Le garde-fou

Une règle ESLint interdit à `components/` et `lib/` d'importer `features/` :

```js
{
  files: ['apps/web/src/components/**', 'apps/web/src/lib/**'],
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['@/features/*'] }] }] },
}
```

C'est le même principe que la clean architecture côté API : les briques génériques ne dépendent jamais du métier.

## 4. Le salon façon messagerie

- `components/chat/ChatBubble.tsx` : mes messages à droite, en couleur ; ceux des autres à gauche, sur fond carte. Le prénom n'est affiché qu'au premier message d'une série.
- `components/chat/ChatScroller.tsx` : la liste défile toute seule vers le bas à chaque nouveau message.
- Sur ordi, la page est en 2 colonnes : le chat à gauche, **Inscriptions**, **En ligne** et **Exclus** à droite. Sur mobile, tout s'empile.
- Le formulaire : bouton photo, champ arrondi, bouton d'envoi rond.

Les hooks temps réel (`use-room`, `use-typing`, `use-enrollment`…) **n'ont pas changé** : on a seulement remplacé ce qu'ils affichent. C'est l'intérêt d'avoir séparé `hooks/` et `components/`.

## 5. Le reste

- **Activités** : une carte par activité avec statut (Ouverte, Complet, Close), date, jauge de remplissage et nombre d'animateurs.
- **Notifications** : la cloche ouvre une liste (Popover). L'ouvrir marque tout comme lu.
- **Exclure** : un Popover demande le motif et une confirmation.
- **Tableau de bord** : 4 chiffres clés, un tableau avec une jauge par activité, la liste des connectés.
- **Messages privés** : liste de contacts avec avatar et pastille de non-lus, puis la conversation en bulles.

## 6. L'icône sur l'écran d'accueil

- **iPhone** : Safari ne sait pas utiliser un SVG comme icône de raccourci. Il lui faut un PNG carré et opaque : `app/apple-icon.png`. Next.js ajoute tout seul la balise `<link rel="apple-touch-icon">`.
- **Android** : Chrome lit `app/manifest.ts` (servi sur `/manifest.webmanifest`) et prend les PNG de `public/icons/`. La version `maskable` a plus de marge, car Android peut la découper en rond.
- **Le piège** : le téléphone peut demander ces fichiers **sans cookie de session**. `proxy.ts` les renvoyait vers `/login`, et le téléphone recevait une page au lieu d'une image. Ils sont maintenant exclus du `matcher`.
- Un raccourci garde l'icône du jour de sa création : après un changement, il faut le supprimer puis le recréer.

## 7. Tests

- Les 30 tests e2e passent sans changement de logique : ils cherchent les éléments par **rôle et libellé** (`getByRole('button', { name: 'Envoyer' })`), pas par classe CSS. Changer le design ne casse donc pas les tests.
- Seul changement : la déconnexion passe maintenant par le menu « Mon compte ».

## Pour la soutenance

> « On a utilisé shadcn/ui : les composants sont copiés dans le projet, donc on les maîtrise, et ils reposent sur Radix pour l'accessibilité. Le thème tient en variables CSS, clair et sombre. Les hooks temps réel sont séparés de l'affichage, ce qui nous a permis de refaire toute l'interface sans toucher au temps réel. »
