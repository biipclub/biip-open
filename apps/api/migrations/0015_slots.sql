CREATE TABLE slots (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  starts_at INTEGER NOT NULL,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects (id) ON DELETE SET NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  position INTEGER NOT NULL DEFAULT 0,
  decided_by TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (event_id, starts_at, user_id)
);
CREATE INDEX slots_round ON slots (event_id, starts_at, status, position);
