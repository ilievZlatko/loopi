# Hosting on Railway

A private test server for the API and its database, and the website, on [Railway](https://railway.com), in an EU region. The website runs on its own: to host only that, go straight to step 4. The timetable feed's licence is still unconfirmed, so keep the API's address to yourself until the "Before launch" steps in `project-scope.md` §10 are done.

## What runs where

| Piece | On Railway | Notes |
|---|---|---|
| API | A service built from `apps/api/Dockerfile` | Migrations run when it starts |
| Database | PostgreSQL **18** with PostGIS: the `postgis/postgis:18-3.6` image | Railway's standard PostgreSQL has no PostGIS, and PostgreSQL 17 lacks `uuidv7()`, which the migrations use |
| Place search | Not yet: the public Photon server | Fair use only; fine for testing |
| Journey planning | OpenTripPlanner built from `deploy/otp/Dockerfile`, private (no public domain) | The build fetches the four cities' feeds and streets and builds the graph into the image |
| Website | A service built from `apps/site/Dockerfile` | Needs no variables from the other services, and doesn't call the API |
| Email | Not yet | Without `LOOPI_SMTP_ADDR` there are no password codes, and the app says so |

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
| Settings → Build | Three watch paths, **each added as its own entry**: `/apps/api/**`, then `/package.json`, then `/pnpm-lock.yaml`. Other changes don't redeploy the API |
| Settings → Deploy | Healthcheck path: `/v1/health`, so a broken version never replaces a working one |
| Settings → Scale | EU West (Amsterdam), 1 replica |
| Settings → Networking | Generate a domain. The API listens on the `PORT` Railway gives it |

Watch paths pasted as one line with commas count as a single path that matches nothing. Railway then skips every deploy with "No changes to watched files". To deploy a skipped commit: open the service, press **⌘K** → **Deploy latest commit** ("Redeploy" runs the old commit again).

`railway.json` holds the build, watch path and health check settings, but Railway doesn't always pick it up from a subfolder: set them in the dashboard as well. If a build log says "Railpack failed", Railway ignored the Dockerfile; the `RAILWAY_DOCKERFILE_PATH` variable below fixes that.

**Variables** on the API service (the Raw Editor takes them all at once; replace `PostGIS` with the database service's name if it differs):

| Variable | Value |
|---|---|
| `RAILWAY_DOCKERFILE_PATH` | `apps/api/Dockerfile` |
| `LOOPI_DATABASE_URL` | `${{PostGIS.DATABASE_URL}}` (the private network, no egress cost) |
| `LOOPI_AUTH_SECRET` | The output of `openssl rand -hex 32` |
| `LOOPI_TRUSTED_PROXIES` | `1`, so rate limits count each rider's own address, not Railway's proxy |
| `LOOPI_API_DOCS` | `on` while you test (Swagger UI at `/docs`), `off` once anyone else has the address |
| `LOOPI_OTP_URL` | `http://${{otp.RAILWAY_PRIVATE_DOMAIN}}:8080/otp/gtfs/v1`, once step 3 is done (replace `otp` with that service's name) |
| `LOOPI_FEED_TOKEN` | The output of `openssl rand -hex 32`, another one than the secret above. OpenTripPlanner shows it to read the live delays |
| `PORT` | `8080`, so OpenTripPlanner knows where to find the API |

Generate the secret on your own machine and paste it only into Railway. Never put it in the repository or in chat. Without it the API still starts, but signs with a random key, so every restart signs riders out.

### 3. Journey planning (OpenTripPlanner)

Journeys, departures and line timetables come from OpenTripPlanner. Without it the API still runs, but those answer with an error.

**+ Add → GitHub Repository → this repository** again, rename the new service **otp** (its name is its private address, `otp.railway.internal`), then:

| Where | Setting |
|---|---|
| Settings → Source | Branch `main`, root directory empty, **Wait for CI** on |
| Settings → Config-as-code | Railway config file: `/deploy/otp/railway.json` |
| Settings → Build | Watch paths, each as its own entry: `/deploy/otp/**`, `/scripts/feeds.sh`, `/scripts/fetch-data.sh`, `/scripts/feed-info.sh` |
| Settings → Deploy | Healthcheck path: `/otp/`, timeout 300 seconds |
| Settings → Scale | EU West (Amsterdam), 1 replica. It uses about 1.2 GB; set the memory limit to 2 GB |
| Settings → Networking | **No public domain**: only the API talks to it, over the private network |

**Variables** on the otp service:

| Variable | Value |
|---|---|
| `RAILWAY_DOCKERFILE_PATH` | `deploy/otp/Dockerfile` |
| `PORT` | `8080`, the port OpenTripPlanner listens on, for the health check |
| `LOOPI_API_URL` | `http://${{loopi.RAILWAY_PRIVATE_DOMAIN}}:8080` (replace `loopi` with the API service's name) |
| `LOOPI_FEED_TOKEN` | `${{loopi.LOOPI_FEED_TOKEN}}`, the same as on the API |

Without the last two it plans by the timetable only, and writes an error to its log every 15 seconds. The same happens while the API is down. This part hasn't been tried on Railway yet.

The build downloads the four cities' feeds (about 26 MB) and Bulgaria's streets (about 180 MB), cuts the streets to the cities, and builds the graph: a few minutes. Once it's Online, set `LOOPI_OTP_URL` on the API (step 2's table) and deploy.

**Newer timetables:** the graph is built into the image, so a new feed needs a new build, and Sofia's is new every night. The GitHub workflow **Timetables** asks Railway for that build at 01:50 UTC (03:50 in Bulgaria in winter, 04:50 in summer). It needs a token:

1. Railway → the project → **Settings → Tokens**: create one for the production environment. It can change everything in this project, so paste it only into GitHub.
2. GitHub → the repository → **Settings → Secrets and variables → Actions → New repository secret**: name `RAILWAY_TOKEN`, value the token.
3. **Actions → Timetables → Run workflow** tries it at once. It follows the build and ends green when the new timetables are in use.

Without the secret the workflow does nothing. When a build fails, for example because a city's feed is broken or its site is down, the version that runs stays, and GitHub emails you. GitHub turns the schedule off after 60 days without a commit; the alarms below notice that.

By hand: open the otp service's latest deployment → **⋮ → Redeploy**. (Restart reuses the old image.)

### 4. The website

**+ Add → GitHub Repository → this repository** again, rename the new service **site**, then:

| Where | Setting |
|---|---|
| Settings → Source | Branch `main`, root directory empty, **Wait for CI** on |
| Settings → Config-as-code | Railway config file: `/apps/site/railway.json` |
| Settings → Build | Watch paths, each as its own entry: `/apps/site/**`, `/package.json`, `/pnpm-lock.yaml` |
| Settings → Deploy | Healthcheck path: `/en` (`/` only redirects, and a health check needs a 200) |
| Settings → Scale | EU West (Amsterdam), 1 replica. It used about 200 MB in a local test; a memory limit of 512 MB is enough |
| Settings → Networking | Generate a domain once it's Online. The website listens on the `PORT` Railway gives it |

**Variables:** only `RAILWAY_DOCKERFILE_PATH` = `apps/site/Dockerfile`.

Anyone with the address can open it. It still shows "To decide" notes and a draft privacy text, and asks search engines to stay away (`robots` in `apps/site/src/app/[lang]/layout.tsx`). Before Apple gets the address, finish the open website tasks in `implementation-plan.md`, phase 7.

### 5. Alarms on your phone

The API watches its own data and says when a timetable gets old or ends, a live feed goes silent, or OpenTripPlanner doesn't answer (the list is in `tech-stack.md` §5.3). Without a place to send that to, it's only in the API's log.

[ntfy](https://ntfy.sh) shows them on a phone, without an account:

1. Make a name nobody can guess: `echo "loopi-$(openssl rand -hex 16)"`. Anyone who knows it can read the alarms and send false ones, so treat it as a password.
2. In the ntfy app: **+**, and subscribe to that name.
3. On the API service in Railway, set `LOOPI_ALARM_URL` to `https://ntfy.sh/<the name>`.

The messages are about timetables and feeds, never about riders. They don't tell when the API itself is down.

## Check it

```bash
curl https://<your-domain>/v1/health
```

It answers `{"status":"ok"}` once the API reaches the database; the docs are at `https://<your-domain>/docs`. Once OpenTripPlanner runs, `GET /v1/lines?city=varna` lists Varna's lines, and `GET /v1/cities` shows each city's timetable days.

The website: `https://<its-domain>/` opens in your browser's language, and `/en/support` and `/en/privacy` are the pages Apple asks for.

"Deployment successful" only means the container started. If the address answers **502 "Application failed to respond"**, the API is crashing or restarting: open its **Deploy Logs**. The usual causes are the database (wrong version, not ready, a wrong `LOOPI_DATABASE_URL`) and a domain pointing at another port than the "API listening on" line shows. After fixing the database, **Redeploy** the API: Railway stops retrying a crashing service after a few attempts.

## How changes reach it

Merging into `main` deploys by itself: GitHub Actions runs CI, Railway waits for it (Wait for CI), then builds and switches over once the health check answers. The API runs its migrations as it starts. A failed CI run or health check leaves the running version in place. No deploy job in GitHub Actions is needed.

## Build the images yourself

```bash
docker build -f apps/api/Dockerfile -t loopi-api .
docker run --rm -p 8080:8080 -e LOOPI_DATABASE_URL=postgres://… loopi-api
```

The website, at http://localhost:8080:

```bash
docker build -f apps/site/Dockerfile -t loopi-site .
docker run --rm -p 8080:8080 loopi-site
```

OpenTripPlanner, from the files `make data` already put in `data/otp` (leave out `--build-context` to download them instead):

```bash
docker build -f deploy/otp/Dockerfile --build-context otpdata=data/otp -t loopi-otp .
docker run --rm -p 8190:8080 loopi-otp
```

## Not covered yet

- Our own Photon with Bulgaria's places, instead of the public server.
- Real email. Until then nobody can set a new password on the hosted API: it answers `mail_unavailable`, and the app says that we can't send emails. Railway's smaller plans don't let SMTP out, so it needs a provider with an HTTPS API and a `Mailer` for it.
- Database backups beyond what the volume gives.
