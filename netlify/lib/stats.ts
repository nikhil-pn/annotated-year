// The statistics desk. Every number printed in an edition comes from these queries, never from a model.
import { sql } from "./db";
import type { EditionStats, Idea, IdeaCount } from "../../src/shared/types";

export async function computeStats(editionId: string, cacheHits: number): Promise<EditionStats> {
  const [totals] = await sql<{ highlights: number; books: number; months_active: number }>`
    SELECT count(*)::int                                            AS highlights,
           count(DISTINCT lower(p.book))::int                       AS books,
           count(DISTINCT date_trunc('month', eh.highlighted_on))::int AS months_active
    FROM edition_highlights eh JOIN passages p ON p.hash = eh.passage_hash
    WHERE eh.edition_id = ${editionId}`;

  const months = await sql<{ month: number; count: number }>`
    SELECT extract(month FROM eh.highlighted_on)::int AS month, count(*)::int AS count
    FROM edition_highlights eh
    WHERE eh.edition_id = ${editionId} AND eh.highlighted_on IS NOT NULL
    GROUP BY 1 ORDER BY 1`;
  const byMonth = months.length
    ? Array.from({ length: 12 }, (_, i) => ({ month: i + 1, count: months.find((m) => m.month === i + 1)?.count ?? 0 }))
    : [];

  // Ideas: count highlights per idea, and in how many distinct months each idea showed up.
  const ideas = await sql<{ idea: Idea; count: number; months: number }>`
    SELECT idea, count(*)::int AS count,
           count(DISTINCT date_trunc('month', eh.highlighted_on))::int AS months
    FROM edition_highlights eh
    JOIN passages p ON p.hash = eh.passage_hash
    CROSS JOIN LATERAL unnest(p.ideas) AS idea
    WHERE eh.edition_id = ${editionId}
    GROUP BY idea
    ORDER BY count DESC, months DESC, idea
    LIMIT 8`;

  const [returning] = await sql<{ idea: Idea; count: number; months: number }>`
    SELECT idea, count(*)::int AS count,
           count(DISTINCT date_trunc('month', eh.highlighted_on))::int AS months
    FROM edition_highlights eh
    JOIN passages p ON p.hash = eh.passage_hash
    CROSS JOIN LATERAL unnest(p.ideas) AS idea
    WHERE eh.edition_id = ${editionId} AND eh.highlighted_on IS NOT NULL
    GROUP BY idea
    ORDER BY months DESC, count DESC, idea
    LIMIT 1`;

  const ideaByMonth = await sql<{ month: number; idea: Idea; count: number }>`
    SELECT extract(month FROM eh.highlighted_on)::int AS month, idea, count(*)::int AS count
    FROM edition_highlights eh
    JOIN passages p ON p.hash = eh.passage_hash
    CROSS JOIN LATERAL unnest(p.ideas) AS idea
    WHERE eh.edition_id = ${editionId} AND eh.highlighted_on IS NOT NULL
    GROUP BY 1, 2 ORDER BY 1, 3 DESC, 2`;

  // Dominant idea per month (window function), used to find the month the reading turned.
  const dominant = await sql<{ month: number; idea: Idea }>`
    WITH counts AS (
      SELECT extract(month FROM eh.highlighted_on)::int AS month, idea, count(*) AS n
      FROM edition_highlights eh
      JOIN passages p ON p.hash = eh.passage_hash
      CROSS JOIN LATERAL unnest(p.ideas) AS idea
      WHERE eh.edition_id = ${editionId} AND eh.highlighted_on IS NOT NULL
      GROUP BY 1, 2
    ), ranked AS (
      SELECT month, idea, row_number() OVER (PARTITION BY month ORDER BY n DESC, idea) AS rk FROM counts
    )
    SELECT month, idea FROM ranked WHERE rk = 1 ORDER BY month`;

  const [topBook] = await sql<{ book: string; author: string | null; count: number }>`
    SELECT min(p.book) AS book, min(COALESCE(eh.author, p.author)) AS author, count(*)::int AS count
    FROM edition_highlights eh JOIN passages p ON p.hash = eh.passage_hash
    WHERE eh.edition_id = ${editionId}
    GROUP BY lower(p.book) ORDER BY count DESC, book LIMIT 1`;

  const [longest] = await sql<{ id: number; chars: number }>`
    SELECT eh.idx AS id, length(p.text) AS chars
    FROM edition_highlights eh JOIN passages p ON p.hash = eh.passage_hash
    WHERE eh.edition_id = ${editionId} AND eh.kind = 'highlight'
    ORDER BY length(p.text) DESC LIMIT 1`;

  return {
    highlights: totals?.highlights ?? 0,
    books: totals?.books ?? 0,
    monthsActive: totals?.months_active ?? 0,
    byMonth,
    topIdeas: ideas as IdeaCount[],
    returningIdea: (returning as IdeaCount) ?? null,
    turnMonth: findTurn(dominant),
    topBook: topBook && topBook.count > 0 ? topBook : null,
    longest: longest ?? null,
    ideaByMonth,
    cacheHits,
  };
}

/** The first month whose dominant idea differs from the opening months and then holds for most of the rest of the year. */
export function findTurn(dom: { month: number; idea: Idea }[]): EditionStats["turnMonth"] {
  if (dom.length < 4) return null;
  const opening = dom[0].idea;
  for (let i = 2; i < dom.length - 1; i++) {
    const cand = dom[i].idea;
    if (cand === opening) continue;
    const rest = dom.slice(i);
    const held = rest.filter((d) => d.idea !== opening).length / rest.length;
    if (held >= 0.6) return { month: dom[i].month, from: opening, to: cand };
  }
  return null;
}
