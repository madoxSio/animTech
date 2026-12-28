.DEFAULT_GOAL := help
.PHONY: help env install up down restart logs ps seed reset dev-api dev-web db-shell test lint format typecheck ci e2e clean

COMPOSE := docker compose

help: ## Affiche les commandes disponibles
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

env: ## Crée le .env à partir de .env.example s'il n'existe pas
	@test -f .env || (cp .env.example .env && echo ".env créé")

install: env ## Installe les dépendances npm
	npm ci

up: env ## Construit et lance tout le projet (http://localhost:8080)
	$(COMPOSE) up --build -d --wait

down: ## Arrête les conteneurs (garde les données)
	$(COMPOSE) down

restart: down up ## Redémarre tout le projet

logs: ## Suit les logs (ex. make logs s=api)
	$(COMPOSE) logs -f $(s)

ps: ## État des conteneurs
	$(COMPOSE) ps

seed: ## Recharge les fixtures et les comptes de test
	$(COMPOSE) exec api node dist/seed.js

reset: ## Supprime les données puis relance avec des fixtures neuves
	$(COMPOSE) down -v
	$(MAKE) up

dev-api: env ## Lance la base et Redis, puis l'API en mode dev
	$(COMPOSE) up -d --wait db redis
	npm run dev:api

dev-web: env ## Lance le front Next.js en mode dev (http://localhost:3001)
	set -a && . ./.env && set +a && npm run dev:web

db-shell: ## Ouvre psql dans la base
	$(COMPOSE) exec db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

test: ## Tests unitaires
	npm test

lint: ## Lint
	npm run lint

format: ## Formate le code
	npm run format

typecheck: ## Vérification TypeScript
	npm run typecheck

ci: ## Tout ce que vérifie la CI (format, lint, types, tests)
	npm run ci

e2e: ## Tests de bout en bout sur le projet lancé (make up avant)
	npm run e2e

clean: ## Supprime les builds et node_modules
	rm -rf apps/*/dist apps/web/.next node_modules apps/*/node_modules packages/*/node_modules e2e/node_modules
