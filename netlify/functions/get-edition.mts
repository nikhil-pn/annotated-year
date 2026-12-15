import type { Config, Context } from "@netlify/functions";
import { loadEdition } from "../lib/editions";
import { json, fail } from "../lib/http";

export default async (_req: Request, context: Context) => {
  const e = await loadEdition(String(context.params.slug ?? ""));
  if (!e) return fail(404, "No edition by that name has been printed.");
  const final = e.stage === "done" || e.stage === "failed";
  return json(e, 200, { "cache-control": final ? "public, max-age=30" : "no-store" });
};

export const config: Config = {
  path: "/api/editions/:slug",
  method: "GET",
  // Generous for readers, slow for anyone guessing private links (attack suite G5/R3).
  rateLimit: { windowLimit: 90, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
