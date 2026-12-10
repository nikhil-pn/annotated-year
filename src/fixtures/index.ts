import type { CommonsData, CreateEditionRequest, Edition, Receipt, Stage } from "../shared/types";
import { credits } from "./build";
import { builder } from "./builder";
import { novelist, skeptic } from "./others";

export const sampleEditions: Edition[] = [builder, novelist, skeptic];

export const status = {
  pressesOpen: true,
  editorModel: "claude-sonnet-5-5",
  message: "Tonight's editor: Claude Sonnet 5.5",
  sonnetLeftToday: 37,
  creditsSpentThisMonth: 112.4,
  creditBudget: 300,
};

export const commons: CommonsData = {
  editions: 214,
  readers: 187,
  highlights: 6392,
  cacheHits: 1408,
  creditsSaved: 31.6,
  topIdeas: [
    { idea: "time", readers: 96, highlights: 612 },
    { idea: "attention", readers: 81, highlights: 498 },
    { idea: "work", readers: 77, highlights: 455 },
    { idea: "freedom", readers: 64, highlights: 377 },
    { idea: "love", readers: 59, highlights: 340 },
    { idea: "simplicity", readers: 52, highlights: 289 },
    { idea: "grief", readers: 41, highlights: 233 },
    { idea: "craft", readers: 38, highlights: 201 },
    { idea: "solitude", readers: 33, highlights: 176 },
    { idea: "technology", readers: 30, highlights: 168 },
  ],
  sharedPassages: [
    { text: "The cost of a thing is the amount of what I will call life which is required to be exchanged for it, immediately or in the long run.", book: "Walden", author: "Henry David Thoreau", readers: 14 },
    { text: "It is not that we have a short space of time, but that we waste much of it.", book: "On the Shortness of Life", author: "Seneca", readers: 11 },
    { text: "For the growing good of the world is partly dependent on unhistoric acts.", book: "Middlemarch", author: "George Eliot", readers: 9 },
    { text: "Lock up your libraries if you like; but there is no gate, no lock, no bolt that you can set upon the freedom of my mind.", book: "A Room of One's Own", author: "Virginia Woolf", readers: 7 },
    { text: "Insist on yourself; never imitate.", book: "Self-Reliance", author: "Ralph Waldo Emerson", readers: 5 },
  ],
  topBooks: [
    { book: "Meditations", author: "Marcus Aurelius", readers: 23 },
    { book: "Walden", author: "Henry David Thoreau", readers: 19 },
    { book: "Middlemarch", author: "George Eliot", readers: 12 },
    { book: "Four Thousand Weeks", author: "Oliver Burkeman", readers: 11 },
    { book: "The Creative Act", author: "Rick Rubin", readers: 9 },
    { book: "A Room of One's Own", author: "Virginia Woolf", readers: 8 },
  ],
  recent: sampleEditions.map((e) => ({
    slug: e.slug,
    readerName: e.readerName,
    title: e.body!.title,
    issueName: e.body!.design.issueName,
    palette: e.body!.design.palette,
  })),
};

/* ------------------------------------------------------------------ mock press */

interface MockJob {
  started: number;
  req: CreateEditionRequest;
  total: number;
}
const jobs = new Map<string, MockJob>();

/** Stage timeline for the mock press, in ms from start. */
const TIMELINE: { at: number; stage: Stage }[] = [
  { at: 0, stage: "queued" },
  { at: 600, stage: "sorting" },
  { at: 1600, stage: "tagging" },
  { at: 4400, stage: "counting" },
  { at: 5400, stage: "writing" },
  { at: 7600, stage: "setting" },
  { at: 8400, stage: "done" },
];

export function mockCreate(req: CreateEditionRequest): { slug: string } {
  const base = (req.readerName || "reader").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "reader";
  const slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  const total = Math.max(req.items?.length ?? 0, req.text ? Math.min(60, req.text.split(/\n+/).filter(Boolean).length) : 0, 3);
  jobs.set(slug, { started: Date.now(), req, total });
  return { slug };
}

export function mockGet(slug: string): Edition | null {
  const sample = sampleEditions.find((e) => e.slug === slug);
  if (sample) return sample;
  if (slug === "in-progress") return { ...inProgress, createdAt: new Date(Date.now() - 4200).toISOString() };
  const job = jobs.get(slug);
  if (!job) return null;
  const t = Date.now() - job.started;
  const stage = [...TIMELINE].reverse().find((s) => t >= s.at)!.stage;
  const tagStart = 1600;
  const tagEnd = 4400;
  const tagged = Math.round(Math.min(1, Math.max(0, (t - tagStart) / (tagEnd - tagStart))) * job.total);
  const cached = Math.floor(job.total * 0.22);

  const receipts: Receipt[] = [];
  if (t > 1500 && job.req.mode === "paste")
    receipts.push({ desk: "sorting", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 1880, outputTokens: 1210, credits: credits("flash", 1880, 1210), ms: 980, note: "loose text into rows" });
  if (t > 2000) receipts.push({ desk: "copy", provider: "cache", model: "passage-hash", inputTokens: 0, outputTokens: 0, credits: 0, ms: 34, note: `${cached} passages already tagged by another reader` });
  if (t > 3000) receipts.push({ desk: "copy", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 2410, outputTokens: 1120, credits: credits("flash", 2410, 1120), ms: 1720, note: "batch 1" });
  if (t > 4200) receipts.push({ desk: "copy", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 1630, outputTokens: 760, credits: credits("flash", 1630, 760), ms: 1310, note: "batch 2" });
  if (t > 7500) receipts.push({ desk: "editor", provider: "anthropic", model: "claude-sonnet-5-5", inputTokens: 13220, outputTokens: 5870, credits: credits("sonnet", 13220, 5870), ms: 2100, note: "edition and design brief in one call" });

  const messages: Partial<Record<Stage, string>> = {
    queued: "Warming the presses",
    sorting: "Sorting your pages into passages",
    tagging: "Tagging every passage with three ideas",
    counting: "Counting your year in Postgres",
    writing: "The editor is reading your margins",
    setting: "Setting the type",
  };

  if (stage === "done") {
    return {
      ...builder,
      slug,
      readerName: job.req.readerName || "A Reader",
      isSample: false,
      mode: job.req.mode,
      inCommons: job.req.inCommons,
      receipts,
      quizBest: null,
      createdAt: new Date(job.started).toISOString(),
      completedAt: new Date(job.started + 8400).toISOString(),
    };
  }
  return {
    slug,
    readerName: job.req.readerName || "A Reader",
    mode: job.req.mode,
    isSample: false,
    inCommons: job.req.inCommons,
    stage,
    stageDetail: {
      done: stage === "tagging" ? tagged : ["counting", "writing", "setting"].includes(stage) ? job.total : 0,
      total: job.total,
      message: messages[stage],
    },
    createdAt: new Date(job.started).toISOString(),
    completedAt: null,
    version: 1,
    stats: null,
    body: null,
    highlights: [],
    receipts,
    quizBest: null,
  };
}

/** A frozen mid-press edition (for screenshots and the /press/in-progress demo). */
export const inProgress: Edition = {
  slug: "in-progress",
  readerName: "Ada",
  mode: "kindle",
  isSample: false,
  inCommons: true,
  stage: "tagging",
  stageDetail: { done: 27, total: 40, message: "Tagging every passage with three ideas" },
  createdAt: "2026-12-10T21:14:00.000Z",
  completedAt: null,
  version: 1,
  stats: null,
  body: null,
  highlights: [],
  receipts: builder.receipts.slice(0, 3),
  quizBest: null,
};
