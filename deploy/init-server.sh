#!/usr/bin/env bash
# À lancer une seule fois sur la VM : ./init-server.sh animtech.duckdns.org
set -euo pipefail

DOMAIN="$(printf '%s' "${1:?usage : ./init-server.sh <domaine>}" | tr '[:upper:]' '[:lower:]')"
DOMAIN="${DOMAIN%.}"

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
  echo "Docker installé. Déconnecte-toi puis reconnecte-toi, et relance ce script."
  exit 0
fi

mkdir -p ~/animtech
cd ~/animtech

if [ -f .env ]; then
  echo ".env existe déjà, on n'y touche pas."
else
  secret() { openssl rand -hex 32; }
  umask 077
  cat > .env <<ENV
DOMAIN=$DOMAIN
POSTGRES_PASSWORD=$(secret)
JWT_SECRET=$(secret)
S3_SECRET_ACCESS_KEY=$(secret)
ENV
  echo ".env créé avec des secrets aléatoires (lisible par toi seul)."
fi
