-- Máy Tính Tết — Turso (libSQL / SQLite) Schema
-- Run this SQL in your Turso dashboard SQL editor or via `turso db shell <db-name> < db/schema.sql`

PRAGMA foreign_keys = ON;

-- 1. Sessions table (one row per card game session / Tết table)
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  game_mode TEXT NOT NULL DEFAULT 'tienlen' CHECK (game_mode IN ('tienlen', 'xidach')),
  base_bet INTEGER NOT NULL DEFAULT 10000,
  dealer_id TEXT,
  tien_len_payouts TEXT NOT NULL, -- JSON: Record<number, number[]>
  tien_len_tables TEXT,           -- JSON: TienLenTable[]
  active_tien_len_table_id TEXT,  -- active Tiến Lên table id
  creator_id TEXT,                -- SHA-256 hash of creator's device/browser token
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Migration for existing databases created before creator_id was added:
-- ALTER TABLE sessions ADD COLUMN creator_id TEXT;

-- 2. Players table (composite PK allows reusing player IDs across cloned sessions)
CREATE TABLE IF NOT EXISTS players (
  session_id TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (session_id, id),
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

-- 3. Rounds table (stores Tiến Lên & Xì Dách rounds)
CREATE TABLE IF NOT EXISTS rounds (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('tienlen', 'xidach')),
  summary TEXT NOT NULL,
  deltas TEXT NOT NULL, -- JSON: Record<playerId, number> (exact VND)
  meta TEXT,            -- JSON: { baseBet?, dealerId?, ranks?, penalties? }
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

-- 4. Paid settlement transfers checklist
CREATE TABLE IF NOT EXISTS paid_transfers (
  session_id TEXT NOT NULL,
  transfer_id TEXT NOT NULL,
  paid_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, transfer_id),
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

-- Helpful indexes for fast session loading
CREATE INDEX IF NOT EXISTS idx_players_session ON players(session_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_rounds_session_time ON rounds(session_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_sessions_updated ON sessions(updated_at DESC);
