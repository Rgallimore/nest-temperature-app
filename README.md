# Nest Thermostat Setpoint Control

A small local web app to set the target temperature on a Google Nest thermostat. Backend proxies all calls to Google's Smart Device Management (SDM) API so OAuth tokens stay on the server.

## One-time Google setup

1. **Google Cloud project** — Create one at https://console.cloud.google.com (or reuse). Enable the **Smart Device Management API**.
2. **Device Access registration** — Go to https://console.nest.google.com/device-access, accept the terms, and pay the one-time $5 USD fee. Save the Project ID (UUID).
3. **OAuth consent screen** — In Cloud Console: APIs & Services → OAuth consent screen. User type: External. Add scope `https://www.googleapis.com/auth/sdm.service`. Add your own Google account as a test user.
4. **OAuth Client ID** — APIs & Services → Credentials → Create Credentials → OAuth Client ID → Web application.
   - Authorized redirect URI: `http://localhost:3000/api/auth/callback`
   - Save the Client ID and Client Secret.
5. **Configure** — Copy `server/.env.example` to `server/.env` and fill in the five values.

## Run

```
npm install
npm run dev
```

Open http://localhost:3000, click **Connect Nest**, complete the Google consent flow, and grant access to your thermostat. The refresh token is persisted to `server/tokens.json` so subsequent runs skip the consent flow.

## Production build

```
npm run build
npm start
```

Express serves the built React app from `client/dist` on port 3000.

## Files

- `server/index.js` — Express entry; mounts routes and serves the static client in prod.
- `server/lib/sdm.js` — Thin wrapper around `smartdevicemanagement.googleapis.com/v1`.
- `server/lib/oauth.js` — Auth-URL builder, code-exchange, access-token refresh.
- `server/lib/tokenStore.js` — Persists `{ access_token, refresh_token, expires_at }` to `tokens.json`.
- `client/src/App.jsx` — Auth gate.
- `client/src/components/Thermostat.jsx` — Current temp + setpoint controls.
