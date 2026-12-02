import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'prismkit.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tool_stats (
    slug TEXT PRIMARY KEY,
    runs INTEGER NOT NULL DEFAULT 0,
    last_used_at TEXT
  );

  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_key TEXT NOT NULL,
    tool_slug TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(owner_key, tool_slug)
  );

  CREATE TABLE IF NOT EXISTS presets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_key TEXT NOT NULL,
    tool_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    config_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_key TEXT NOT NULL,
    tool_slug TEXT NOT NULL,
    summary TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shares (
    id TEXT PRIMARY KEY,
    tool_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    language TEXT DEFAULT 'text',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT
  );

  CREATE TABLE IF NOT EXISTS tool_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    upvotes INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'Planned',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Seed initial tool requests if empty
const requestCount = db.prepare('SELECT COUNT(*) AS cnt FROM tool_requests').get();
if (requestCount.cnt === 0) {
  const insertReq = db.prepare(
    'INSERT INTO tool_requests (title, category, description, upvotes, status) VALUES (?, ?, ?, ?, ?)'
  );
  insertReq.run('SVG Path Optimizer & Minifier', 'Design', 'Strip redundant metadata and round path decimals right in the browser.', 24, 'In Progress');
  insertReq.run('Audio Waveform Trimmer', 'Media', 'Trim MP3/WAV clips visually using Web Audio API without uploading.', 19, 'Planned');
  insertReq.run('YAML ↔ JSON ↔ TOML Converter', 'Data', 'Instant multi-format config converter with schema validation.', 31, 'Shipped');
}
