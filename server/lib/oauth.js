import { loadTokens, saveTokens } from './tokenStore.js';

const TOKEN_ENDPOINT = 'https://www.googleapis.com/oauth2/v4/token';
const SCOPE = 'https://www.googleapis.com/auth/sdm.service';

function env(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export function getAuthUrl() {
  const params = new URLSearchParams({
    redirect_uri: env('REDIRECT_URI'),
    access_type: 'offline',
    prompt: 'consent',
    client_id: env('OAUTH_CLIENT_ID'),
    response_type: 'code',
    scope: SCOPE,
  });
  // SDM-specific partner connections URL (not the generic Google OAuth URL).
  return `https://nestservices.google.com/partnerconnections/${env('DEVICE_ACCESS_PROJECT_ID')}/auth?${params}`;
}

export async function exchangeCode(code) {
  const body = new URLSearchParams({
    client_id: env('OAUTH_CLIENT_ID'),
    client_secret: env('OAUTH_CLIENT_SECRET'),
    code,
    grant_type: 'authorization_code',
    redirect_uri: env('REDIRECT_URI'),
  });
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  const tokens = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + data.expires_in * 1000,
  };
  saveTokens(tokens);
  return tokens;
}

async function refresh(refreshToken) {
  const body = new URLSearchParams({
    client_id: env('OAUTH_CLIENT_ID'),
    client_secret: env('OAUTH_CLIENT_SECRET'),
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) throw new Error(`Token refresh failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  const tokens = {
    access_token: data.access_token,
    refresh_token: refreshToken,
    expires_at: Date.now() + data.expires_in * 1000,
  };
  saveTokens(tokens);
  return tokens;
}

export async function getAccessToken() {
  const tokens = loadTokens();
  if (!tokens?.refresh_token) throw new Error('Not authenticated. Visit /api/auth/login first.');
  if (tokens.access_token && tokens.expires_at > Date.now() + 60_000) {
    return tokens.access_token;
  }
  const refreshed = await refresh(tokens.refresh_token);
  return refreshed.access_token;
}
