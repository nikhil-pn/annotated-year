-- The Annotated Year: schema
-- passages = the SHARED tag cache. A passage (or a book, in titles mode) is tagged by the copy desk once,
-- then every later reader who brings the same text gets it free. It also powers the Commons.
CREATE TABLE passages (
  hash        TEXT PRIMARY KEY,            -- sha256 of normalised text (or "title:" + normalised title)
  text        TEXT NOT NULL,
  book        TEXT NOT NULL,
  author      TEXT,
  ideas       TEXT[],                      -- from the fixed vocabulary in src/shared/types.ts; NULL = not tagged yet
  tone        TEXT,
  gist        TEXT,                        -- titles mode: a one-line paraphrase of the book's core idea
  tagged_by   TEXT,                        -- model that tagged it
  tagged_at   TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE editions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          TEXT NOT NULL UNIQUE,
  reader_name   TEXT NOT NULL,
  mode          TEXT NOT NULL CHECK (mode IN ('titles','paste','kindle')),
  is_sample     BOOLEAN NOT NULL DEFAULT false,
  in_commons    BOOLEAN NOT NULL DEFAULT true,
  stage         TEXT NOT NULL DEFAULT 'queued',
  stage_detail  JSONB NOT NULL DEFAULT '{}'::jsonb,
  raw_input     TEXT,                        -- paste mode only, cleared after sorting
  input_hash    TEXT,
  ip_hash       TEXT,
  stats         JSONB,                       -- computed in Postgres (see netlify/lib/stats.ts)
  body          JSONB,                       -- written by the editor-in-chief
  version       INT NOT NULL DEFAULT 1,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at  TIMESTAMPTZ
);
CREATE INDEX editions_input_hash ON editions (input_hash);
CREATE INDEX editions_created ON editions (created_at DESC);

-- One row per thing the reader read or marked, in their order.
CREATE TABLE edition_highlights (
  edition_id     UUID NOT NULL REFERENCES editions(id) ON DELETE CASCADE,
  idx            INT  NOT NULL,
  passage_hash   TEXT NOT NULL REFERENCES passages(hash),
  kind           TEXT NOT NULL CHECK (kind IN ('highlight','note','title')),
  note           TEXT,                       -- the reader's own words (titles mode)
  highlighted_on DATE,
  PRIMARY KEY (edition_id, idx)
);
CREATE INDEX edition_highlights_passage ON edition_highlights (passage_hash);

-- Every AI Gateway call (and every cache hit) leaves a receipt. Powers the colophon, the budget guard and the Commons.
CREATE TABLE ai_calls (
  id            BIGSERIAL PRIMARY KEY,
  edition_id    UUID REFERENCES editions(id) ON DELETE SET NULL,
  desk          TEXT NOT NULL,               -- sorting | copy | editor
  provider      TEXT NOT NULL,               -- anthropic | openrouter | cache | mock
  model         TEXT NOT NULL,
  input_tokens  INT NOT NULL DEFAULT 0,
  output_tokens INT NOT NULL DEFAULT 0,
  credits       NUMERIC(10,4) NOT NULL DEFAULT 0,
  items         INT NOT NULL DEFAULT 0,      -- passages handled (cache hits: passages served from the shared cache)
  saved_credits NUMERIC(10,4) NOT NULL DEFAULT 0,  -- cache hits: what the call would have cost
  ms            INT NOT NULL DEFAULT 0,
  note          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ai_calls_created ON ai_calls (created_at);
CREATE INDEX ai_calls_edition ON ai_calls (edition_id);

CREATE TABLE quiz_attempts (
  id          BIGSERIAL PRIMARY KEY,
  edition_id  UUID NOT NULL REFERENCES editions(id) ON DELETE CASCADE,
  score       INT NOT NULL,
  total       INT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
