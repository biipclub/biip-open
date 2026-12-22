-- Renovação: link de 1 clique nos emails (loga e abre o checkout com Pix e cartão) e
-- lembretes do Pix antes do vencimento. O raw do token só vai no email; aqui fica o hash.
CREATE TABLE renewal_links (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT REFERENCES users (id) ON DELETE CASCADE,
  email      TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX renewal_links_expires ON renewal_links (expires_at);

-- Um lembrete por (email, fim do período, etapa): o cron diário pode rodar de novo sem repetir email.
CREATE TABLE renewal_reminders (
  email   TEXT NOT NULL,
  ends_at INTEGER NOT NULL,
  stage   TEXT NOT NULL, -- d3 (3 dias antes) | d0 (no dia)
  sent_at INTEGER NOT NULL,
  PRIMARY KEY (email, ends_at, stage)
);
