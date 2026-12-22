-- De qual sala saiu o banimento: a moderação revisa quem baniu e onde.
ALTER TABLE bans ADD COLUMN room_id TEXT;
