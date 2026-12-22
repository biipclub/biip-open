-- Moderação: banimento vale pra plataforma inteira até um admin reverter.
CREATE TABLE bans (
  user_id TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  by_id TEXT NOT NULL,
  at INTEGER NOT NULL
);

-- Presença diária (dia BRT em ms) — alimenta o selo de streak.
CREATE TABLE presence (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);

-- Blog da comunidade: qualquer membro publica, páginas públicas com SEO.
CREATE TABLE posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  author_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX posts_created ON posts (created_at);
