import type { Config } from "@netlify/functions";
import { sql } from "../lib/db";
import { json } from "../lib/http";

export default async () => {
  const rows = await sql<any>`
    SELECT slug, reader_name, body->>'title' AS title, body->'design'->>'issueName' AS issue, body->'design'->>'palette' AS palette
    FROM editions WHERE is_sample AND stage = 'done' ORDER BY slug`;
  return json(
    rows.map((r: any) => ({ slug: r.slug, readerName: r.reader_name, title: r.title, issueName: r.issue, palette: r.palette })),
    200,
    { "cache-control": "public, max-age=60" },
  );
};

export const config: Config = { path: "/api/samples", method: "GET" };
