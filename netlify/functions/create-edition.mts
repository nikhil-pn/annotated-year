import type { Config, Context } from "@netlify/functions";
import { sql, ipHash, inputHash } from "../lib/db";
import { insertHighlights } from "../lib/press";
import { pressStatus, readerEditionsLastHour, siteEditionsLastHour, EDITIONS_PER_READER_PER_HOUR, SITE_EDITIONS_PER_HOUR } from "../lib/guards";
import { json, fail } from "../lib/http";
import type { CreateEditionRequest, HighlightIn } from "../../src/shared/types";

const MAX_ITEMS = 400, MAX_ITEM_CHARS = 2000, MAX_PASTE = 30000;

function slugify(name: string) {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "reader";
  // 64 random bits: a private link can't be guessed (attack suite R3).
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${base}-${suffix}`;
}

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") return fail(405, "POST only");
  // Only this site's own page may start an edition: no cross-site form posts riding visitors' IPs (attack suite C3/C4).
  if (!(req.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) return fail(415, "Send JSON.");
  if (req.headers.get("sec-fetch-site") === "cross-site") return fail(403, "Editions are made on annotated-year.netlify.app.");
  let body: CreateEditionRequest;
  try { body = await req.json(); } catch { return fail(400, "That wasn't valid JSON."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "That wasn't an edition request.");

  const mode = body.mode;
  if (!["titles", "paste", "kindle"].includes(mode)) return fail(400, "Unknown input mode.");
  // Seeding the sample editions (owner only): same pipeline, fixed slug, marked as a sample, no reader limits.
  const seed = Boolean(process.env.SEED_TOKEN) && req.headers.get("x-seed-token") === process.env.SEED_TOKEN;
  const seedSlug = seed ? String((body as { slug?: string }).slug ?? "").replace(/[^a-z0-9-]/g, "").slice(0, 40) : "";
  const readerName = String(body.readerName ?? "").replace(/\s+/g, " ").trim().slice(0, 40) || "A Reader";
  const inCommons = body.inCommons === true; // the string "false" is not consent

  let items: HighlightIn[] = [];
  let raw: string | null = null;
  if (mode === "paste") {
    raw = String(body.text ?? "").trim();
    if (raw.length < 40) return fail(400, "Paste a little more: a few highlights or a list of books.");
    if (raw.length > MAX_PASTE) return fail(413, `That's more than ${MAX_PASTE.toLocaleString()} characters. Trim it to your favourites.`);
  } else {
    items = (Array.isArray(body.items) ? body.items : [])
      .filter((x) => x && typeof x.book === "string" && x.book.trim())
      .slice(0, MAX_ITEMS)
      .map((x) => ({
        text: String(x.text ?? "").slice(0, MAX_ITEM_CHARS),
        book: String(x.book).slice(0, 200),
        author: x.author ? String(x.author).slice(0, 120) : undefined,
        date: x.date && /^\d{4}-\d{2}-\d{2}$/.test(String(x.date)) ? String(x.date) : undefined,
      }));
    if (mode === "kindle") items = items.filter((x) => x.text.trim());
    if (items.length < 3) return fail(400, mode === "titles" ? "List at least three books." : "We need at least three highlights.");
  }

  // Dedupe: the same input within a week gets the same edition back (saves credits on double-clicks and reloads).
  // Only for the same reader (IP group): replaying someone else's input must not hand back their private link.
  const ih = inputHash({ mode, readerName, items, raw });
  const ip = ipHash(context.ip || req.headers.get("x-nf-client-connection-ip") || "unknown");
  const [dupe] = await sql<{ slug: string }>`
    SELECT slug FROM editions WHERE input_hash = ${ih} AND ip_hash = ${ip} AND stage <> 'failed' AND created_at > now() - interval '7 days' ORDER BY created_at DESC LIMIT 1`;
  if (dupe && !seed) return json({ slug: dupe.slug, reused: true });

  const status = await pressStatus();
  if (!status.pressesOpen && !seed) return fail(503, status.message);

  if (!seed && (await readerEditionsLastHour(ip)) >= EDITIONS_PER_READER_PER_HOUR)
    return fail(429, "You've printed a few editions this hour. The presses need a breather: try again later.");
  if (!seed && (await siteEditionsLastHour()) >= SITE_EDITIONS_PER_HOUR)
    return fail(429, "The presses are busy this hour. Every edition already printed is still here to read: try again soon.");

  const slug = seedSlug || slugify(readerName);
  if (seedSlug) await sql`DELETE FROM editions WHERE slug = ${seedSlug} AND is_sample`; // reprint a sample
  const [ed] = await sql<{ id: string }>`
    INSERT INTO editions (slug, reader_name, mode, is_sample, in_commons, stage, raw_input, input_hash, ip_hash, editor_model)
    VALUES (${slug}, ${readerName}, ${mode}, ${seed}, ${inCommons || seed}, 'queued', ${raw}, ${seed ? null : ih}, ${ip}, ${seed ? null : status.editorModel}) RETURNING id`;
  if (mode !== "paste") await insertHighlights(ed.id, mode, items);

  // Hand the job to the background press (15-minute budget). It returns 202 immediately.
  const url = new URL("/.netlify/functions/press-background", req.url);
  const kick = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: ed.id }) }).catch((e) => e);
  if (!(kick instanceof Response) || kick.status >= 400) {
    console.error("press-background kick failed", kick instanceof Response ? kick.status : String(kick));
  }
  return json({ slug }, 201);
};

export const config: Config = {
  path: "/api/editions",
  method: "POST",
  rateLimit: { windowLimit: 6, windowSize: 180, aggregateBy: ["ip", "domain"] },
};
