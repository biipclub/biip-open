-- Curso da comunidade: aula com vídeo, quadro (só admin/agent escreve), skills/agents e fórum.
CREATE TABLE lessons (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  video_key TEXT,
  video_type TEXT,
  duration INTEGER NOT NULL DEFAULT 0,
  upload_id TEXT,
  upload_key TEXT,
  parts TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE lesson_items (
  id TEXT PRIMARY KEY,
  lesson_id TEXT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  x REAL NOT NULL DEFAULT 0,
  y REAL NOT NULL DEFAULT 0,
  w REAL NOT NULL DEFAULT 220,
  h REAL NOT NULL DEFAULT 160,
  color TEXT NOT NULL DEFAULT 'yellow',
  size REAL NOT NULL DEFAULT 18,
  text TEXT NOT NULL DEFAULT '',
  src TEXT,
  z INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX lesson_items_lesson ON lesson_items (lesson_id, z);

CREATE TABLE lesson_kits (
  id TEXT PRIMARY KEY,
  lesson_id TEXT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  filename TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX lesson_kits_lesson ON lesson_kits (lesson_id, position);

CREATE TABLE lesson_posts (
  id TEXT PRIMARY KEY,
  lesson_id TEXT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES lesson_posts (id) ON DELETE CASCADE,
  title TEXT,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX lesson_posts_lesson ON lesson_posts (lesson_id, created_at);
CREATE INDEX lesson_posts_parent ON lesson_posts (parent_id);

CREATE TABLE lesson_post_votes (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  post_id TEXT NOT NULL REFERENCES lesson_posts (id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
);

INSERT INTO lessons (id, slug, position, title, summary, created_at, updated_at) VALUES (
  'les_aula1',
  'como-voce-vende-define-como-voce-constroi',
  1,
  'Como você vende define como você constrói',
  'O jeito que você vende muda o produto que você constrói: do canal de venda às decisões de produto.',
  CAST(strftime('%s','now') AS INTEGER) * 1000,
  CAST(strftime('%s','now') AS INTEGER) * 1000
);
