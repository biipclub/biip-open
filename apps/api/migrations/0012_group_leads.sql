-- Leads do funil público /grupo: a pessoa preenche o form e paga um Pix pra entrar
-- no grupo do WhatsApp. Pagar = virar assinante (acesso liberado por email na tabela subscriptions).
CREATE TABLE group_leads (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  revenue TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'CREATING',
  provider_id TEXT UNIQUE,
  pix_code TEXT,
  pix_image TEXT,
  expires_at INTEGER,
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE INDEX group_leads_status ON group_leads (status, created_at);
CREATE INDEX group_leads_email ON group_leads (email, status);
