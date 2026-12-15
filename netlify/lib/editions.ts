// Read model: one edition as the page needs it (Edition in src/shared/types.ts).
import { sql } from "./db";
import type { Edition, HighlightOut, Receipt } from "../../src/shared/types";

export async function loadEdition(slug: string): Promise<Edition | null> {
  const [e] = await sql<any>`
    SELECT id, slug, reader_name, mode, is_sample, in_commons, stage, stage_detail, created_at, completed_at, version, stats, body
    FROM editions WHERE slug = ${slug}`;
  if (!e) return null;
  const done = e.stage === "done";
  const [highlights, receipts, best] = await Promise.all([
    done
      ? sql<any>`SELECT eh.idx, p.text, p.book, COALESCE(eh.author, p.author) AS author, to_char(eh.highlighted_on, 'YYYY-MM-DD') AS date, p.ideas, eh.kind, eh.note
                 FROM edition_highlights eh JOIN passages p ON p.hash = eh.passage_hash
                 WHERE eh.edition_id = ${e.id} ORDER BY eh.idx`
      : Promise.resolve([]),
    sql<any>`SELECT desk, provider, model, input_tokens, output_tokens, credits::float8 AS credits, ms, note, items, saved_credits::float8 AS saved
             FROM ai_calls WHERE edition_id = ${e.id} ORDER BY id`,
    sql<any>`SELECT score, total FROM quiz_attempts WHERE edition_id = ${e.id} ORDER BY score::float / NULLIF(total, 0) DESC NULLS LAST, created_at LIMIT 1`,
  ]);
  return {
    slug: e.slug,
    readerName: e.reader_name,
    mode: e.mode,
    isSample: e.is_sample,
    inCommons: e.in_commons,
    stage: e.stage,
    stageDetail: e.stage_detail ?? {},
    createdAt: new Date(e.created_at).toISOString(),
    completedAt: e.completed_at ? new Date(e.completed_at).toISOString() : null,
    version: e.version,
    stats: e.stats,
    body: done ? e.body : null,
    highlights: (highlights as any[]).map(
      (h): HighlightOut => ({ id: h.idx, text: h.kind === "title" ? (h.note || h.text) : h.text, book: h.book, author: h.author, date: h.date, ideas: h.ideas ?? [], kind: h.kind }),
    ),
    receipts: (receipts as any[]).map(
      (r): Receipt => ({
        desk: r.desk, provider: r.provider, model: r.model, inputTokens: r.input_tokens, outputTokens: r.output_tokens,
        credits: Number(r.credits), ms: r.ms,
        note: r.note ?? (r.items ? `${r.items} items` : undefined),
      }),
    ),
    quizBest: best[0] ? { score: best[0].score, total: best[0].total } : null,
  };
}
