CREATE TABLE tapa_projects (
  id TEXT PRIMARY KEY,
  edition TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  project TEXT NOT NULL,
  url TEXT NOT NULL,
  pitch TEXT NOT NULL,
  focus TEXT NOT NULL,
  heat INTEGER NOT NULL,
  pentest INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX tapa_projects_url ON tapa_projects (edition, url);
CREATE INDEX tapa_projects_email ON tapa_projects (edition, email);

CREATE TABLE tapa_hackers (
  id TEXT PRIMARY KEY,
  seat INTEGER NOT NULL UNIQUE,
  token_hash TEXT NOT NULL UNIQUE,
  handle TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  whatsapp TEXT NOT NULL,
  links TEXT NOT NULL,
  skills TEXT NOT NULL,
  why TEXT NOT NULL,
  misses INTEGER NOT NULL DEFAULT 0,
  missed_at INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE tapa_solves (
  hacker_id TEXT NOT NULL,
  challenge TEXT NOT NULL,
  points INTEGER NOT NULL,
  solved_at INTEGER NOT NULL,
  PRIMARY KEY (hacker_id, challenge)
);
CREATE INDEX tapa_solves_board ON tapa_solves (hacker_id, solved_at);
