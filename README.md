<div align="center">

<img src="public/favicon.svg" width="72" alt="The Annotated Year logo: an open book with one line underlined in red" />

# The Annotated Year

**Everyone wraps what they played. We print what you underlined.**

Paste your year of reading and get back a one-off print annual about you as a reader.<br />
Every number is counted in Postgres. The writing goes through Netlify AI Gateway.

**[Open the app](https://annotated-year.netlify.app)** · [Watch the 1-minute film](https://youtu.be/xhjtOYxJJz4) · [Make your own edition](https://annotated-year.netlify.app/make) · [A sample edition](https://annotated-year.netlify.app/e/the-stoic) · [How it's made](https://annotated-year.netlify.app/how) · [The Commons](https://annotated-year.netlify.app/commons)

[![Live on Netlify](https://img.shields.io/badge/Netlify-live-00C7B7)](https://annotated-year.netlify.app)
[![Netlify Unwrapped 2026](https://img.shields.io/badge/Netlify%20Unwrapped%202026-Week%202-0f172a)](#hackathon-notes)
[![Primitive: AI Gateway](https://img.shields.io/badge/primitive-AI%20Gateway-00C7B7)](#netlify-technology)
[![Primitive: Database](https://img.shields.io/badge/primitive-Database-00C7B7)](#netlify-technology)
[![Theme: Year in review](https://img.shields.io/badge/theme-Year%20in%20review-a8321d)](#how-it-fits-the-judging)

</div>

![The Annotated Year: a reader's year of reading set as a print annual](docs/images/hero.jpg)

<p align="center">
<a href="https://youtu.be/xhjtOYxJJz4"><img src="docs/images/film-poster.jpg" width="720" alt="Play the one-minute film: an edition printed live on the production site in 18 seconds" /></a><br />
<sub><b><a href="https://youtu.be/xhjtOYxJJz4">Watch the 1-minute film</a></b> · one edition printed live on production in 18 seconds, then the book, the numbers, the receipt and the nearest reader</sub>
</p>

<p align="center">
<a href="https://youtu.be/xhjtOYxJJz4">Film</a> ·
<a href="#the-annotated-year-in-30-seconds">In 30 seconds</a> ·
<a href="#how-it-works">How it works</a> ·
<a href="#try-it">Try it</a> ·
<a href="#netlify-technology">Netlify technology</a> ·
<a href="#how-it-fits-the-judging">Judging</a> ·
<a href="#security">Security</a> ·
<a href="#repository">Repository</a>
</p>

## The Annotated Year in 30 seconds

- **A magazine about you as a reader.** Give it book titles, a pile of notes, or a Kindle `My Clippings.txt`. You get an editor's letter, chapters on the ideas you kept returning to, the month your reading turned, your sentence of the year, and a quiz on what you took away.
- **The numbers are SQL.** Highlights, books, active months, top ideas and the turn all come from Postgres on Netlify Database. The editor is told to use only those numbers, and quotes are typeset from the stored passages by id.
- **The cheapest model that can do each job.** DeepSeek sorts and tags, Claude Sonnet writes the edition, and Claude Haiku covers the overflow. All of it goes through Netlify AI Gateway, and every call leaves a credit receipt that the edition prints in its colophon.
- **It opens like a book.** The edition arrives as a 3D book that turns its own pages: the cover, your year in numbers, the contents, the editor's letter, chapter one. Plain CSS transforms, no library.
- **Your year as a till receipt.** Every edition has a receipt at `/e/<slug>/receipt`: books as line items, Postgres totals, the sentence of the year, and the real AI Gateway credits each desk spent, ticked out of a printer slot. No model call.
- **Your nearest reader.** Postgres compares your underlines, books and ideas with every edition in the Commons and shows the closest stranger, with a sentence you both marked. No model call.
- **A cover drawn from your ideas.** The editor picks an ink, a layout and an ornament (128 combinations). Your browser draws the cover as SVG from your ideas by month. There is no image model.
- **A shared tag cache.** A passage is tagged once, ever. When another reader underlines the same sentence, its tags come from Postgres for free. The Commons shows what strangers underlined in common.
- **Built to live on a free plan.** A monthly AI budget, a daily cap on Claude Sonnet editions, rate limits, and an edition that still prints if the models fail. No account, and no keys in the repo.

Built during Netlify Unwrapped 2026, Week 2. See [Hackathon notes](#hackathon-notes).

## Live on Netlify

| What | Where |
|---|---|
| Web app (free, no account) | [annotated-year.netlify.app](https://annotated-year.netlify.app) |
| A sample edition, with receipts in its colophon | [The Stoic](https://annotated-year.netlify.app/e/the-stoic) |
| Two more samples | [The Builder](https://annotated-year.netlify.app/e/the-builder), [The Novelist](https://annotated-year.netlify.app/e/the-novelist) |
| Pipeline, models, guards, and the exact SQL behind the numbers | [/how](https://annotated-year.netlify.app/how) |
| What every reader shares | [The Commons](https://annotated-year.netlify.app/commons) |
| Live press status: tonight's editor and this month's AI budget | [/api/status](https://annotated-year.netlify.app/api/status) |

## How it works

```mermaid
flowchart LR
  A["Titles, notes or<br/>My Clippings.txt"] -->|"paste mode only"| B["Sorting desk<br/>AI Gateway"]
  A --> C
  B --> C["Copy desk<br/>AI Gateway + shared tag cache"]
  C --> D["Statistics desk<br/>SQL only"]
  D --> E["Editor-in-chief<br/>AI Gateway, one call"]
  E --> F["Setting<br/>add cloze quiz, save"]
  F --> G["Edition page<br/>cover drawn in the browser"]
```

A request goes through five desks inside a Netlify Background Function, which gets up to 15 minutes. Each desk writes its progress to Postgres, and the press room page polls it.

| Desk | What it does | Primitive |
|---|---|---|
| Sorting | Turns messy pasted text into rows. Paste mode only: a list of titles needs no sorting, and a Kindle file is parsed in your browser. | AI Gateway: DeepSeek, with Claude Haiku as the fallback |
| Copy | Tags each passage with 1 to 3 ideas from a **fixed vocabulary of 64 words**, so Postgres can `GROUP BY` ideas across readers. A passage that any earlier reader had tagged comes from the shared cache for free. | AI Gateway (same models) + Database cache |
| Statistics | Highlights, books, active months, top ideas, the idea that returns most often, the turn (a window function over the dominant idea per month), top book, longest passage. | Database only. No model. |
| Editor-in-chief | One tool call writes the edition **and** its design brief (palette, layout, ornament, cover lines), citing highlight ids. The output is then validated and repaired in code. | AI Gateway: Claude Sonnet, or Claude Haiku "pocket editions" after the daily budget |
| Setting | Adds cloze questions built in code from the reader's own sentences, and saves the edition. | Code |

The **Commons** adds up across readers who opted in: the ideas most readers share, the passages several strangers underlined, and how many tagging calls the shared cache has saved.

### Credit guards

The site runs on Netlify's free credit plan, so the press protects it. Every guard is a query over the `ai_calls` receipts.

- **A monthly AI budget** (`AI_MONTHLY_CREDITS`, default 150). Above it the presses rest, new editions are refused with a plain message, and every printed edition stays readable.
- **A daily cap on Claude Sonnet editions** (`SONNET_EDITIONS_PER_DAY`). After that, Claude Haiku edits and the edition is labelled a pocket edition.
- **Per-reader limits.** A `rateLimit` in the function config, plus a Postgres check of editions per reader per hour. The same input within 7 days returns the edition that already exists.

## Try it

### 1. In your browser, nothing to install (1 minute)

1. Open [The Stoic](https://annotated-year.netlify.app/e/the-stoic). **You see** a cover, an editor's letter, the year in numbers, chapters, the sentence of the year, and a quiz.
2. Answer the quiz. **You see** your score as "Retained N", and the best score on record for that edition.
3. Scroll to the colophon, or open [/e/the-stoic#colophon](https://annotated-year.netlify.app/e/the-stoic#colophon). **You see** one receipt per call: the desk, the model, tokens, credits and time.
4. Open [/how](https://annotated-year.netlify.app/how). **You see** the pipeline, which primitive does what, the guards with a live budget bar, the SQL behind the numbers, one brief set in four layouts, and a real receipt.

### 2. Make your own edition

1. Open [/make](https://annotated-year.netlify.app/make). Type or paste a list of books, paste your notes, or drop a Kindle `My Clippings.txt`. You need at least three items.
2. Give yourself a pen name, and choose whether your passages join the Commons.
3. Print it. **You see** the press room: each desk working in turn, then your edition. The link is permanent, so you can share it or print it from the browser.

> [!NOTE]
> The site runs on a free credit plan. If this month's AI budget is spent, [/api/status](https://annotated-year.netlify.app/api/status) says `pressesOpen: false` and new editions are refused. Every printed edition, including the samples, stays readable.

### 3. Check it without making anything

- **The status:** `curl -s https://annotated-year.netlify.app/api/status`. **You see** whether the presses are open, tonight's editor, and credits spent this month against the budget.
- **The receipts of a real edition:**

  ```sh
  curl -s https://annotated-year.netlify.app/api/editions/the-stoic | jq '.receipts[] | {desk, provider, credits, note}'
  ```

  **You see** (on 15 December 2026) a `copy` row from the shared cache at 0 credits, with the note "46 passages already tagged by earlier readers", and an `editor` row of about 4.9 credits, which is about $0.03 at 180 credits to the dollar.
- **The sample passages are real.** `data/verify_samples.py` checks every passage verbatim against its Project Gutenberg text. Put the plain-text books in `data/sources/` as `pg<id>.txt` (the ids are at the top of the script; the folder is git-ignored), then run `python3 -I data/verify_samples.py`. **You see** `TOTAL 138 MISSES 0`, and the 6 passages that two readers share on purpose.
- **The SQL:** every query on [/how](https://annotated-year.netlify.app/how) is copied from [`netlify/lib/stats.ts`](netlify/lib/stats.ts), [`netlify/functions/commons.mts`](netlify/functions/commons.mts) and [`netlify/functions/neighbor.mts`](netlify/functions/neighbor.mts) (abridged).

### 4. Run it locally

<details>
<summary>Install, run with the AI desks mocked, seed the samples</summary>

<br />

```sh
npm install
npx netlify db migrations apply              # local Postgres, no Docker needed
MOCK_AI=1 SEED_TOKEN=local npx netlify dev   # http://localhost:8888, AI desks mocked, zero credits
SEED_TOKEN=local node scripts/seed-samples.mjs http://127.0.0.1:8888
npm run build                                # type-check and build
npm run lint                                 # oxlint
```

With `MOCK_AI=1`, the sorting, copy and editor desks are offline stand-ins. Their receipts show provider `mock` and 0 credits, and everything else (the SQL, polling, the cover) is real. Without it, the AI desks need the AI Gateway, which Netlify turns on after the site's first production deploy. There are no API keys in this repo: Netlify injects them at request time.

`SEED_TOKEN` is the only thing that lets a request create a sample edition, with a fixed slug and no reader limits. `scripts/seed-samples.mjs` prints the three samples through the real pipeline.

</details>

## Netlify technology

Where each piece is in the code, and what it does.

| What | Code | How it is used |
|---|---|---|
| Netlify AI Gateway | [`netlify/lib/ai.ts`](netlify/lib/ai.ts) | Keyless. The Anthropic SDK reaches Claude through the gateway, and a plain `fetch` reaches DeepSeek through its OpenRouter route. `MODELS` routes each job, `PRICES` and `credits()` turn token counts into the receipt. |
| Netlify Database (Postgres) | [`netlify/lib/db.ts`](netlify/lib/db.ts), [`netlify/database/migrations/`](netlify/database/migrations) | One pool per function instance. Tables: `passages` (the shared tag cache), `editions`, `edition_highlights`, `ai_calls` (receipts), `quiz_attempts`. |
| The statistics desk, in SQL | [`netlify/lib/stats.ts`](netlify/lib/stats.ts) | Totals, months, ideas through `unnest`, the idea in the most distinct months, and the dominant idea per month with `row_number() OVER (PARTITION BY month …)`, which gives the turn. |
| The shared tag cache | [`netlify/lib/press.ts`](netlify/lib/press.ts) (`copyDesk`) | Passages are keyed by a hash of their normalised text and book. A hit writes a `cache` receipt with the credits it saved. |
| Nearest reader | [`netlify/functions/neighbor.mts`](netlify/functions/neighbor.mts) | One SQL query scores every Commons edition by shared passages, shared books and shared ideas (Jaccard over the idea sets), and returns the closest one with an example sentence. |
| Per-edition link previews | [`netlify/edge-functions/edition-meta.ts`](netlify/edge-functions/edition-meta.ts) | An Edge Function rewrites the page title and Open Graph tags on `/e/*`, so a shared edition previews with its own issue name. |
| The Commons | [`netlify/functions/commons.mts`](netlify/functions/commons.mts) | Cross-reader aggregates: shared ideas, passages underlined by more than one reader, top books, credits the cache saved. |
| Credit guards | [`netlify/lib/guards.ts`](netlify/lib/guards.ts) | `monthSpend`, `reservedCredits`, `sonnetEditionsToday`, `readerEditionsLastHour` and `siteEditionsLastHour` are SQL over `ai_calls` and `editions`. The editor model is fixed when an edition is admitted, and editions still on the press reserve their worst-case credits. |
| Netlify Functions, with `rateLimit` | [`netlify/functions/`](netlify/functions) | The API: create an edition, read one, file a quiz score, read the samples, the Commons and the status. |
| Background Functions | [`netlify/functions/press-background.mts`](netlify/functions/press-background.mts) | The press runs here, with up to 15 minutes. It only runs editions still in `queued`, so a retried call is harmless. |
| Redirects, CDN, Netlify Dev | [`netlify.toml`](netlify.toml) | `/*` falls back to the React app. `netlify dev` puts Vite behind port 8888. |

## How it fits the judging

Netlify Unwrapped judges on **Creativity**, **Use of primitive** and **Polish**, with equal weight. This is a Track 2 entry for the theme "Year in review" ("a look back at everything you shipped, read, and learned this year"), using Netlify AI Gateway and Netlify Database.

| Criterion | In one line |
|---|---|
| [Creativity](#creativity) | A year-in-review for reading, printed as a one-off magazine whose cover is drawn from your own ideas and whose numbers a model cannot make up. |
| [Use of primitive](#use-of-primitive) | AI Gateway routes three jobs to three models and returns the receipts. Database is the statistics desk, the shared tag cache, the Commons and the credit guard. |
| [Polish](#polish) | An editorial type system, a print stylesheet, a press room that shows each desk working, plain-spoken errors, and an edition that still prints when the models fail. |

### Creativity

- **A different kind of wrap.** The idea is a print annual about what you underlined, with an editor's letter, chapters, a colophon and a quiz, instead of a stats card.
- **Questions only SQL can answer.** "The idea you kept returning to" is the idea present in the most distinct months, not the one with the most passages. "The month your reading turned" is the first month whose leading idea differs from your opening idea and then keeps leading.
- **One brief, 128 covers.** The editor chooses a palette, a layout and an ornament (8 inks, 4 layouts, 4 ornaments), writes the cover lines and an issue name from your own strongest idea. The browser draws the cover from the ideas-by-month table.
- **A quiz on what stuck.** Three questions come from the editor, and the rest are cloze questions built in code from your own sentences, with decoys taken from your other passages.
- **A colophon that prints its own costs.** Like a magazine's masthead, every edition lists what each desk used and what it cost.

### Use of primitive

Remove either primitive and the product stops.

**AI Gateway** writes the edition, tags the passages and sorts messy input.

- Three jobs are routed to three models by cost: DeepSeek for the bulk work, Claude Sonnet for the one expensive call per edition, Claude Haiku for the fallback and the pocket editions.
- Credentials never touch the repo. The gateway injects them at request time.
- Every call returns token usage, and the code turns it into credits and stores a receipt.
- Reader text is passed as data. The tags are limited to a fixed list, and the editor answers through a tool schema that is validated afterwards.

**Database** counts, remembers and guards.

- Every number in an edition is a SQL query: [`stats.ts`](netlify/lib/stats.ts), shown verbatim on [/how](https://annotated-year.netlify.app/how).
- The shared tag cache makes the second reader of a sentence free. The receipts record the credits it saved, and the Commons page shows the total.
- The Commons is a set of aggregates over all opted-in editions, and every edition finds its nearest reader there with one query.
- The guards that keep a free plan alive are SQL over the receipts the AI calls leave behind. The two primitives feed each other.

### Polish

- **One box, one button.** The make page is a single sheet. Paste titles, notes or a Kindle file (or drop it anywhere on the page) and it works out which it is. Name, opt-in and print sit on one row.
- **A book that turns.** After printing, the edition opens itself page by page with a 3D page turn ([`BookFlip.tsx`](src/components/BookFlip.tsx)), then you can turn it by hand or with the arrow keys. Phones get single pages; reduced motion gets a crossfade.
- **Die-cut stickers.** Small hand-drawn SVG stickers (a stamp, a pencil, a bookmark, fresh ink) slap onto the page instead of stock illustration ([`Stickers.tsx`](src/components/Stickers.tsx)).
- **Editorial design.** Fontsource typefaces (Fraunces, Newsreader, IBM Plex Mono, Inter for labels), one cover system with four layouts and eight inks, and a print stylesheet ([`src/styles/print.css`](src/styles/print.css)) so an edition prints as pages.
- **A press room.** The page polls the edition's progress and shows each desk in turn, with the model that actually ran.
- **Plain-spoken failure.** A resting press, a rate limit, a paste with too few passages and a failed press each get a human message. If both models fail, the edition is set from the stats alone and says so.
- **Input that forgives.** A Kindle `My Clippings.txt` is parsed in the browser, with dates in US, UK, ISO and several European forms. A draft survives a reload in the tab.
- **Accessibility basics.** A skip link, labelled form fields, keyboard page turns, and a site-wide reduced-motion rule.

## Found while building

- **Claude Sonnet rejects a forced tool choice** with a 400. The editor call uses `auto`, names the tool in the system prompt, and leaves room in `max_tokens` for thinking ([`ai.ts`](netlify/lib/ai.ts)).
- **Claude Haiku thinks by default**, and on a small budget that left no room for the JSON itself. The fallback turns thinking off.
- **DeepSeek can spend a small budget on reasoning and return empty content.** The SDK's response check also rejected some replies, so the copy desk calls the gateway's OpenAI-compatible route with a plain `fetch`, reasoning off and a larger `max_tokens`.
- **A failed tagging call poisoned the cache.** Passages that fell back to the generic `learning` tag were stored as if a model had tagged them. They are now marked `tagged_by = 'fallback'`, and the next reader's copy desk tags them again ([migration](netlify/database/migrations/20261215013000_retag_fallback_learning.sql)).
- **The editor copied the prompt's example issue name.** The prompt now says to draw the issue name from the reader's own strongest idea and never reuse a stock example.

## Security

Security: see [docs/ATTACK-SUITE.md](docs/ATTACK-SUITE.md) (56 attacks · 49 passed after fixes; first run 58 attacks · 37 passed). The suite is [`scripts/attack-suite.mjs`](scripts/attack-suite.mjs): a safe mode for production that only sends requests the server must reject, and a full mode for a mock-AI local server.

What the code does:

- **Reader text is data.** Every prompt says so. The copy desk's tags are filtered to the fixed 64-word list. The editor answers through a tool schema, and `validateBody` drops any cited id that is not a real passage and caps every string. If nothing usable comes back, a plain edition is set from the stats alone.
- **Quotes come from the database.** Pull quotes and the sentence of the year are passage ids, typeset from the stored text, not text the model wrote.
- **No keys in the repo.** The gateway credentials are injected by Netlify. `SEED_TOKEN` is the only thing that can create a sample edition.
- **Abuse limits.** A Netlify `rateLimit` on edition creation, edition reads and quiz scores; a per-reader hourly check (IPv6 grouped by /64); a site-wide hourly cap; JSON-only, same-site creation; a 7-day dedupe that only returns your own edition; and size caps (at most 400 items an edition, 2,000 characters an item, 30,000 pasted characters).
- **Credits can't be raced.** The editor model is fixed when an edition is admitted, and editions still on the press reserve their worst-case credits against the monthly cap.
- **Little is kept about you.** An IP address is stored only as a truncated hash. The pasted text is cleared from the database once the sorting desk has read it. The front end uses no `dangerouslySetInnerHTML`.

### Stated plainly

- **Editions are public to anyone with the link.** There are no accounts, so there is no way to delete an edition from the site. Editions in the Commons are also listed there by pen name and title.
- **Every passage is stored, even if you leave the Commons.** The shared tag cache needs the text. The Commons page only shows editions that opted in.
- **Tags can be wrong.** A model picks 1 to 3 of 64 words for each passage. If the call fails, a passage gets a generic tag until the next reader's copy desk retries it.
- **The turn needs dates.** Without dates there is no month chart and no turn. A pasted note with no year is assumed to be from 2026.
- **A list of titles has no passages.** For a book you only named, the editor may draw on the book's widely known ideas (a one-line gist). It is told never to invent a quotation from it.
- **The presses can rest.** The site runs on a free plan, so when the month's AI budget is spent, new editions wait until next month.
- **The samples are not real readers.** The Builder, The Novelist and The Stoic are three personas with 46 dated passages each (138 in all), taken from 13 public-domain books on Project Gutenberg.

## Repository

```text
src/                         React front end (Vite): pages, the cover drawing, the Kindle parser, styles
  pages/                     Landing, Make, Press (the press room), EditionPage, Commons, How
  components/                Cover, Ornament, YearInNumbers, Quiz, Colophon (the receipts)
  lib/                       My Clippings.txt parser, palettes, formatting, hooks
  content/sql.ts             the exact queries shown on /how
  shared/types.ts            the contract with the functions: the 64 ideas, palettes, layouts, the edition shape
  fixtures/                  offline fixtures for design work
netlify/functions/           the API routes and press-background
netlify/lib/                 press.ts (the desks), stats.ts (SQL), editor.ts (prompt, schema, validation, quiz),
                             ai.ts (routing and receipts), guards.ts (credit guards), db.ts, editions.ts, mock.ts
netlify/database/migrations/ the schema
data/samples/                three sample readers: 138 passages from Project Gutenberg
data/verify_samples.py       checks every sample passage verbatim against its source
data/tools/                  the scripts that built the samples
scripts/seed-samples.mjs     prints the samples through the real pipeline
docs/                        SUBMISSION.md, README images, the attack suite
netlify.toml                 build, redirects, Netlify Dev
AGENTS.md, CONTEXT.md        how an AI agent should work here, and the glossary
```

**Docs:**

- [Submission answers](docs/SUBMISSION.md): the form fields and what judges should click.
- [Glossary](CONTEXT.md): desk, edition, passage, idea, receipt, Commons, pocket edition, and so on.
- [Notes for agents](AGENTS.md): commands, where things are, and the rules.

## Hackathon notes

- **Built during Netlify Unwrapped 2026.** Week 2 is Track 2, which runs 8 to 14 December. The repository's first commit is from 11 December 2026 04:05 IST, after the event's 1 December start, and there is no earlier history. The week's deadline was Mon 14 Dec 11:59 pm PT (Tue 15 Dec 13:29 IST). The app was submitted on 15 December 2026.
- **Entered for:** the theme "Year in review", with Netlify AI Gateway and Netlify Database as the featured primitives, and Netlify Functions as the glue. After the deadline there are no production deploys until winners are announced on 18 December. The site stays live and free through 31 December.
- **Written with AI assistance:** built by [nikhil-pn](https://github.com/nikhil-pn) with Claude Code. The commit history shows it with `Co-Authored-By` trailers.
- **Libraries:** React, React Router, Vite, TypeScript, `@netlify/functions`, `@netlify/database`, `@anthropic-ai/sdk` (pointed at the gateway), Fontsource typefaces, oxlint. The sample passages are public-domain text from Project Gutenberg. The page-turn feel was studied from Matthew Yu's portfolio; the component is written from scratch, since that repository has no licence.
