-- Keep complimentary placement independent of the original checkout status.
ALTER TABLE advertising ADD COLUMN gifted_until INTEGER;
