ALTER TABLE users ADD COLUMN email TEXT;
CREATE UNIQUE INDEX users_email ON users (email);

CREATE TABLE codes (
  email TEXT PRIMARY KEY,
  hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,
  sent_at INTEGER NOT NULL,
  sends INTEGER NOT NULL DEFAULT 1,
  window_at INTEGER NOT NULL
);

CREATE TABLE knocks (
  ip TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX knocks_ip ON knocks (ip, at);

CREATE TABLE subscriptions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  status TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX subscriptions_email ON subscriptions (email, status);
