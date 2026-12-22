-- Dunning: quando a cobrança de cartão (renovação) falha na AbacatePay, avisamos o membro
-- com um link de 1 clique pra re-assinar. A AbacatePay já retenta sozinha (retryPolicy:
-- maxRetry 3, retryEvery 1 dia) e cancela ao esgotar; aqui só rastreamos o ciclo e o aviso.
CREATE TABLE dunning (
  subscription_id  TEXT PRIMARY KEY,                 -- assinatura de cartão que falhou (subs_…)
  user_id          TEXT REFERENCES users (id) ON DELETE CASCADE,
  email            TEXT NOT NULL,
  token_hash       TEXT NOT NULL,                    -- sha256 do token do link de 1 clique (raw só vai no email)
  attempts         INTEGER NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'OPEN',     -- OPEN | RECOVERED | CANCELLED
  first_failed_at  INTEGER NOT NULL,
  last_notified_at INTEGER,
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);
CREATE INDEX dunning_status ON dunning (status);
CREATE INDEX dunning_email ON dunning (email, status);
