# mobile

Expo React Native app for Trip Planner.

## Setup

1. `cp .env.example .env` and fill in:
   - `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` — from Supabase Settings → API.
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` — Google OAuth **Web** client ID. Same one configured as the Google provider in Supabase Auth.
   - `EXPO_PUBLIC_API_URL` — URL the FastAPI parser is reachable at from the device. For Android emulator + host machine, use `http://10.0.2.2:8000`.
2. `npm install`
3. Build a dev client (Google sign-in does **not** work in Expo Go):
   - `npx expo run:android`, or
   - `npx expo run:ios`

## Type-check

```
npm run tsc
```
