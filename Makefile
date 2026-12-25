# The front door for every language in this repository. Tests, checks and
# generated files run through moon (.moon/, moon.yml), which skips what hasn't
# changed. To run a task anyway: pnpm moon run api:test --force

MOON := pnpm exec moon

.DEFAULT_GOAL := help
.PHONY: help bootstrap dev site services stop ios test test-api test-ios check fmt generate migration data feed db-reset

help: ## List the commands
	@awk -F ':.*## ' '/^[a-z-]+:.*## / { printf "  make %-11s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

bootstrap: ## One-time setup; asks before downloads, skips what's done
	@scripts/bootstrap.sh

dev: ## Services and the API, which restarts on change
	@scripts/dev.sh

site: ## Only the website, at http://localhost:3000
	@pnpm --filter @loopi/site dev

ios: ## Open the iPhone app in Xcode; it talks to `make dev`
	@open apps/ios/Loopi.xcodeproj

services: ## Only the services: PostgreSQL and Mailpit
	@pnpm services

stop: ## Stop the services
	@pnpm services:stop

test: ## Tests of every app; skips what hasn't changed
	@$(MOON) run :test

test-api: ## API tests; the database ones need `make services`
	@$(MOON) run api:test

test-ios: ## Tests of the shared Swift code; no simulator needed
	@$(MOON) run ios:test

check: ## Linters, types and formatting
	@$(MOON) run :check

fmt: ## Format everything; Swift only on a Mac
	@pnpm fmt
	@if [ "$$(uname)" = Darwin ]; then scripts/swift-format.sh; fi

generate: ## Rewrite the API contract, and the Swift client and design files
	@$(MOON) run :generate

migration: ## Write a migration after a schema change: make migration name=add_x
	@test -n "$(name)" || { echo "Give it a name: make migration name=add_x"; exit 2; }
	@pnpm migration --name "$(name)"

data: ## Fetch the timetable and the street map
	@scripts/fetch-data.sh

feed: ## Look for a newer timetable and rebuild the routing graph
	@scripts/renew-feed.sh

db-reset: ## Delete the local database and start empty; asks first
	@scripts/db-reset.sh
