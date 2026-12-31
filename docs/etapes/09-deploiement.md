# Étape 9 : le déploiement (Azure, GHCR, HTTPS, photos sur S3)

## Objectif (+1 point de bonus)

Mettre le site en ligne en **HTTPS**, avec un **CI/CD** : chaque merge sur `main` avec une CI verte part en production tout seul.

```
merge sur main
   │
   ▼
CI (ci.yml) : format, lint, types, tests, Docker, e2e ── rouge ? on s'arrête là
   │ verte
   ▼
Deploy (deploy.yml)
   1. construit les images api et web ──► ghcr.io/madoxsio/animtech-api:<commit>
   2. SSH sur la VM : docker compose pull && up -d
   3. vérifie https://<domaine>/api/health
   │
   ▼
VM Azure (Ubuntu) ── Traefik :443 (certificat Let's Encrypt)
                       ├── /api, /api/socket.io, /api/events ──► api
                       └── le reste ──────────────────────────► web
                     + Postgres, Redis, SeaweedFS (S3) : jamais exposés sur Internet
```

## 1. Les concepts

### Construire une fois, déployer la même image

- La CI construit l'image **une seule fois** et lui donne le numéro du commit (`animtech-api:3f2a9c1b7d4e`).
- Le serveur ne compile rien : il **tire** cette image. Ce qui tourne en production est exactement ce qui a été testé.
- Revenir en arrière = relancer le déploiement d'un ancien commit (onglet Actions → Deploy → Run workflow).

### Le registry : GHCR

Un registry est un « GitHub pour les images Docker ». On utilise **GitHub Container Registry** :

- gratuit, relié au repo ;
- la CI s'y connecte avec le `GITHUB_TOKEN` fourni par GitHub : **aucun mot de passe à créer** ;
- la VM s'y connecte avec ce même jeton, le temps du `pull`, puis se déconnecte.

### HTTPS avec Let's Encrypt

- Traefik écoute sur 80 et 443. Tout ce qui arrive en HTTP est **redirigé** en HTTPS.
- Au premier démarrage, Traefik demande un certificat à Let's Encrypt. Let's Encrypt vérifie qu'on contrôle bien le domaine en appelant `http://<domaine>/.well-known/acme-challenge/…` (le **challenge HTTP**). Le certificat est stocké dans le volume `letsencrypt` et renouvelé tout seul.
- Le WebSocket passe alors en **`wss://`** et le SSE en HTTPS, sans rien changer au code : le front utilise la même origine.
- `COOKIE_SECURE=true` : le cookie de session n'est envoyé que sur une connexion chiffrée.
- En-têtes de sécurité ajoutés par Traefik : HSTS (le navigateur refuse ensuite le HTTP), `nosniff`, interdiction d'afficher le site dans une iframe.

### Les photos sur S3

Avant, les octets des photos étaient dans Postgres. À la longue, la base grossit et les sauvegardes ralentissent. On a donc sorti le stockage derrière un **port** :

```ts
// application/ports/image-storage.ts
export interface ImageStorage {
  put(key: string, image: StoredImage): Promise<void>;
  get(key: string): Promise<StoredImage | null>;
}
```

- `S3ImageStorage` (infrastructure/storage) parle le protocole **S3** avec le SDK AWS. En local et sur la VM, le service S3 est **SeaweedFS**, un serveur open source compatible S3, dans le compose (`storage`).
- `PgImageStorage` garde l'ancienne façon (table `stored_images`) pour lancer l'API sans Docker.
- `main.ts` choisit l'un ou l'autre avec `IMAGE_STORAGE`. Les cas d'usage `SendImage` et `GetMessageImage` ne savent pas lequel est branché.
- Passer plus tard sur AWS S3, Scaleway ou Cloudflare R2 : changer `S3_ENDPOINT` et les clés. **Aucune ligne de code.**
- Les photos restent servies par `GET /api/messages/:id/image` : l'API vérifie la session et l'exclusion avant de lire le stockage. Le S3 n'est jamais exposé.

> Pourquoi pas MinIO ? C'était le choix habituel, mais ses images Docker officielles ne sont plus publiées. SeaweedFS est maintenu et se lance en une commande.

### Les secrets

| Secret                                       | Où il vit                                       |
| -------------------------------------------- | ----------------------------------------------- |
| Mots de passe Postgres, `JWT_SECRET`, clé S3 | **uniquement** dans `~/animtech/.env` sur la VM |
| Clé SSH privée de déploiement                | secret GitHub `VM_SSH_KEY`                      |
| Jeton du registry                            | `GITHUB_TOKEN`, créé par GitHub à chaque run    |

Le `.env` est généré sur la VM par `deploy/init-server.sh` avec `openssl rand` : il ne passe jamais par GitHub ni par le repo.

## 2. Les fichiers

