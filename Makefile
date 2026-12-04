FLUTTER ?= flutter
COMPOSE := docker compose -f deploy/docker-compose.yml $(if $(wildcard .env),--env-file .env)

.DEFAULT_GOAL := help
.PHONY: help up down dev api app test test-api test-app lint fmt

help: ## Show this list
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-10s %s\n", $$1, $$2}'

up: ## Start PostgreSQL and Mailpit
	$(COMPOSE) up -d --wait

down: ## Stop local services
	$(COMPOSE) down

dev: ## Run the API and the app on iOS and Android together
	./scripts/dev.sh

api: ## Run the Go API
	cd backend && go run ./cmd/api

app: ## Run the Flutter app
	cd apps/mobile && $(FLUTTER) run

test: test-api test-app ## Run all tests

test-api:
	cd backend && go test ./...

test-app:
	cd apps/mobile && $(FLUTTER) test

lint: ## Analyse both sides
	cd backend && go vet ./... && golangci-lint run ./...
	cd apps/mobile && $(FLUTTER) analyze

fmt: ## Format both sides
	cd backend && gofmt -w .
	cd apps/mobile && dart format lib test
