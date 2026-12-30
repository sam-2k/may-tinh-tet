-- Migration: 001_add_creator_id_to_sessions.sql
-- Adds creator_id (SHA-256 hash of creator's device/browser token) to sessions
-- so only the creator can update or delete a session.
--
-- Run via Turso CLI:
--   turso db shell <db-name> < db/migrations/001_add_creator_id_to_sessions.sql
-- Or paste into the Turso dashboard SQL editor.
--
-- Note: SQLite / libSQL does not support `ADD COLUMN IF NOT EXISTS`.
-- Only run this once on databases created before `creator_id` was added to db/schema.sql.

ALTER TABLE sessions ADD COLUMN creator_id TEXT;

CREATE INDEX IF NOT EXISTS idx_sessions_creator ON sessions(creator_id);
