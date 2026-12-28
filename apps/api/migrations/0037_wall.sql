-- Mural de recados. `staff` = colado pela administração: fica por cima e só ela tira.
CREATE TABLE wall_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  text TEXT NOT NULL,
  color TEXT NOT NULL,
  staff INTEGER NOT NULL DEFAULT 0,
  -- Pixels a partir do meio do topo do mural.
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX wall_notes_order ON wall_notes (staff, created_at);
CREATE INDEX wall_notes_user ON wall_notes (user_id, created_at);
