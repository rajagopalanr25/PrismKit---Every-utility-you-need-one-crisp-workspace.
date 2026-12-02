import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';
import { optionalAuth, requireAuth, signToken } from './auth.js';
import { CATEGORIES, TOOLS } from './catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(optionalAuth);

// --- Health & Stats ---
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'prismkit-api', timestamp: new Date().toISOString() });
});

app.get('/api/stats', (_req, res) => {
  const rows = db.prepare('SELECT slug, runs FROM tool_stats').all();
  const runMap = new Map(rows.map((r) => [r.slug, r.runs]));
  const totalRuns = TOOLS.reduce((sum, t) => sum + t.baseRuns + (runMap.get(t.slug) || 0), 0);
  const totalUsers = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  const totalShares = db.prepare('SELECT COUNT(*) AS cnt FROM shares').get().cnt;
  res.json({
    totalTools: TOOLS.length,
    totalCategories: CATEGORIES.length,
    totalRuns,
    totalUsers,
    totalShares,
  });
});

// --- Catalog ---
app.get('/api/tools', (req, res) => {
  const { category, q, ext } = req.query;
  const rows = db.prepare('SELECT slug, runs FROM tool_stats').all();
  const runMap = new Map(rows.map((r) => [r.slug, r.runs]));

  let list = TOOLS.map((t) => ({
    ...t,
    runs: t.baseRuns + (runMap.get(t.slug) || 0),
  }));

  if (category && category !== 'all') {
    list = list.filter((t) => t.category === String(category));
  }
  if (ext) {
    const cleanExt = String(ext).toLowerCase().replace(/^\./, '');
    list = list.filter((t) => t.accepts.includes(cleanExt) || t.accepts.includes('*'));
  }
  if (q) {
    const term = String(q).toLowerCase().trim();
    list = list.filter(
      (t) =>
        t.name.toLowerCase().includes(term) ||
        t.description.toLowerCase().includes(term) ||
        t.tags.some((tag) => tag.includes(term))
    );
  }

  res.json({ categories: CATEGORIES, tools: list });
});

app.post('/api/tools/:slug/track', (req, res) => {
  const { slug } = req.params;
  const tool = TOOLS.find((t) => t.slug === slug);
  if (!tool) return res.status(404).json({ error: 'Tool not found' });

  db.prepare(`
    INSERT INTO tool_stats (slug, runs, last_used_at)
    VALUES (?, 1, datetime('now'))
    ON CONFLICT(slug) DO UPDATE SET runs = runs + 1, last_used_at = datetime('now')
  `).run(slug);

  const summary = typeof req.body?.summary === 'string' ? req.body.summary.slice(0, 140) : null;
  db.prepare('INSERT INTO history (owner_key, tool_slug, summary) VALUES (?, ?, ?)').run(
    req.ownerKey,
    slug,
    summary
  );

  res.json({ ok: true });
});

