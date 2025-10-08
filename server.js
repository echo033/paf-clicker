require('dotenv').config();
const express = require('express');
const session = require('express-session');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: true,
  cookie: {
    // in local dev we don't use https; ensure cookie is sent
    secure: false,
    sameSite: 'lax'
  }
}));

app.use(express.json());
app.use(express.static(path.join(__dirname)));

const DISCORD_OAUTH = 'https://discord.com/api/oauth2/authorize';
const DISCORD_TOKEN = 'https://discord.com/api/oauth2/token';
const DISCORD_ME = 'https://discord.com/api/users/@me';

app.get('/login', (req, res) => {
  console.log('[auth] /login requested');
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID,
    redirect_uri: process.env.DISCORD_REDIRECT_URI,
    response_type: 'code',
    scope: 'identify'
  }).toString();
  res.redirect(`${DISCORD_OAUTH}?${params}`);
});

app.get('/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send('No code');
  try {
    console.log('[auth] callback received code');
    const params = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.DISCORD_REDIRECT_URI
    });

    const tokenRes = await axios.post(DISCORD_TOKEN, params.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    const token = tokenRes.data.access_token;
    if (!token) {
      console.error('[auth] token response', tokenRes.data);
      return res.status(500).send('No access token received');
    }
    const me = await axios.get(DISCORD_ME, { headers: { Authorization: `Bearer ${token}` } });
    req.session.user = me.data;
    console.log('[auth] user logged in:', me.data.id, me.data.username);
    res.redirect('/');
  } catch (e) {
    console.error('[auth] callback error', e.response ? e.response.data : e.message || e);
    // in dev it's useful to see the full error
    const msg = e.response && e.response.data ? JSON.stringify(e.response.data) : (e.message || 'OAuth error');
    res.status(500).send('OAuth error: ' + msg);
  }
});

app.get('/api/me', (req, res) => {
  if (!req.session.user) {
    console.log('[auth] /api/me not logged');
    return res.json({ logged: false });
  }
  const user = req.session.user;
  const isAdmin = user.id === (process.env.ADMIN_DISCORD_ID || '');
  console.log('[auth] /api/me logged as', user.id, user.username, 'admin=', isAdmin);
  res.json({ logged: true, user: { id: user.id, username: user.username }, isAdmin });
});

// admin endpoint to grant pafs
app.post('/api/admin/grant', (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ error: 'not logged' });
  if (user.id !== (process.env.ADMIN_DISCORD_ID || '')) return res.status(403).json({ error: 'forbidden' });
  const amount = Number(req.body.amount) || 0;
  // Attach grant info to session (simple and safe for local use)
  req.session.lastGrant = { amount, at: Date.now() };
  res.json({ ok: true, amount });
});

app.get('/logout', (req, res) => {
  req.session.destroy(err => {
    // ignore err and redirect
    res.redirect('/');
  });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
