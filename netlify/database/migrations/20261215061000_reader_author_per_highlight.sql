-- Each reader's own "author" stays with their highlight. The shared passage row only shares tags,
-- so one reader can no longer write text into another reader's edition or editor prompt (attack suite I1).
ALTER TABLE edition_highlights ADD COLUMN IF NOT EXISTS author TEXT;
