-- Leads do paywall do blog: quem chega num post público lê ~1/5 e, pra ler o resto,
-- preenche nome/email/WhatsApp e paga por Pix ou cartão. Pagar = virar assinante
-- (acesso por email na tabela subscriptions). O unlock_token libera o navegador que
-- pagou (cookie biip_unlock), pra pessoa cair de volta no mesmo post já desbloqueado.
CREATE TABLE blog_leads (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  method TEXT NOT NULL,
  slug TEXT NOT NULL,
  product_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'CREATING',
  provider_id TEXT UNIQUE,
  provider_subscription_id TEXT,
  checkout_url TEXT,
  pix_code TEXT,
  pix_image TEXT,
  unlock_token TEXT NOT NULL UNIQUE,
  expires_at INTEGER,
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE INDEX blog_leads_status ON blog_leads (status, created_at);
CREATE INDEX blog_leads_email ON blog_leads (email, status);