// --- Auth ---
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const hash = await bcrypt.hash(String(password), 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(String(name).trim(), normalizedEmail, hash);

  const user = { id: Number(result.lastInsertRowid), name: String(name).trim(), email: normalizedEmail };
  const token = signToken(user);
  res.status(201).json({ user, token });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const row = db.prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?').get(normalizedEmail);
  if (!row) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const ok = await bcrypt.compare(String(password), row.password_hash);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const user = { id: row.id, name: row.name, email: row.email };
  const token = signToken(user);
  res.json({ user, token });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// --- Favorites (works for both guest client ID and logged-in user) ---
app.get('/api/favorites', (req, res) => {
  const rows = db
    .prepare('SELECT tool_slug, created_at FROM favorites WHERE owner_key = ? ORDER BY created_at DESC')
    .all(req.ownerKey);
  res.json({ favorites: rows.map((r) => r.tool_slug) });
});

app.post('/api/favorites/:slug', (req, res) => {
  const { slug } = req.params;
  if (!TOOLS.some((t) => t.slug === slug)) return res.status(404).json({ error: 'Tool not found' });
  db.prepare('INSERT OR IGNORE INTO favorites (owner_key, tool_slug) VALUES (?, ?)').run(req.ownerKey, slug);
  res.json({ ok: true });
});

app.delete('/api/favorites/:slug', (req, res) => {
  const { slug } = req.params;
  db.prepare('DELETE FROM favorites WHERE owner_key = ? AND tool_slug = ?').run(req.ownerKey, slug);
  res.json({ ok: true });
});

// --- Saved Presets ---
app.get('/api/presets', (req, res) => {
  const { toolSlug } = req.query;
  const rows = toolSlug
    ? db
        .prepare('SELECT id, tool_slug, title, config_json, created_at FROM presets WHERE owner_key = ? AND tool_slug = ? ORDER BY id DESC')
        .all(req.ownerKey, String(toolSlug))
    : db
        .prepare('SELECT id, tool_slug, title, config_json, created_at FROM presets WHERE owner_key = ? ORDER BY id DESC')
        .all(req.ownerKey);
  res.json({
    presets: rows.map((r) => ({
      id: r.id,
      toolSlug: r.tool_slug,
      title: r.title,
      config: JSON.parse(r.config_json),
      createdAt: r.created_at,
    })),
  });
});

app.post('/api/presets', (req, res) => {
  const { toolSlug, title, config } = req.body || {};
  if (!toolSlug || !title || config === undefined) {
    return res.status(400).json({ error: 'toolSlug, title, and config are required.' });
  }
  const result = db
    .prepare('INSERT INTO presets (owner_key, tool_slug, title, config_json) VALUES (?, ?, ?, ?)')
    .run(req.ownerKey, String(toolSlug), String(title).slice(0, 80), JSON.stringify(config));
  res.status(201).json({
    preset: { id: Number(result.lastInsertRowid), toolSlug, title, config },
  });
});

app.delete('/api/presets/:id', (req, res) => {
  db.prepare('DELETE FROM presets WHERE id = ? AND owner_key = ?').run(Number(req.params.id), req.ownerKey);
  res.json({ ok: true });
});

// --- History ---
app.get('/api/history', (req, res) => {
  const rows = db
    .prepare('SELECT id, tool_slug, summary, created_at FROM history WHERE owner_key = ? ORDER BY id DESC LIMIT 20')
    .all(req.ownerKey);
  res.json({ history: rows });
});

app.delete('/api/history', (req, res) => {
  db.prepare('DELETE FROM history WHERE owner_key = ?').run(req.ownerKey);
  res.json({ ok: true });
});

// --- Shareable Snippets ---
app.post('/api/shares', (req, res) => {
  const { toolSlug, title, content, language } = req.body || {};
  if (!content || String(content).length > 200000) {
    return res.status(400).json({ error: 'Content is required (max 200KB).' });
  }
  const id = crypto.randomBytes(5).toString('hex');
  db.prepare(
    "INSERT INTO shares (id, tool_slug, title, content, language, expires_at) VALUES (?, ?, ?, ?, ?, datetime('now', '+7 days'))"
  ).run(id, String(toolSlug || 'text'), String(title || 'Shared Snippet').slice(0, 100), String(content), String(language || 'text'));
  res.status(201).json({ id });
});

app.get('/api/shares/:id', (req, res) => {
  const row = db
    .prepare('SELECT id, tool_slug, title, content, language, created_at, expires_at FROM shares WHERE id = ?')
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Shared snippet not found or expired.' });
  res.json({ share: row });
});

// --- Tool Requests Board ---
app.get('/api/requests', (_req, res) => {
  const rows = db.prepare('SELECT * FROM tool_requests ORDER BY upvotes DESC, id DESC').all();
  res.json({ requests: rows });
});

app.post('/api/requests', (req, res) => {
  const { title, category, description } = req.body || {};
  if (!title || !category || !description) {
    return res.status(400).json({ error: 'Title, category, and description are required.' });
  }
  const result = db
    .prepare('INSERT INTO tool_requests (title, category, description) VALUES (?, ?, ?)')
    .run(String(title).slice(0, 80), String(category), String(description).slice(0, 300));
  const created = db.prepare('SELECT * FROM tool_requests WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ request: created });
});

app.post('/api/requests/:id/upvote', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('UPDATE tool_requests SET upvotes = upvotes + 1 WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Request not found' });
  const updated = db.prepare('SELECT * FROM tool_requests WHERE id = ?').get(id);
  res.json({ request: updated });
});

// --- Optional Static Frontend Serving ---
const distPath = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`PrismKit backend running on http://localhost:${PORT}`);
});
