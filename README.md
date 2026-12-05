# Loopi

*Hop on. Loop in.*

A public transport tickets and journey app for Varna, Bulgaria, built with Flutter and Go.

> **Demo project.** Fares are invented, payments are simulated and tickets are not valid on real vehicles. Loopi is not affiliated with any transport operator.

## Status

Project setup. The API has a health check and the app shows a placeholder screen. See [implementation-plan.md](implementation-plan.md).

## Requirements

- Flutter (current stable)
- Go 1.27.4 (see `.go-version`)
- Docker
- Xcode for iOS; Android Studio and the Android SDK for Android

## Run

```bash
make up
```

```bash
make api
```

```bash
make app
```

The API answers at <http://127.0.0.1:8080/v1/health>. Mailpit's inbox is at <http://127.0.0.1:8025> (nothing sends email yet).

## Check

```bash
make test
```

```bash
make lint
```

## Documents

- [Project scope](project-scope.md)
- [Implementation plan](implementation-plan.md)
- [Tech stack](tech-stack.md)
