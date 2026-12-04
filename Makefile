FLUTTER ?= flutter
COMPOSE := docker compose -f deploy/docker-compose.yml $(if $(wildcard .env),--env-file .env)

.DEFAULT_GOAL := help
.PHONY: help up down dev api app generate test test-api test-app lint fmt

help: ## Show this list
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-10s %s\n", $$1, $$2}'

up: ## Start PostgreSQL and Mailpit
	$(COMPOSE) up -d --wait

down: ## Stop local services
	$(COMPOSE) down

dev: ## Run the API and the app on iOS and Android together
	./scripts/dev.sh

api: ## Run the Go API (needs `make up`)
	set -a; [ -f .env ] && . ./.env; set +a; cd backend && go run ./cmd/api

generate: ## Regenerate API types (oapi-codegen) and queries (sqlc)
	cd backend && go run github.com/oapi-codegen/oapi-codegen/v2/cmd/oapi-codegen@v2.9.0 -config api/oapi-codegen.yaml api/openapi.yaml
	cd backend && go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.31.1 generate

app: ## Run the Flutter app
	cd apps/mobile && $(FLUTTER) run

test: test-api test-app ## Run all tests

# Database tests run against the Docker PostgreSQL (`make up`), each in a
# throwaway database; without it they are skipped.
TEST_DATABASE_URL ?= postgres://loopi:loopi_local_dev@127.0.0.1:5432/loopi?sslmode=disable

test-api:
	cd backend && LOOPI_TEST_DATABASE_URL="$(TEST_DATABASE_URL)" go test ./...

test-app:
	cd apps/mobile && $(FLUTTER) test

lint: ## Analyse both sides
	cd backend && go vet ./... && golangci-lint run ./...
	cd apps/mobile && $(FLUTTER) analyze

fmt: ## Format both sides
	cd backend && gofmt -w .
	cd apps/mobile && dart format lib test
