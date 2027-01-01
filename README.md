# MemeX

A meme stock market game: post memes, trade them with free virtual coins, climb the leaderboard.
Android first (Expo / React Native), backend in TypeScript.

```
apps/
  api/      Fastify API + BullMQ worker (one package, two entry points)
  mobile/   Expo app (Expo Router), see apps/mobile/README.md
packages/
  shared/   The price curve and the Zod schemas, used by both sides
docker-compose.yml   Postgres 16 + Redis 7 (+ API, worker, Caddy with --profile prod)
Caddyfile            Automatic HTTPS in production
```

## Brick 0 — run it on your laptop (about 15 min)

Needs Node 24 and Docker Desktop.

```bash
# 1. Databases
docker compose --profile dev up -d    # Postgres, Redis, Mailpit, bound to localhost only

# 2. API (npm workspaces: install once from the repo root)
npm install
cd apps/api
cp .env.example .env                  # then fill in JWT_SECRET and OTP_PEPPER
npm run dev                           # http://localhost:3000/v1/health
npm run seed                          # adds the 30 starter memes; safe to run again

# 3. Worker (second terminal)
npm run dev:worker                    # prints "[worker] ready", then a heartbeat every minute
```

**Done when:** `curl localhost:3000/v1/health` returns
`{"status":"ok","db":"ok","redis":"ok",...}`, then open
`http://<your-laptop-LAN-IP>:3000/v1/health` in your phone's browser on the same Wi-Fi.

If it says `"degraded"`, a database isn't up: run `docker compose ps`.

**Port 5432 already taken** (another Postgres on your laptop)? Create a root `.env` with
`POSTGRES_PORT=5433` and use `localhost:5433` in `apps/api/.env`'s `DATABASE_URL`.
Old Docker Compose versions (before about v2.20) also need `POSTGRES_PASSWORD=memex_local` and
`DOMAIN=localhost` in that root `.env`, even without `--profile prod`.

Sign-in codes land in Mailpit at http://localhost:8025. `npm test` in `apps/api` needs Postgres and
Redis running; it uses its own database (`memex_test`), never your local data.

Before committing: `npm run typecheck`, `npm run lint` and `npm run format:check` from the root.

## Then

- The code is on GitHub at `Abhishek-thakur1/memex` (public). Never commit secrets: `.env`
  files are gitignored, and production secrets live only in the server's `.env` (CI: `api.yml` and `mobile.yml`, each runs only when its paths change).
- Deploy to EC2: see [DEPLOY.md](DEPLOY.md).

## Conventions

- Every response error is `{ "error": { "code", "message" } }`.
- Coins are whole numbers of 1/1000 coin (`bigint` in Postgres, integers in JS), so sums are exact.
  Only the app's `format.ts` rounds them to two decimals.
- Slow work (AI, push, timed jobs) goes to the worker, never inside a request.
- Never log tokens, one-time codes or emails.
