# Hosting the API on Railway

A private test server: the API and its database on [Railway](https://railway.com), in an EU region. Payments stay on the fake provider, and the timetable feed's licence is still unconfirmed, so keep the address to yourself until the "Before launch" steps in `project-scope.md` §10 are done.

## What runs where

| Piece | On Railway | Notes |
|---|---|---|
| API | A service built from `apps/api/Dockerfile` | Migrations run when it starts |
| Database | PostgreSQL **18** with PostGIS: the `postgis/postgis:18-3.6` image | Railway's standard PostgreSQL has no PostGIS, and PostgreSQL 17 lacks `uuidv7()`, which the migrations use |
| Place search | Not yet: the public Photon server | Fair use only; fine for testing |
| Journey planning | OpenTripPlanner built from `deploy/otp/Dockerfile`, private (no public domain) | The build fetches Varna's feed and streets and builds the graph into the image |
| Email | Not yet | Without `LOOPI_SMTP_ADDR` the API logs "Email not sent" instead (password reset, receipts) |

## Set it up

You need a Railway account with a payment method; the API and database together are a few dollars a month at this size. Railway collects changes in an **Apply changes** bar at the top of the canvas: click **Deploy** there after each step.

### 1. The database

1. Create an empty project.
2. **+ Add → Template**, search **PostGIS**, pick a template that runs the official `postgis/postgis` image and adds a volume, and deploy it. Templates are community-made; the image is what matters.
3. Open the service's **Settings → Source** and set the image to `postgis/postgis:18-3.6`, whatever version the template came with.
4. **Settings → Scale → Regions:** EU West (Amsterdam), 1 replica. A memory limit of about 1 GB is plenty for now.
5. Deploy, then check its **Deploy Logs** end with "database system is ready to accept connections".

If the logs say the data directory "was initialized by PostgreSQL version 17", the volume still holds files from an earlier image: click the volume → **Settings → Wipe volume**, then redeploy the database. Only do that while it holds nothing you need.

### 2. The API

**+ Add → GitHub Repository → this repository**, then on the new service:

| Where | Setting |
|---|---|
| Settings → Source | Branch `main`; root directory empty (the Dockerfile needs the workspace files) |
| Settings → Source | **Wait for CI** on, so a merge deploys only after GitHub Actions passes |
| Settings → Config-as-code | Railway config file: `/apps/api/railway.json` |
| Settings → Build | Watch paths: `/apps/api/**`, `/package.json`, `/pnpm-lock.yaml`, so app-only changes don't redeploy the API |
| Settings → Deploy | Healthcheck path: `/v1/health`, so a broken version never replaces a working one |
| Settings → Scale | EU West (Amsterdam), 1 replica |
| Settings → Networking | Generate a domain. The API listens on the `PORT` Railway gives it |

`railway.json` holds the build, watch path and health check settings, but Railway doesn't always pick it up from a subfolder: set them in the dashboard as well. If a build log says "Railpack failed", Railway ignored the Dockerfile; the `RAILWAY_DOCKERFILE_PATH` variable below fixes that.

**Variables** on the API service (the Raw Editor takes them all at once; replace `PostGIS` with the database service's name if it differs):

| Variable | Value |
|---|---|
| `RAILWAY_DOCKERFILE_PATH` | `apps/api/Dockerfile` |
| `LOOPI_DATABASE_URL` | `${{PostGIS.DATABASE_URL}}` (the private network, no egress cost) |
| `LOOPI_AUTH_SECRET` | The output of `openssl rand -hex 32` |
| `LOOPI_TICKET_SIGNING_KEY` | The output of `openssl rand -base64 32 \| tr '+/' '-_' \| tr -d '='` |
| `LOOPI_TRUSTED_PROXIES` | `1`, so rate limits count each rider's own address, not Railway's proxy |
| `LOOPI_API_DOCS` | `on` while you test (Swagger UI at `/docs`), `off` once anyone else has the address |
| `LOOPI_OTP_URL` | `http://${{otp.RAILWAY_PRIVATE_DOMAIN}}:8080/otp/gtfs/v1`, once step 3 is done (replace `otp` with that service's name) |

Generate the two secrets on your own machine and paste them only into Railway. Never put them in the repository or in chat. Without them the API still starts, but signs with random keys, so every restart signs riders out and invalidates tickets.

### 3. Journey planning (OpenTripPlanner)

Journeys, departures and line timetables come from OpenTripPlanner. Without it the API still runs, but those answer with an error.

**+ Add → GitHub Repository → this repository** again, rename the new service **otp** (its name is its private address, `otp.railway.internal`), then:

| Where | Setting |
|---|---|
| Settings → Source | Branch `main`, root directory empty, **Wait for CI** on |
| Settings → Config-as-code | Railway config file: `/deploy/otp/railway.json` |
| Settings → Build | Watch paths: `/deploy/otp/**`, `/scripts/fetch-data.sh`, `/scripts/feed-info.sh` |
| Settings → Deploy | Healthcheck path: `/otp/`, timeout 300 seconds |
| Settings → Scale | EU West (Amsterdam), 1 replica. It uses about 500 MB; a 2 GB memory limit leaves room |
| Settings → Networking | **No public domain**: only the API talks to it, over the private network |

**Variables** on the otp service:

| Variable | Value |
|---|---|
| `RAILWAY_DOCKERFILE_PATH` | `deploy/otp/Dockerfile` |
| `PORT` | `8080`, the port OpenTripPlanner listens on, for the health check |

The build downloads Varna's feed (about 2 MB) and Bulgaria's streets (about 180 MB), cuts the streets to Varna, and builds the graph: a few minutes. Once it's Online, set `LOOPI_OTP_URL` on the API (step 2's table) and deploy.

**A newer timetable:** the graph is built into the image, so a new feed needs a new build. Open the otp service's latest deployment → **⋮ → Redeploy**, which builds again and fetches the newest feed. (Restart reuses the old image.)

## Check it

```bash
curl https://<your-domain>/v1/health
```

It answers `{"status":"ok"}` once the API reaches the database; the docs are at `https://<your-domain>/docs`. Once OpenTripPlanner runs, `GET /v1/lines` lists Varna's lines.

"Deployment successful" only means the container started. If the address answers **502 "Application failed to respond"**, the API is crashing or restarting: open its **Deploy Logs**. The usual causes are the database (wrong version, not ready, a wrong `LOOPI_DATABASE_URL`) and a domain pointing at another port than the "API listening on" line shows. After fixing the database, **Redeploy** the API: Railway stops retrying a crashing service after a few attempts.

## How changes reach it

Merging into `main` deploys by itself: GitHub Actions runs CI, Railway waits for it (Wait for CI), then builds, runs the migrations and switches over once `/v1/health` answers. A failed CI run or health check leaves the running version in place. No deploy job in GitHub Actions is needed.

## Point the app at it

Set `EXPO_PUBLIC_LOOPI_API_URL=https://<your-domain>` in `.env` and restart `pnpm dev`. The address is left as it is (only home-network addresses and `lan` are rewritten), so the phone reaches the API from anywhere, though a development build still loads its JavaScript from your Mac. The hosted database starts empty: sign up again there. Set the value back to `lan` to use the API on your Mac.

## Build the images yourself

```bash
docker build -f apps/api/Dockerfile -t loopi-api .
docker run --rm -p 8080:8080 -e LOOPI_DATABASE_URL=postgres://… loopi-api
```

OpenTripPlanner, from the files `pnpm data` already put in `data/otp` (leave out `--build-context` to download them instead):

```bash
docker build -f deploy/otp/Dockerfile --build-context otpdata=data/otp -t loopi-otp .
docker run --rm -p 8190:8080 loopi-otp
```

## Not covered yet

- Our own Photon with Bulgaria's places, instead of the public server.
- An SMTP provider for real email.
- Database backups beyond what the volume gives.
