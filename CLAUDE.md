# MemeX — notes for Claude Code

MemeX is a meme stock market game. Users post memes, each meme trades like a stock using free
virtual coins along a bonding curve, and a leaderboard ranks the best traders. It's Abhishek's
portfolio project for a job switch: Android first (Google Play), iOS later. Solo developer,
about 2 hours on weekday evenings, so prefer finished over fancy.

## Hard rules (never break these)

- **Coins are virtual and worthless.** No buying coins, no selling, withdrawing or transferring them
  for value, no cash, crypto or gift-card prizes tied to coins or rank (India's online gaming act).
- **No random coin rewards** (spin wheels, mystery boxes) and no guilt or fake-urgency notifications.
- **Price comes only from the bonding curve**: `price(s) = 10 × (1 + s/1000)`,
  `cost(s, n) = 10 × (n + (2sn + n²)/2000)`. Likes and activity affect ranking, never price.
- **Coins are whole numbers of 1/1000 coin** (10.00 coins is `10_000`), `bigint` in Postgres and
  integers in JS, so every sum is exact. Never floats for coins. The server decides every amount; the
  app uses the same curve (`packages/shared/src/curve.ts`) only to preview, and only
  `apps/mobile/src/lib/format.ts` rounds to two decimals.
- **Trades are one transaction** with `SELECT … FOR UPDATE` on the meme, then the user, plus an
  idempotency key. Balance can never go negative.
- **AI moderation fails closed**: nothing is listed without passing the check.
- **Secrets never go in the app or the repo.** AI calls happen only on the server.
- **Data stays in India** (AWS ap-south-1 Mumbai).
- Never log tokens, one-time codes or emails.

## Stack

- `apps/api`: Node 24, TypeScript (strict), Fastify 5, Zod 4, Postgres 16 (`pg`), Redis 7
  (`ioredis`), BullMQ. One package, two entry points: `src/server.ts` (API) and `src/worker.ts`.
- `apps/mobile`: Expo (latest SDK), Expo Router, TanStack Query, FlashList, Reanimated, Skia,
  expo-secure-store, MMKV. Screens never call `fetch` directly; they use hooks in
  `src/features/*/hooks.ts`.
- Hosting: one EC2 instance in Mumbai, Docker Compose, Caddy for HTTPS (see `DEPLOY.md`).
- Live prices over SSE (not WebSockets). Images go straight to S3 with presigned URLs.

## Commands

```bash
docker compose --profile dev up -d    # Postgres, Redis, Mailpit (emails: http://localhost:8025)
cd apps/api && npm run dev            # API on :3000, health at /v1/health
cd apps/api && npm run dev:worker     # background worker
cd apps/api && npm run seed           # adds the 30 starter memes; safe to run again
cd apps/api && npm test               # needs Postgres + Redis; uses its own test database
cd apps/api && npm run typecheck      # must pass before every commit
docker compose --profile prod up -d --build   # production (on the server)
```

## Conventions

- API errors are always `{ "error": { "code", "message" } }` with the right HTTP status.
- Every route validates input and output with Zod. Parameterised SQL only.
- Everything is under `/v1`. JWT required unless the route says public.
- Slow work (AI, push, timed jobs) goes to the worker as a BullMQ job, never inside a request.
- Mobile UI uses only design tokens from `src/theme/` (no raw colours or sizes). The design
  system and screens live in the MemeX design prototype: dark ink `#0B0B0F`, accent `#9B87FF`,
  gain `#34D399`, loss `#F87171`, Bricolage Grotesque for display, Inter with tabular numbers.

## Build order ("bricks")

0. Skeleton: Docker, health check, deploy (done)
1. Auth: email OTP via SES, JWT (15 min) + rotating refresh token (30 days), onboarding (done)
2. Market: memes table, seed data, feed + detail on real data (done)
3. Trading: curve maths, safe trade transaction + tests, portfolio, leaderboard (done)
4. Live prices over SSE ← **next**
5. Upload + AI moderation, report/block, account deletion, legal pages → closed test opens
6. Push, daily bonus, streak (with freeze), quests
7. Swipe feed, follows, activity, profile (after launch)
8. AI portfolio roast, Sentry, CI, store listing

## How to work with me

- For anything bigger than a small fix: **show a plan first and wait for my OK.**
- **Ask before adding any new dependency.**
- Small commits, one idea each, with clear messages. Run typecheck before committing.
- After each task, tell me what changed and exactly what to test on my phone.
- Android first: nothing that needs iOS-only APIs.
- If something in this file conflicts with what I ask, point it out instead of silently picking one.
