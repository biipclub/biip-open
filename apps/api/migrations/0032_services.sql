CREATE TABLE services (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  owner_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  about TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  packages TEXT NOT NULL DEFAULT '[]',
  custom INTEGER NOT NULL DEFAULT 1,
  questions TEXT NOT NULL DEFAULT '[]',
  portfolio TEXT NOT NULL DEFAULT '[]',
  whatsapp TEXT NOT NULL,
  paused INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX services_owner ON services (owner_id);

CREATE TABLE service_requests (
  id TEXT PRIMARY KEY,
  service_id TEXT NOT NULL REFERENCES services (id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  package TEXT,
  price INTEGER,
  days INTEGER,
  brief TEXT NOT NULL,
  budget TEXT,
  deadline TEXT,
  answers TEXT NOT NULL DEFAULT '[]',
  links TEXT NOT NULL DEFAULT '[]',
  whatsapp TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'novo',
  note TEXT,
  created_at INTEGER NOT NULL,
  answered_at INTEGER,
  done_at INTEGER
);
CREATE INDEX service_requests_service ON service_requests (service_id, created_at);
CREATE INDEX service_requests_client ON service_requests (client_id, created_at);

CREATE TABLE service_reviews (
  request_id TEXT PRIMARY KEY REFERENCES service_requests (id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES services (id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  stars INTEGER NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  reply TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX service_reviews_service ON service_reviews (service_id, created_at);
