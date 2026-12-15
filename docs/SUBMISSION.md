# Submission draft: Netlify Unwrapped, Week 2

The owner submits. Fill the form at https://www.netlify.com/unwrapped/ before **Tue 15 Dec 13:29 IST**. No video is needed. A one-minute film exists anyway: https://youtu.be/xhjtOYxJJz4 (add it to the form if there is a field for one).

| Field | Answer |
|---|---|
| App name | The Annotated Year |
| Theme | Year in review |
| One-line description | Paste your year of reading and get back a one-off print annual about you as a reader, with every number counted in Postgres and every word written through AI Gateway. |
| Live URL | https://annotated-year.netlify.app *(confirm after `sites:create`)* |
| Netlify team slug | *(from `netlify teams:list --json`)* |
| Primitive | AI Gateway **and** Netlify Database |
| How it uses it (one line) | A background press routes each job to the cheapest fitting model through AI Gateway (DeepSeek tags passages, Claude Sonnet writes the edition, Haiku covers overflow) with per-call credit receipts, while Netlify Database caches tags across readers and computes every statistic, the month your reading turned and the cross-reader Commons in SQL. |
| Code link (optional) | https://github.com/nikhil-pn/annotated-year (public since 15 Dec 12:58 IST) |

## What judges should click
1. Home → open **The Stoic** sample: the cover, chapters, sentence of the year, quiz, and the colophon receipts.
2. **Make your own**: paste a few highlights or list 5 books → watch the press room desks → your edition.
3. **The Commons**: passages several readers underlined, and credits saved by the shared cache.
4. **How it's made**: the SQL queries and the model routing table.
