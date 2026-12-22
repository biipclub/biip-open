-- Pix mandado na tela /donate durante a call: pergunta (a partir de R$ 5) ou pedido de pitch (a partir de R$ 10).
-- Quando cai, vira alerta na tela da sala; a moderação gerencia pelo Call Manager.
CREATE TABLE IF NOT EXISTS donations (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  site TEXT,
  banner TEXT,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'CREATING',
  provider_id TEXT,
  pix_code TEXT,
  pix_image TEXT,
  expires_at INTEGER,
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  done INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS donations_room ON donations (room_id, status, paid_at);
CREATE INDEX IF NOT EXISTS donations_provider ON donations (provider_id);
CREATE INDEX IF NOT EXISTS donations_email ON donations (email, created_at);
