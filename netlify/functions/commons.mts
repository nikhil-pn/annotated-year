// The Commons: what all opted-in readers share. Every number is a Postgres aggregate.
import type { Config } from "@netlify/functions";
import { sql } from "../lib/db";
import { json } from "../lib/http";
import type { CommonsData } from "../../src/shared/types";

export default async () => {
  const [totals, ideas, shared, books, recent, cache] = await Promise.all([
    sql<any>`SELECT count(*)::int AS editions, count(DISTINCT reader_name)::int AS readers,
               (SELECT count(*)::int FROM edition_highlights eh JOIN editions e2 ON e2.id = eh.edition_id WHERE e2.in_commons AND e2.stage = 'done') AS highlights
             FROM editions WHERE in_commons AND stage = 'done'`,
    sql<any>`SELECT idea, count(DISTINCT e.id)::int AS readers, count(*)::int AS highlights
             FROM editions e JOIN edition_highlights eh ON eh.edition_id = e.id JOIN passages p ON p.hash = eh.passage_hash
             CROSS JOIN LATERAL unnest(p.ideas) AS idea
             WHERE e.in_commons AND e.stage = 'done'
             GROUP BY idea ORDER BY readers DESC, highlights DESC LIMIT 12`,
    sql<any>`SELECT p.text, p.book, p.author, count(DISTINCT e.id)::int AS readers
             FROM editions e JOIN edition_highlights eh ON eh.edition_id = e.id JOIN passages p ON p.hash = eh.passage_hash
             WHERE e.in_commons AND e.stage = 'done' AND eh.kind <> 'title'
             GROUP BY p.hash, p.text, p.book, p.author HAVING count(DISTINCT e.id) > 1
             ORDER BY readers DESC, length(p.text) LIMIT 8`,
    sql<any>`SELECT p.book, max(p.author) AS author, count(DISTINCT e.id)::int AS readers
             FROM editions e JOIN edition_highlights eh ON eh.edition_id = e.id JOIN passages p ON p.hash = eh.passage_hash
             WHERE e.in_commons AND e.stage = 'done'
             GROUP BY p.book ORDER BY readers DESC, count(*) DESC LIMIT 10`,
    sql<any>`SELECT slug, reader_name, body->>'title' AS title, body->'design'->>'issueName' AS issue, body->'design'->>'palette' AS palette
             FROM editions WHERE in_commons AND stage = 'done' ORDER BY completed_at DESC LIMIT 12`,
    sql<any>`SELECT COALESCE(sum(items) FILTER (WHERE provider = 'cache'), 0)::int AS hits, COALESCE(sum(saved_credits), 0)::float8 AS saved FROM ai_calls`,
  ]);
  const t = totals[0] ?? {};
  const data: CommonsData = {
    editions: t.editions ?? 0,
    readers: t.readers ?? 0,
    highlights: t.highlights ?? 0,
    cacheHits: cache[0]?.hits ?? 0,
    creditsSaved: Math.round((cache[0]?.saved ?? 0) * 1000) / 1000,
    topIdeas: ideas.map((r: any) => ({ idea: r.idea, readers: r.readers, highlights: r.highlights })),
    sharedPassages: shared.map((r: any) => ({ text: r.text, book: r.book, author: r.author, readers: r.readers })),
    topBooks: books.map((r: any) => ({ book: r.book, author: r.author, readers: r.readers })),
    recent: recent.map((r: any) => ({ slug: r.slug, readerName: r.reader_name, title: r.title, issueName: r.issue, palette: r.palette })),
  };
  return json(data, 200, { "cache-control": "public, max-age=30" });
};

export const config: Config = { path: "/api/commons", method: "GET" };
