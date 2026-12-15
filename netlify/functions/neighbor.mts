// "Your nearest reader": the Commons edition whose year looks most like this one.
// Pure Postgres, no model call: shared underlined passages, shared books, shared ideas.
import type { Config, Context } from "@netlify/functions";
import { sql } from "../lib/db";
import { json } from "../lib/http";

const SLUG = /^[a-z0-9-]{3,80}$/;

export default async (_req: Request, context: Context) => {
  const slug = String(context.params.slug ?? "");
  if (!SLUG.test(slug)) return json({ error: "Bad slug." }, 400);

  const rows = await sql<any>`
    WITH me AS (
      SELECT id, input_hash, ip_hash FROM editions WHERE slug = ${slug} AND stage = 'done'
    ),
    my_hl AS (
      SELECT DISTINCT eh.passage_hash, eh.kind, p.book, p.ideas
      FROM edition_highlights eh JOIN passages p ON p.hash = eh.passage_hash
      WHERE eh.edition_id = (SELECT id FROM me)
    ),
    my_ideas AS (SELECT DISTINCT unnest(ideas) AS idea FROM my_hl),
    my_books AS (SELECT DISTINCT lower(book) AS book FROM my_hl),
    cand AS (
      SELECT id, slug, reader_name, body->>'title' AS title
      FROM editions
      WHERE in_commons AND stage = 'done' AND id <> (SELECT id FROM me)
        AND (input_hash IS NULL OR input_hash <> coalesce((SELECT input_hash FROM me), ''))
        AND (ip_hash IS NULL OR ip_hash <> coalesce((SELECT ip_hash FROM me), '')) -- a stranger, not your own earlier edition
      ORDER BY completed_at DESC NULLS LAST
      LIMIT 400
    ),
    theirs AS (
      SELECT c.id, eh.passage_hash, eh.kind, p.book, p.ideas
      FROM cand c
      JOIN edition_highlights eh ON eh.edition_id = c.id
      JOIN passages p ON p.hash = eh.passage_hash
    ),
    scored AS (
      SELECT c.id, c.slug, c.reader_name, c.title,
        (SELECT count(DISTINCT t.passage_hash) FROM theirs t
           WHERE t.id = c.id AND t.kind <> 'title'
             AND t.passage_hash IN (SELECT passage_hash FROM my_hl WHERE kind <> 'title'))::int AS shared_passages,
        (SELECT count(DISTINCT lower(t.book)) FROM theirs t
           WHERE t.id = c.id AND lower(t.book) IN (SELECT book FROM my_books))::int AS shared_books,
        ARRAY(SELECT DISTINCT i FROM theirs t, unnest(t.ideas) AS i
           WHERE t.id = c.id AND i IN (SELECT idea FROM my_ideas) ORDER BY i) AS shared_ideas,
        (SELECT count(DISTINCT i) FROM theirs t, unnest(t.ideas) AS i WHERE t.id = c.id)::int AS their_ideas
      FROM cand c
    )
    SELECT s.*, (SELECT count(*) FROM my_ideas)::int AS my_ideas, (SELECT count(*) FROM cand)::int AS compared
    FROM scored s
    WHERE EXISTS (SELECT 1 FROM me)
    ORDER BY s.shared_passages * 5 + s.shared_books * 2 + coalesce(array_length(s.shared_ideas, 1), 0) DESC,
             s.slug
    LIMIT 1`;

  const n = rows[0];
  const ideas: string[] = n?.shared_ideas ?? [];
  if (!n || (n.shared_passages === 0 && n.shared_books === 0 && ideas.length === 0)) {
    return json({ neighbor: null, compared: n?.compared ?? 0 }, 200, { "cache-control": "public, max-age=60" });
  }

  let example: { text: string; book: string } | null = null;
  if (n.shared_passages > 0) {
    const ex = await sql<any>`
      SELECT p.text, p.book FROM passages p
      WHERE p.hash IN (SELECT passage_hash FROM edition_highlights WHERE edition_id = ${n.id} AND kind <> 'title')
        AND p.hash IN (SELECT eh.passage_hash FROM edition_highlights eh JOIN editions e ON e.id = eh.edition_id
                       WHERE e.slug = ${slug} AND eh.kind <> 'title')
      ORDER BY length(p.text) LIMIT 1`;
    if (ex[0]) example = { text: ex[0].text, book: ex[0].book };
  }

  const union = n.my_ideas + n.their_ideas - ideas.length;
  const similarity = union > 0 ? Math.round((ideas.length / union) * 100) : 0;

  return json(
    {
      neighbor: {
        slug: n.slug,
        readerName: n.reader_name,
        title: n.title,
        similarity,
        sharedIdeas: ideas.slice(0, 6),
        sharedBooks: n.shared_books,
        sharedPassages: n.shared_passages,
        example,
      },
      compared: n.compared,
    },
    200,
    { "cache-control": "public, max-age=60" },
  );
};

export const config: Config = { path: "/api/editions/:slug/neighbor", method: "GET" };
