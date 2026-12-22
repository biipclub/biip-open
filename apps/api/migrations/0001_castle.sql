CREATE TABLE users (
  id TEXT PRIMARY KEY,
  github_id INTEGER UNIQUE,
  github TEXT,
  handle TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  avatar_url TEXT,
  clay TEXT NOT NULL DEFAULT 'mustard',
  pose TEXT NOT NULL DEFAULT 'waving',
  role TEXT NOT NULL DEFAULT 'member',
  bio TEXT NOT NULL DEFAULT '',
  onboarded INTEGER NOT NULL DEFAULT 0,
  joined_at INTEGER NOT NULL
);

CREATE TABLE members (
  login TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'active',
  note TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  owner_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  repo TEXT,
  stage TEXT NOT NULL DEFAULT 'construindo',
  tags TEXT NOT NULL DEFAULT '[]',
  preview TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX projects_owner ON projects (owner_id);

CREATE TABLE stars (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  PRIMARY KEY (user_id, project_id)
);
CREATE INDEX stars_project ON stars (project_id, at);

CREATE TABLE events (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  starts_at INTEGER NOT NULL,
  duration INTEGER NOT NULL,
  host_id TEXT NOT NULL REFERENCES users (id),
  room_id TEXT NOT NULL UNIQUE,
  weekly INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE rsvps (
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, user_id)
);

CREATE TABLE rooms (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'livre',
  event_id TEXT,
  opened_by TEXT,
  live INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER,
  people TEXT NOT NULL DEFAULT '[]',
  count INTEGER NOT NULL DEFAULT 0,
  recording INTEGER NOT NULL DEFAULT 0,
  focus TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX rooms_live ON rooms (live, updated_at);

CREATE TABLE desks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  vibe TEXT NOT NULL DEFAULT 'foco',
  pose TEXT NOT NULL DEFAULT 'waving',
  host_id TEXT NOT NULL REFERENCES users (id),
  created_at INTEGER NOT NULL
);

CREATE TABLE pitches (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  presenter_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects (id) ON DELETE SET NULL,
  points INTEGER NOT NULL,
  voters INTEGER NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX pitches_project ON pitches (project_id, at);

CREATE TABLE attendance (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  week INTEGER NOT NULL,
  PRIMARY KEY (user_id, week)
);

CREATE TABLE recordings (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  event_id TEXT,
  title TEXT NOT NULL,
  kind TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  duration INTEGER NOT NULL,
  video_key TEXT,
  upload_id TEXT,
  expires_at INTEGER NOT NULL,
  chapters TEXT NOT NULL DEFAULT '[]',
  people TEXT NOT NULL DEFAULT '[]',
  transcript TEXT NOT NULL DEFAULT '[]',
  recap TEXT,
  by_id TEXT NOT NULL REFERENCES users (id),
  created_at INTEGER NOT NULL
);
CREATE INDEX recordings_started ON recordings (started_at);

CREATE TABLE notices (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  href TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  from_id TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX notices_user ON notices (user_id, created_at);

CREATE TABLE stash (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  body TEXT NOT NULL DEFAULT '',
  url TEXT,
  source TEXT,
  origin TEXT,
  author_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  copies INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE uses (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES stash (id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, skill_id)
);
CREATE INDEX uses_skill ON uses (skill_id);

CREATE TABLE previews (
  url TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);
