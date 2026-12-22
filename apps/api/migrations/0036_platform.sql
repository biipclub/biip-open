-- O que vale pra plataforma inteira: o clima do coliseu e o evento que está aberto agora. Uma linha só.
CREATE TABLE platform (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  weather TEXT,
  room_id TEXT,
  title TEXT,
  starts_at INTEGER,
  opened_at INTEGER
);
INSERT INTO platform (id) VALUES (1);

-- Última edição que o admin encerrou: a semanal pula pra próxima semana, a avulsa sai da agenda.
ALTER TABLE events ADD COLUMN done_start INTEGER;
