#!/usr/bin/env node
// Print the three sample editions through the real pipeline (same AI desks a reader gets).
// Usage: SEED_TOKEN=... node scripts/seed-samples.mjs https://<site>.netlify.app [the-builder ...]
import { readFileSync } from "node:fs";

const base = process.argv[2];
const only = process.argv.slice(3);
if (!base || !process.env.SEED_TOKEN) { console.error("usage: SEED_TOKEN=... node scripts/seed-samples.mjs <base-url> [slug...]"); process.exit(1); }
const slugs = only.length ? only : ["the-builder", "the-novelist", "the-stoic"];

for (const slug of slugs) {
  const s = JSON.parse(readFileSync(new URL(`../data/samples/${slug}.json`, import.meta.url)));
  const res = await fetch(`${base}/api/editions`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-seed-token": process.env.SEED_TOKEN },
    body: JSON.stringify({ mode: "kindle", readerName: s.readerName, inCommons: true, slug, items: s.highlights }),
  });
  console.log(slug, res.status, await res.text());
  // Wait for this one to finish so the shared tag cache is warm for the next reader.
  for (let i = 0; i < 100; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    const e = await (await fetch(`${base}/api/editions/${slug}`)).json();
    process.stdout.write(`  ${e.stage} ${JSON.stringify(e.stageDetail)}\n`);
    if (e.stage === "done" || e.stage === "failed") {
      const spent = e.receipts.reduce((a, r) => a + r.credits, 0);
      console.log(`  -> ${e.stage}: "${e.body?.title ?? ""}" · ${spent.toFixed(2)} credits`, e.receipts.map((r) => `${r.desk}:${r.model}:${r.credits.toFixed(3)}${r.note ? " (" + r.note + ")" : ""}`));
      break;
    }
  }
}
