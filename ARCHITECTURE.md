# Network Architecture

```mermaid
flowchart LR
    subgraph User["User Machine"]
        Browser["Browser<br/>(React SPA)"]
    end

    subgraph LocalHost["localhost (dev)"]
        Vite["Vite Dev Server<br/>:3000<br/>serves React + HMR"]
        Express["Express Server<br/>:4000<br/>server/index.js"]
        Tokens[("tokens.json<br/>refresh + access<br/>token cache")]
    end

    subgraph Google["Google Cloud"]
        OAuthConsent["nestservices.google.com<br/>/partnerconnections/:projectId/auth<br/>(consent screen)"]
        OAuthToken["oauth2.googleapis.com<br/>/oauth2/v4/token<br/>(code exchange + refresh)"]
        SDM["smartdevicemanagement<br/>.googleapis.com/v1<br/>(Device Access API)"]
    end

    Nest["Nest Thermostat<br/>(device)"]

    Browser -- "HTTP :3000<br/>app shell + assets" --> Vite
    Browser -- "fetch /api/*" --> Vite
    Vite -- "proxy /api → :4000" --> Express

    Express -- "GET /api/auth/login<br/>302 redirect" --> Browser
    Browser -- "follow redirect" --> OAuthConsent
    OAuthConsent -- "redirect to REDIRECT_URI<br/>?code=…" --> Browser
    Browser -- "GET /api/auth/callback" --> Express
    Express -- "POST code +<br/>client_id/secret" --> OAuthToken
    OAuthToken -- "access + refresh tokens" --> Express
    Express -- "read / write" --> Tokens

    Express -- "GET /devices<br/>POST :executeCommand<br/>Bearer access_token" --> SDM
    SDM -- "device state /<br/>command result" --> Express
    SDM <-. "Google Cloud ↔ device<br/>(out-of-band)" .-> Nest

    classDef ext fill:#fef3c7,stroke:#b45309;
    classDef local fill:#dbeafe,stroke:#1d4ed8;
    classDef store fill:#e9d5ff,stroke:#6d28d9;
    class OAuthConsent,OAuthToken,SDM,Nest ext;
    class Vite,Express local;
    class Tokens store;
```

## Notes

- **Two local processes in dev.** Vite on `:3000` serves the React client and proxies anything matching `/api` to Express on `:4000` ([client/vite.config.js](client/vite.config.js)). In production (`NODE_ENV=production`), Express also serves `client/dist` and Vite drops out ([server/index.js](server/index.js)).
- **Two distinct Google endpoints.** Consent goes through `nestservices.google.com/partnerconnections/...` (SDM-specific, not the generic Google OAuth screen). Token exchange and refresh use `oauth2/v4/token` ([server/lib/oauth.js](server/lib/oauth.js)).
- **The browser never sees Google directly for token exchange.** It only follows the consent redirect; the `code → tokens` swap happens server-side, so the OAuth client secret never leaves Express.
- **Tokens persist to disk** at `server/tokens.json` and survive restarts ([server/lib/tokenStore.js](server/lib/tokenStore.js)).
- **SDM ↔ Nest is out-of-band.** The server only ever talks to Google's SDM API; Google handles the link to the physical device.
