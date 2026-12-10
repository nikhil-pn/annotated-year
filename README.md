# The Annotated Year

> **Netlify Unwrapped 2026, Week 2: Year in review.** Deadline Mon 14 Dec 2026, 11:59 pm PT (Tue 15 Dec, 13:29 IST).
> After the deadline there are no production deploys until 18 Dec, and the site stays live and free through 31 Dec.

Paste your year of reading (Kindle highlights, a messy list, or just the titles you finished) and get back a one-off
print annual about **you as a reader**. It has an editor's letter, chapters on the ideas you kept returning to, the
month your reading turned, your sentence of the year, and a five-question quiz on what you actually took away.

Every number in the edition comes from **Netlify Database** (Postgres). Every word comes from **Netlify AI Gateway**,
routed to the cheapest model that can do each job, and every call prints a credit receipt in the colophon.

## How it works: the press

A reader's request goes through five desks, inside a Netlify **Background Function** (15-minute budget). Each desk
writes its progress to Postgres, and the page polls that progress.

| Desk | What it does | Primitive |
|---|---|---|
| Sorting | Turns messy pasted text into rows (paste mode only) | AI Gateway → DeepSeek V4 Flash via OpenRouter, Haiku 5.5 as the fallback |
| Copy | Tags each passage with 1–3 ideas from a **fixed 64-word vocabulary**, so Postgres can `GROUP BY` ideas across readers. Passages any earlier reader already tagged come from the shared cache for free. | AI Gateway (cheap model) + Database cache |
| Statistics | Highlights, books, active months, top ideas, the idea that returns most often, the turn (a window function over the dominant idea per month), top book, longest passage | Database only, no model |
| Editor-in-chief | One forced tool call writes the edition **and** its design brief (palette, layout, ornament, cover lines), citing highlight ids. It may only use numbers from the stats block. | AI Gateway → Claude Sonnet 5.5, or Haiku 5.5 "pocket editions" after the daily budget |
| Setting | Validates the output, adds cloze questions built in code from the reader's own sentences | Code |

**The Commons** (opt-in) aggregates across readers: the ideas most readers share, the passages several strangers
underlined, and how many tagging calls the shared cache has saved.

## Credit guards

The site runs on Netlify's free credit plan, so the presses protect it:

- A monthly AI budget (`AI_MONTHLY_CREDITS`, default 150), summed from the `ai_calls` receipts. Above it the presses
  rest, and every printed edition stays readable.
- `SONNET_EDITIONS_PER_DAY` (default 2). After that, editions are edited by Haiku 5.5 and labelled as pocket editions.
- Per-IP limits: a `rateLimit` in the function config plus a Postgres check of editions per hour. Identical input
  within 7 days returns the existing edition.

## Run locally

```bash
npm install
npx netlify db migrations apply            # local Postgres, no Docker needed
MOCK_AI=1 SEED_TOKEN=local npx netlify dev  # http://localhost:8888, AI desks mocked, zero credits
SEED_TOKEN=local node scripts/seed-samples.mjs http://127.0.0.1:8888
```

Without `MOCK_AI`, the AI desks need the AI Gateway. It is enabled after the site's first production deploy.

## Sample readers

`data/samples/` holds three readers (The Builder, The Novelist, The Stoic): 138 highlights from public-domain books on
Project Gutenberg. `python3 data/verify_samples.py` checks every passage verbatim against the source text. Some
passages are shared between readers on purpose, so the Commons and the cache have something to show.

## Layout

- `netlify/functions/`: API (`/api/editions`, `/api/editions/:slug`, `/api/editions/:slug/quiz`, `/api/samples`,
  `/api/commons`, `/api/status`) and `press-background`
- `netlify/lib/`: the press (`press.ts`), SQL stats (`stats.ts`), the editor prompt and schema (`editor.ts`), AI
  routing and receipts (`ai.ts`), guards
- `netlify/database/migrations/`: schema
- `src/`: the React front end (editorial design, the press room, the edition, the Commons, the "how it's made" page)
