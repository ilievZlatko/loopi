COMPOSE := docker compose -f deploy/docker-compose.yml $(if $(wildcard .env),--env-file .env)
# Commands that need the settings in .env.
WITH_ENV := set -a; [ -f .env ] && . ./.env; set +a;

.DEFAULT_GOAL := help
.PHONY: help install up down db-reset dev api app ios android generate migration test test-api test-app lint fmt

help: ## Show this list
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-10s %s\n", $$1, $$2}'

install: ## Install dependencies (pnpm)
	pnpm install

up: ## Start PostgreSQL and Mailpit
	$(COMPOSE) up -d --wait

down: ## Stop local services
	$(COMPOSE) down

db-reset: ## Delete the local database and start it empty (asks first)
	@read -p "Delete all local Loopi data? [y/N] " answer; [ "$$answer" = y ]
	$(COMPOSE) down -v
	$(COMPOSE) up -d --wait

dev: ## Run the API and the Expo dev server together
	./scripts/dev.sh

api: ## Run the NestJS API (needs `make up`)
	$(WITH_ENV) cd apps/api && pnpm exec nest start --watch

app: ## Start the Expo dev server
	$(WITH_ENV) cd apps/mobile && pnpm exec expo start --dev-client

ios: ## Build and open the app on the iOS simulator
	$(WITH_ENV) cd apps/mobile && pnpm exec expo run:ios

android: ## Build and open the app on the Android emulator
	$(WITH_ENV) cd apps/mobile && pnpm exec expo run:android

generate: ## Regenerate openapi.json and the app's API types after an API change
	pnpm generate

migration: ## Write a migration from the Drizzle schema: make migration name=...
	cd apps/api && pnpm exec drizzle-kit generate --name $(name)

test: test-api test-app ## Run all tests

# Database tests run against the Docker PostgreSQL (`make up`), each in a
# throwaway database; without it they are skipped.
TEST_DATABASE_URL ?= postgres://loopi:loopi_local_dev@127.0.0.1:5432/loopi?sslmode=disable

test-api:
	cd apps/api && LOOPI_TEST_DATABASE_URL="$(TEST_DATABASE_URL)" pnpm test

test-app:
	cd apps/mobile && pnpm test

lint: ## ESLint, Prettier check and typecheck
	pnpm lint
	pnpm fmt:check

fmt: ## Format everything
	pnpm fmt
