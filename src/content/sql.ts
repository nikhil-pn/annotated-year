// The exact queries behind "The year in numbers" and the Commons (copied from netlify/lib/stats.ts and
// netlify/functions/commons.mts; keep them in sync).

export interface SqlSnippet {
  id: string;
  title: string;
  note: string;
  sql: string;
}

export const SQL_SNIPPETS: SqlSnippet[] = [
  {
    id: "returning",
    title: "The idea you kept returning to",
    note: "Not the idea with the most passages: the one present in the most distinct months.",
    sql: `SELECT idea, count(*)::int AS count,
       count(DISTINCT date_trunc('month', eh.highlighted_on))::int AS months
FROM edition_highlights eh
JOIN passages p ON p.hash = eh.passage_hash
CROSS JOIN LATERAL unnest(p.ideas) AS idea
WHERE eh.edition_id = $1 AND eh.highlighted_on IS NOT NULL
GROUP BY idea
ORDER BY months DESC, count DESC, idea
LIMIT 1;`,
  },
  {
    id: "turn",
    title: "The month your reading turned",
    note: "Postgres ranks the dominant idea of each month with a window function. The turn is the first month whose leader differs from your opening idea and keeps leading for most of the months after it.",
    sql: `WITH counts AS (
  SELECT extract(month FROM eh.highlighted_on)::int AS month, idea, count(*) AS n
  FROM edition_highlights eh
  JOIN passages p ON p.hash = eh.passage_hash
  CROSS JOIN LATERAL unnest(p.ideas) AS idea
  WHERE eh.edition_id = $1 AND eh.highlighted_on IS NOT NULL
  GROUP BY 1, 2
), ranked AS (
  SELECT month, idea,
         row_number() OVER (PARTITION BY month ORDER BY n DESC, idea) AS rk
  FROM counts
)
SELECT month, idea FROM ranked WHERE rk = 1 ORDER BY month;`,
  },
  {
    id: "commons",
    title: "Passages underlined by more than one reader",
    note: "Passages are keyed by a hash of their normalised text and book. The same key is what lets a second reader reuse the first reader's tags for free.",
    sql: `SELECT p.text, p.book, p.author, count(DISTINCT e.id)::int AS readers
FROM editions e
JOIN edition_highlights eh ON eh.edition_id = e.id
JOIN passages p ON p.hash = eh.passage_hash
WHERE e.in_commons AND e.stage = 'done' AND eh.kind <> 'title'
GROUP BY p.hash, p.text, p.book, p.author
HAVING count(DISTINCT e.id) > 1
ORDER BY readers DESC, length(p.text)
LIMIT 8;`,
  },
  {
    id: "nearest",
    title: "Your nearest reader",
    note: "Every Commons edition is scored against yours: a shared underline counts five, a shared book two, a shared idea one. No model is asked who is like you. (Abridged from netlify/functions/neighbor.mts.)",
    sql: `WITH mine AS (
  SELECT DISTINCT eh.passage_hash, eh.kind, lower(p.book) AS book, p.ideas
  FROM edition_highlights eh JOIN passages p ON p.hash = eh.passage_hash
  WHERE eh.edition_id = $1
),
theirs AS (
  SELECT e.id, e.slug, eh.passage_hash, eh.kind, lower(p.book) AS book, p.ideas
  FROM editions e
  JOIN edition_highlights eh ON eh.edition_id = e.id
  JOIN passages p ON p.hash = eh.passage_hash
  WHERE e.in_commons AND e.stage = 'done' AND e.id <> $1
)
SELECT t.slug,
  count(DISTINCT t.passage_hash) FILTER (WHERE t.kind <> 'title' AND t.passage_hash IN
    (SELECT passage_hash FROM mine WHERE kind <> 'title')) AS shared_passages,
  count(DISTINCT t.book) FILTER (WHERE t.book IN (SELECT book FROM mine)) AS shared_books,
  count(DISTINCT i) FILTER (WHERE i IN (SELECT unnest(ideas) FROM mine)) AS shared_ideas
FROM theirs t LEFT JOIN LATERAL unnest(t.ideas) AS i ON true
GROUP BY t.slug
ORDER BY 5 * count(DISTINCT t.passage_hash) FILTER (WHERE t.kind <> 'title' AND t.passage_hash IN
           (SELECT passage_hash FROM mine WHERE kind <> 'title'))
       + 2 * count(DISTINCT t.book) FILTER (WHERE t.book IN (SELECT book FROM mine))
       + count(DISTINCT i) FILTER (WHERE i IN (SELECT unnest(ideas) FROM mine)) DESC
LIMIT 1;`,
  },
];
