# Hosting the API on Railway

A private test server: the API and its database on [Railway](https://railway.com), in an EU region. Payments stay on the fake provider, and the timetable feed's licence is still unconfirmed, so keep the address to yourself until the "Before launch" steps in `project-scope.md` §10 are done.

## What runs where

| Piece | On Railway | Notes |
|---|---|---|
| API | A service built from `apps/api/Dockerfile` | Settings in `apps/api/railway.json`. Migrations run when it starts |
| Database | The **PostGIS** template | Railway's standard PostgreSQL has no PostGIS, which our first migration turns on |
| Place search | Not yet: the public Photon server | Fair use only; fine for testing |
| Journey planning | Not yet | Until OpenTripPlanner runs there too, journeys and schedules answer with an error |
| Email | Not yet | Without `LOOPI_SMTP_ADDR` the API logs "Email not sent" instead (password reset, receipts) |

## Set it up

You need a Railway account with a payment method; the API and database together are a few dollars a month at this size.

1. **New project:** in Railway, create an empty project and pick an EU region in its settings.
2. **Database:** add a service from the template marketplace: search for **PostGIS** and deploy it. Railway gives it a volume, so the data survives restarts.
3. **API:** add a service from this GitHub repository. In its settings:
   - **Config file** (Config-as-code): `/apps/api/railway.json`. Leave the root directory as the repository root: the Dockerfile needs the workspace files.
   - **Networking:** generate a public domain. The API listens on the `PORT` Railway gives it.
4. **Variables** on the API service (replace `PostGIS` with the database service's name if it differs):

   | Variable | Value |
   |---|---|
   | `LOOPI_DATABASE_URL` | `${{PostGIS.DATABASE_URL}}` (the private network, no egress cost) |
   | `LOOPI_AUTH_SECRET` | The output of `openssl rand -hex 32` |
   | `LOOPI_TICKET_SIGNING_KEY` | The output of `openssl rand -base64 32 \| tr '+/' '-_' \| tr -d '='` |
   | `LOOPI_TRUSTED_PROXIES` | `1`, so rate limits count each rider's own address, not Railway's proxy |
   | `LOOPI_API_DOCS` | `on` while you test (Swagger UI at `/docs`), `off` once anyone else has the address |

   Generate the two secrets on your own machine and paste them only into Railway. Never put them in the repository or in chat. Without them the API still starts, but signs with random keys, so every restart signs riders out and invalidates tickets.
5. **Deploy.** Railway builds the image (a few minutes the first time), runs the migrations and waits for `/v1/health` to answer before switching over. Pushes to the branch it watches deploy again, but only when `apps/api/`, `package.json` or `pnpm-lock.yaml` change.

## Check it

```bash
curl https://<your-domain>/v1/health
```

It answers `{"status":"ok"}` once the API reaches the database. The docs are at `https://<your-domain>/docs`.

## Point the app at it

Set `EXPO_PUBLIC_LOOPI_API_URL=https://<your-domain>` in `.env` and restart `pnpm dev`. The address is left as it is (only home-network addresses and `lan` are rewritten), and the phone no longer needs to be on your Wi-Fi to reach the API. Set it back to `lan` to use the API on your Mac again.

## Build the image yourself

```bash
docker build -f apps/api/Dockerfile -t loopi-api .
docker run --rm -p 8080:8080 -e LOOPI_DATABASE_URL=postgres://… loopi-api
```

## Not covered yet

- OpenTripPlanner on Railway: an image that fetches Varna's feed and streets and builds the graph (about 5 seconds for Varna), as a private service the API reaches at `http://<name>.railway.internal:8080`.
- Our own Photon with Bulgaria's places, instead of the public server.
- An SMTP provider for real email.
- Database backups beyond what the volume gives.
