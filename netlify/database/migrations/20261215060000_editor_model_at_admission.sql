-- The editor model is fixed when an edition is admitted, not when it reaches the editor desk.
-- Without this, many editions started at once all passed the daily Sonnet check before any
-- receipt existed (attack suite G3). The column also lets in-flight editions reserve credits.
ALTER TABLE editions ADD COLUMN IF NOT EXISTS editor_model TEXT;
CREATE INDEX IF NOT EXISTS editions_created_at_idx ON editions (created_at);
