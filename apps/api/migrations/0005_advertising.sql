CREATE TABLE advertising (
  id TEXT PRIMARY KEY,
  website TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'CREATING',
  checkout_id TEXT UNIQUE,
  checkout_url TEXT,
  created_at INTEGER NOT NULL,
  starts_at INTEGER,
  ends_at INTEGER
);
CREATE INDEX advertising_status ON advertising (status, ends_at);
CREATE TABLE advertising_attempts (ip TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX advertising_attempts_ip ON advertising_attempts (ip, at);
