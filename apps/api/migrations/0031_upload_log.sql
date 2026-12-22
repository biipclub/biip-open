-- Uploads com login (blog, avatar, música do deck): cota por pessoa por hora (quantidade) e por dia (bytes).
CREATE TABLE upload_log (
  user_id TEXT NOT NULL,
  bytes   INTEGER NOT NULL,
  at      INTEGER NOT NULL
);
CREATE INDEX upload_log_user ON upload_log (user_id, at);
