CREATE TABLE presence_stickers (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  PRIMARY KEY (user_id, event_id)
);
CREATE INDEX presence_stickers_user ON presence_stickers (user_id, at);
