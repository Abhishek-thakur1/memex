# MemeX

A meme stock market game: post memes, trade them with free virtual coins, climb the leaderboard.
Android first (Expo / React Native), backend in TypeScript.

```
apps/
  api/      Fastify API + BullMQ worker (one package, two entry points)
  mobile/   Expo app (add the starter here)
docker-compose.yml   Postgres 16 + Redis 7 (+ API, worker, Caddy with --profile prod)
Caddyfile            Automatic HTTPS in production
```

## Brick 0 — run it on your laptop (about 15 min)

Needs Node 24 and Docker Desktop.

```bash
# 1. Databases
docker compose up -d                  # Postgres + Redis, bound to localhost only

# 2. API
cd apps/api
cp .env.example .env
npm install
npm run dev                           # http://localhost:3000/v1/health

# 3. Worker (second terminal)
npm run dev:worker                    # prints "[worker] ready", then a heartbeat every minute
```

**Done when:** `curl localhost:3000/v1/health` returns
`{"status":"ok","db":"ok","redis":"ok",...}`, then open
`http://<your-laptop-LAN-IP>:3000/v1/health` in your phone's browser on the same Wi-Fi.

If it says `"degraded"`, a database isn't up: run `docker compose ps`.

## Then

- Push to a new **private** GitHub repo called `memex` (CI runs typecheck + build on every push).
- Deploy to EC2: see [DEPLOY.md](DEPLOY.md).

## Conventions

- Every response error is `{ "error": { "code", "message" } }`.
- Coins and prices are `NUMERIC` in Postgres and stay strings in JS: maths happens in SQL.
- Slow work (AI, push, timed jobs) goes to the worker, never inside a request.
- Never log tokens, one-time codes or emails.
