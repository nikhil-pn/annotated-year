import type { Config, Context } from "@netlify/functions";
import { sql } from "../lib/db";
import { json, fail } from "../lib/http";

export default async (req: Request, context: Context) => {
  const { score, total } = (await req.json().catch(() => ({}))) as { score?: number; total?: number };
  const s = Math.round(Number(score)), t = Math.round(Number(total));
  if (!Number.isFinite(s) || !Number.isFinite(t) || t < 1 || t > 10 || s < 0 || s > t) return fail(400, "Bad score.");
  const [ed] = await sql<{ id: string }>`SELECT id FROM editions WHERE slug = ${String(context.params.slug ?? "")} AND stage = 'done'`;
  if (!ed) return fail(404, "No such edition.");
  await sql`INSERT INTO quiz_attempts (edition_id, score, total) VALUES (${ed.id}, ${s}, ${t})`;
  const [best] = await sql<{ score: number; total: number }>`
    SELECT score, total FROM quiz_attempts WHERE edition_id = ${ed.id} ORDER BY score::float / total DESC, created_at LIMIT 1`;
  return json({ best });
};

export const config: Config = {
  path: "/api/editions/:slug/quiz",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
