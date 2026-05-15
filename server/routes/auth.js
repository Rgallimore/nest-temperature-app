import { Router } from 'express';
import { getAuthUrl, exchangeCode } from '../lib/oauth.js';
import { hasRefreshToken } from '../lib/tokenStore.js';

const router = Router();

router.get('/login', (_req, res) => {
  res.redirect(getAuthUrl());
});

router.get('/callback', async (req, res) => {
  const { code, error } = req.query;
  if (error) return res.status(400).send(`OAuth error: ${error}`);
  if (!code) return res.status(400).send('Missing authorization code.');
  try {
    await exchangeCode(String(code));
    res.redirect('/');
  } catch (e) {
    console.error(e);
    res.status(500).send(`Token exchange failed: ${e.message}`);
  }
});

router.get('/status', (_req, res) => {
  res.json({ authenticated: hasRefreshToken() });
});

export default router;
