// Fixture helpers. In production every number below is computed in Postgres;
// here we mimic those queries in TypeScript so the mock editions are internally consistent.
import type { Edition, EditionBody, EditionStats, HighlightOut, Idea, IdeaCount, Receipt } from "../shared/types";

/** [text, book, author, date YYYY-MM-DD, ideas, kind?] */
export type Row = [string, string, string | null, string | null, Idea[], HighlightOut["kind"]?];

export function toHighlights(rows: Row[]): HighlightOut[] {
  return rows.map(([text, book, author, date, ideas, kind], id) => ({
    id,
    text,
    book,
    author,
    date,
    ideas,
    kind: kind ?? "highlight",
  }));
}

const monthOf = (d: string | null) => (d ? Number(d.slice(5, 7)) : 0);

export function computeStats(hs: HighlightOut[], cacheHits: number): EditionStats {
  const byMonthMap = new Map<number, number>();
  const ideaMonth = new Map<string, number>(); // "m|idea" -> count
  const ideaTotals = new Map<Idea, { count: number; months: Set<number> }>();
  const books = new Map<string, { author: string | null; count: number }>();

  for (const h of hs) {
    const m = monthOf(h.date);
    if (m) byMonthMap.set(m, (byMonthMap.get(m) ?? 0) + 1);
    const b = books.get(h.book) ?? { author: h.author, count: 0 };
    b.count++;
    books.set(h.book, b);
    for (const idea of h.ideas) {
      const t = ideaTotals.get(idea) ?? { count: 0, months: new Set<number>() };
      t.count++;
      if (m) t.months.add(m);
      ideaTotals.set(idea, t);
      if (m) ideaMonth.set(`${m}|${idea}`, (ideaMonth.get(`${m}|${idea}`) ?? 0) + 1);
    }
  }

  const hasDates = byMonthMap.size > 0;
  const byMonth = hasDates
    ? Array.from({ length: 12 }, (_, i) => ({ month: i + 1, count: byMonthMap.get(i + 1) ?? 0 }))
    : [];

  const all: IdeaCount[] = [...ideaTotals.entries()]
    .map(([idea, t]) => ({ idea, count: t.count, months: t.months.size }))
    .sort((a, b) => b.count - a.count || b.months - a.months || a.idea.localeCompare(b.idea));
  const topIdeas = all.slice(0, 8);
  const returningIdea = [...all].sort((a, b) => b.months - a.months || b.count - a.count)[0] ?? null;

  const ideaByMonth = [...ideaMonth.entries()]
    .map(([k, count]) => {
      const [m, idea] = k.split("|");
      return { month: Number(m), idea: idea as Idea, count };
    })
    .sort((a, b) => a.month - b.month || b.count - a.count);

  // dominant idea per month
  const dominant = new Map<number, Idea>();
  for (const r of ideaByMonth) if (!dominant.has(r.month)) dominant.set(r.month, r.idea);
  const months = [...dominant.keys()].sort((a, b) => a - b);
  let turnMonth: EditionStats["turnMonth"] = null;
  if (months.length > 2) {
    const first = dominant.get(months[0])!;
    for (let i = 1; i < months.length; i++) {
      const m = months[i];
      const rest = months.slice(i).map((x) => dominant.get(x));
      if (dominant.get(m) !== first && !rest.includes(first)) {
        turnMonth = { month: m, from: dominant.get(months[i - 1])!, to: dominant.get(m)! };
        break;
      }
    }
  }

  const topBookEntry = [...books.entries()].sort((a, b) => b[1].count - a[1].count)[0];
  const longest = hs.reduce<{ id: number; chars: number } | null>(
    (acc, h) => (!acc || h.text.length > acc.chars ? { id: h.id, chars: h.text.length } : acc),
    null,
  );

  return {
    highlights: hs.length,
    books: books.size,
    monthsActive: byMonthMap.size,
    byMonth,
    topIdeas,
    returningIdea,
    turnMonth,
    topBook: topBookEntry ? { book: topBookEntry[0], author: topBookEntry[1].author, count: topBookEntry[1].count } : null,
    longest,
    ideaByMonth,
    cacheHits,
  };
}

export function makeEdition(opts: {
  slug: string;
  readerName: string;
  rows: Row[];
  body: EditionBody;
  receipts: Receipt[];
  cacheHits: number;
  mode?: Edition["mode"];
  createdAt?: string;
  quizBest?: Edition["quizBest"];
}): Edition {
  const highlights = toHighlights(opts.rows);
  const created = opts.createdAt ?? "2026-12-08T19:42:10.000Z";
  return {
    slug: opts.slug,
    readerName: opts.readerName,
    mode: opts.mode ?? "kindle",
    isSample: true,
    inCommons: true,
    stage: "done",
    stageDetail: {},
    createdAt: created,
    completedAt: new Date(new Date(created).getTime() + 51_400).toISOString(),
    version: 1,
    stats: computeStats(highlights, opts.cacheHits),
    body: opts.body,
    highlights,
    receipts: opts.receipts,
    quizBest: opts.quizBest ?? null,
  };
}

/** Credits for an LLM call. $1 = 180 Netlify credits. Prices per 1M tokens (in, out) in USD. */
export function credits(model: "sonnet" | "haiku" | "flash", inTok: number, outTok: number): number {
  const p = { sonnet: [3, 15], haiku: [1, 5], flash: [0.14, 0.28] }[model];
  const usd = (inTok * p[0] + outTok * p[1]) / 1_000_000;
  return Math.round(usd * 180 * 100) / 100;
}
