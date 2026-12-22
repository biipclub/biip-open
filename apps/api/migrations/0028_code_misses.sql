-- Códigos de login errados: segura a força bruta somando todos os códigos de um email (e de um IP) numa janela,
-- não só as 5 tentativas de cada código.
CREATE TABLE code_misses (
  email TEXT NOT NULL,
  ip    TEXT NOT NULL,
  at    INTEGER NOT NULL
);
CREATE INDEX code_misses_email ON code_misses (email, at);
CREATE INDEX code_misses_ip ON code_misses (ip, at);
