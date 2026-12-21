# apps/mobile — MemeX app (Android first)

Expo SDK 58 + Expo Router + TypeScript (strict) + TanStack Query + FlashList.
Screens never call `fetch` directly — they use feature hooks in `src/features/*/hooks.ts`.
Shared Zod schemas (error shape, `/v1/health`) come from `@memex/shared` (`packages/shared`).

## Run it on your Android phone (Expo Go)

```bash
# from the repo root, once
npm install

# point the app at your laptop (same Wi-Fi as the phone)
cd apps/mobile
cp .env.example .env          # set EXPO_PUBLIC_API_URL=http://<laptop LAN IP>:3000/v1
npx expo start                # scan the QR code with Expo Go
```

Find your LAN IP with `ipconfig` (the Wi-Fi adapter's IPv4 address). Windows Firewall must
allow inbound TCP 3000 on private networks, or the phone can't reach the API.
After changing `.env`, restart `npx expo start` (values are read at bundle time).

Expo Go is enough until a brick adds a native module it doesn't ship (MMKV, Skia, …);
then switch to a development build (`npx expo run:android` or `eas build --profile development`).

## Layout

```
app/                     routes (Expo Router): (tabs), (auth), meme/[id], upload
src/lib/                 apiClient, theme tokens, fonts, format helpers
src/features/<name>/     api.ts (calls apiClient) → hooks.ts (TanStack Query) → components/
```

Imports use `@/src/...` (`@/*` maps to this folder). UI uses only tokens from `src/lib/theme.ts`.

## Adding packages

Use `npx expo install <package>` from this folder so versions match the SDK
(and ask first — see the repo's CLAUDE.md).

## What works today

- Route skeleton: `(auth)/sign-in`, tabs (Market, Portfolio, Leaders, Profile), `meme/[id]`, `upload`.
- Market feed renders **mock data** through the real hook (`useMemes`); swap `api.ts` to the backend later.
- A small line under the Market header shows `/v1/health` from the API (`useHealth`, every 30 s).
- Theme tokens and fonts match the design prototype (Bricolage Grotesque + Inter, tabular numbers).
- `apiClient`: base URL, bearer token from SecureStore, `{ error: { code, message } }` parsed with the shared schema.