```
deploy/
├── docker-compose.prod.yml   images GHCR au lieu de build, ports 80/443, rien d'autre d'exposé
├── traefik/traefik.yml       entrées web (redirige) et websecure, résolveur Let's Encrypt
├── traefik/dynamic.yml       routes Host(`{{ env "DOMAIN" }}`) + en-têtes de sécurité
└── init-server.sh            installe Docker et crée le .env avec des secrets aléatoires
.github/workflows/deploy.yml  images → GHCR, puis SSH → pull → up → vérification
```

## 3. Guide pas à pas

### Étape A : la VM Azure

1. [Portail Azure](https://portal.azure.com) → **Machines virtuelles** → **Créer**.
2. Image **Ubuntu Server 24.04 LTS**, taille **B2s**, authentification **clé SSH**, utilisateur `azureuser`. Télécharge la clé `.pem`.
3. Ports entrants : **22 (SSH), 80 (HTTP), 443 (HTTPS)**.
4. Une fois créée : **Réseau → adresse IP publique → Configuration → Statique**.

### Étape B : DuckDNS

Sur [duckdns.org](https://www.duckdns.org), crée un sous-domaine et mets l'IP de la VM. Test depuis ton PC :

```bash
nslookup <sous-domaine>.duckdns.org   # doit répondre l'IP de la VM
```

### Étape C : préparer la VM (une seule fois)

```bash
chmod 600 ~/Downloads/<ta-cle>.pem
ssh -i ~/Downloads/<ta-cle>.pem azureuser@<IP>

# sur la VM :
curl -fsSL https://raw.githubusercontent.com/madoxSio/animTech/main/deploy/init-server.sh -o init-server.sh
chmod +x init-server.sh
./init-server.sh <sous-domaine>.duckdns.org   # installe Docker ; se déconnecter / reconnecter
./init-server.sh <sous-domaine>.duckdns.org   # crée ~/animtech/.env
```

### Étape D : une clé SSH réservée au déploiement

Sur la VM, on crée une clé dédiée à GitHub Actions. Si un jour elle fuit, on la supprime sans toucher à ta clé perso.

```bash
ssh-keygen -t ed25519 -N '' -C github-deploy -f ~/.ssh/github_deploy
cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys
cat ~/.ssh/github_deploy        # la clé PRIVÉE, à copier dans GitHub puis à supprimer :
rm ~/.ssh/github_deploy
```

### Étape E : GitHub

Repo → **Settings → Environments → New environment** `production`, puis dedans :

| Type                     | Nom          | Valeur                                         |
| ------------------------ | ------------ | ---------------------------------------------- |
| **Environment secret**   | `VM_SSH_KEY` | la clé privée de l'étape D (toutes les lignes) |
| **Environment variable** | `VM_HOST`    | l'IP de la VM                                  |
| **Environment variable** | `VM_USER`    | `azureuser`                                    |
| **Environment variable** | `DOMAIN`     | `<sous-domaine>.duckdns.org`                   |

Option conseillée : dans l'environnement, coche **Required reviewers** et mets-toi. Chaque déploiement attendra alors ton clic « Approve ».

### Étape F : le premier déploiement

Onglet **Actions → Deploy → Run workflow** sur `main`. Ensuite, chaque merge sur `main` déclenchera le déploiement tout seul.

Vérifications :

```bash
curl https://<sous-domaine>.duckdns.org/api/health
ssh azureuser@<IP> 'cd animtech && docker compose -f docker-compose.prod.yml ps'
```

Dans le navigateur : cadenas présent, connexion avec `lea@animtech.test`, et dans les outils de développement → Réseau → WS, la connexion est en `wss://`.

### En cas de souci

| Symptôme                                | Piste                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `ssh: connect … timed out` dans Actions | port 22 fermé dans Azure, ou mauvaise IP dans `VM_HOST`                                    |
| Certificat invalide                     | DuckDNS ne pointe pas vers la VM, ou le port 80 est fermé (le challenge passe par lui)     |
| `denied` au `docker compose pull`       | le job n'a pas la permission `packages: read` ou le nom de l'image n'est pas en minuscules |
| Le site répond mais pas le chat         | voir `docker compose -f docker-compose.prod.yml logs api traefik`                          |

Logs à distance : `ssh azureuser@<IP> 'cd animtech && docker compose -f docker-compose.prod.yml logs -f --tail 100'`.

## 4. Testé

- 78 tests unitaires (dont l'image disparue du stockage).
- Les 30 tests e2e passent avec les photos sur S3 : la photo est bien dans le bucket, la table Postgres reste vide.
- Le compose de production a été lancé en local avec un faux domaine : redirection 301 vers HTTPS, `/api/health` en HTTPS, cookie `Secure`, en-tête HSTS, et les tests du navigateur (chat en `wss://`, SSE, photos) passent.
- `actionlint` valide les deux workflows.

## Pour la soutenance

> « Chaque merge sur main passe la CI, puis l'image testée est poussée sur GHCR et tirée par la VM : on ne compile jamais sur le serveur. Traefik obtient le certificat Let's Encrypt, donc HTTPS et WSS. Les photos sont sur un stockage S3 derrière un port : changer de fournisseur, c'est changer une URL. Les secrets de prod ne quittent jamais la VM. »
