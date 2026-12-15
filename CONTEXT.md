# The Annotated Year: glossary

A site that sets a reader's year of reading as a one-off print annual. These are the words the code, the pages and the docs use.

**Reader**: the person who brings their reading. There are no accounts. A reader is a pen name on an edition, nothing more.
_Avoid_: user, account, member

**Pen name**: the name printed on the cover, up to 40 characters. It defaults to "A Reader".

**Edition**: one printed annual for one reader: a row in `editions`, with `stats`, a `body`, its highlights and its receipts. It has a
permanent link at `/e/<slug>`. Identical input within 7 days returns the same edition.
_Avoid_: report, summary, wrapped

**Slug**: an edition's link name. Readers get their pen name plus six characters. The three samples have fixed slugs
(`the-builder`, `the-novelist`, `the-stoic`).

**Sample**: an edition marked `is_sample`, made from one of the three fictional readers in `data/samples/`. It is printed through the
real pipeline by `scripts/seed-samples.mjs`, edited by Claude Sonnet (Claude Haiku only if Sonnet fails), and is exempt from reader limits.

**Input mode**: how the reading arrives. `titles` is a list of books with an optional note and date. `paste` is loose text that the
sorting desk turns into rows. `kindle` is a `My Clippings.txt`, parsed in the browser.

**Passage**: one thing the reader marked, stored once in `passages` and keyed by a hash of its normalised text and book. A passage can
belong to many editions. For a book the reader only named, the "passage" is the book itself (hash prefix `title:`).
_Avoid_: quote, excerpt (a quote is how a passage is typeset)

**Highlight**: a row of `edition_highlights`: a passage in one edition, in the reader's order, with a date and a kind (`highlight`,
`note` or `title`). Its position in the edition (`idx`) is the id the editor cites.

**Idea**: one word from the fixed vocabulary of 64 (`IDEAS` in `src/shared/types.ts`). A passage has one to three. Because the list is
closed, Postgres can `GROUP BY` ideas across every reader.
_Avoid_: topic, theme, tag (a tag is the act of assigning an idea)

**Tag**: the ideas, and a one-word tone, that the copy desk gives a passage. `tagged_by` records the model that did it, or `fallback`
when the call failed and the passage got the generic idea `learning`. A `fallback` passage is tagged again by the next reader's copy desk.

**Shared tag cache**: the `passages` table used as a cache. A passage is tagged once, ever. A hit costs nothing and leaves a
`cache` receipt that records the credits it saved.

**Press**: the background job that makes one edition (`runPress`). It runs in a Netlify Background Function.

**Desk**: one stage of the press, in order. The **sorting desk** (paste mode only) turns loose text into rows. The **copy desk** tags
passages. The **statistics desk** computes every number in SQL. The **editor-in-chief** writes the edition and its design brief in one
call, then validated and repaired in code. **Setting** adds the cloze questions and saves the edition.
_Avoid_: step, worker, agent

**Stage**: where an edition is in the press: `queued`, `sorting`, `tagging`, `counting`, `writing`, `setting`, `done` or `failed`. The
press room page polls it.

**Stats**: the numbers of an edition, all computed in Postgres: highlights, books, active months, highlights by month, top ideas, the
returning idea, the turn, the top book, the longest passage and the ideas by month. A model never produces one.
_Avoid_: analytics, metrics

**Returning idea**: the idea present in the most distinct months, not the one with the most passages.

**Turn**: the month your reading turned. The first month whose dominant idea differs from the opening idea and then leads for most of
the remaining months. It needs dated passages, so some editions have none.

**Body**: the editor's output, stored as JSON: title, dek, editor's letter, chapters, sentence of the year, quiz and design brief. Every
paragraph cites highlight ids.

**Chapter**: one idea from the top ideas, with a kicker, a headline, two to four paragraphs and a pull quote.

**Sentence of the year**: the one passage the editor singles out, with a short note on why. It is a highlight id, typeset from the stored passage.

**Design brief**: the editor's choice of palette (8 inks), layout (4), ornament (4), two to four cover lines and an issue name. The
browser draws the cover from it and from the ideas-by-month table. There is no image model.
_Avoid_: theme, template

**Issue name**: "The ___ Issue", drawn from the reader's strongest idea.

**Quiz**: five questions on what the reader took away. The editor writes up to three (kind `source`: which book or author said
something). The rest are **cloze** questions built in code from the reader's own sentences, with decoys from their other passages.
The best score is filed with the statistics desk and printed in the colophon.

**Receipt**: one row of `ai_calls` for one gateway call or one cache hit: desk, provider, model, tokens, credits, time and a note.
Netlify bills gateway usage at 180 credits to the dollar, and `credits()` in `ai.ts` does the sum.

**Colophon**: the section of an edition that prints its receipts and totals, like a magazine's masthead of who did what.

**Credit**: Netlify's unit of billing. The free plan has 300 a month for everything.

**Credit guard**: a limit enforced as SQL over the receipts: the monthly AI budget (`AI_MONTHLY_CREDITS`), the daily Claude Sonnet cap
(`SONNET_EDITIONS_PER_DAY`) and the per-reader hourly limit (`EDITIONS_PER_READER_PER_HOUR`).

**Presses resting**: the state when the monthly budget is spent. New editions are refused with a plain message. Printed editions stay readable.

**Pocket edition**: an edition edited by Claude Haiku because the day's Claude Sonnet budget was spent, or because Sonnet failed. The
colophon says which model edited it.
_Avoid_: lite edition, free edition

**Plain edition**: the fallback body set from the stats alone when both models fail (`fallbackBody`). It says so in its letter.

**The Commons**: the cross-reader page at `/commons`. It aggregates only editions that opted in: shared ideas, passages underlined by
more than one reader, top books, recent editions, and the tags and credits the cache saved.
_Avoid_: leaderboard, feed

**Opt-in (Commons)**: a checkbox on the make page, ticked by default. An edition that leaves the Commons stays out of its page, but its
passages are still stored in the shared tag cache.

**Mock mode**: `MOCK_AI=1`. The sorting, copy and editor desks are offline stand-ins. Receipts show provider `mock` and 0 credits.

**AI Gateway**: Netlify's keyless route to model providers. Here it reaches Claude through the Anthropic SDK and DeepSeek through its
OpenRouter route.

**Netlify Database**: Netlify's Postgres, reached through `@netlify/database`.
