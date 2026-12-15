// Shared contract between Netlify Functions (netlify/functions) and the React app (src).
// Keep this file dependency-free: it is imported on both sides.

/** Fixed idea vocabulary. The copy desk may only tag with these, so Postgres can GROUP BY ideas across every reader. */
export const IDEAS = [
  "attention", "ambition", "beauty", "belief", "change", "childhood", "cities", "community", "courage", "craft",
  "creativity", "death", "decisions", "desire", "discipline", "duty", "education", "envy", "faith", "family",
  "fear", "freedom", "friendship", "grief", "habits", "happiness", "health", "history", "home", "honesty",
  "humility", "humor", "identity", "justice", "kindness", "language", "leadership", "learning", "leisure", "love",
  "luck", "memory", "mind", "money", "nature", "patience", "power", "progress", "reason", "risk",
  "science", "simplicity", "solitude", "strategy", "systems", "technology", "time", "travel", "truth", "work",
  "writing", "youth", "war", "wonder",
] as const;
export type Idea = (typeof IDEAS)[number];

export type InputMode = "titles" | "paste" | "kindle";

/** One thing the reader read or marked. For "titles" mode, `text` is the reader's own note (may be empty). */
export interface HighlightIn {
  text: string;
  book: string;
  author?: string;
  /** ISO date (YYYY-MM-DD) if known */
  date?: string;
}

export interface CreateEditionRequest {
  mode: InputMode;
  readerName: string; // pen name shown on the cover
  inCommons: boolean; // opt-in to the anonymous cross-reader Commons
  items?: HighlightIn[]; // titles + kindle (parsed in browser)
  text?: string; // paste mode: raw messy text
}

export type Stage = "queued" | "sorting" | "tagging" | "counting" | "writing" | "setting" | "done" | "failed";

/** A cost receipt for one AI Gateway call (or a cache hit). Shown in the press room + colophon. */
export interface Receipt {
  desk: "sorting" | "copy" | "editor";
  provider: "anthropic" | "openrouter" | "openai" | "gemini" | "cache" | "mock";
  model: string;
  inputTokens: number;
  outputTokens: number;
  credits: number; // Netlify credits ($1 = 180 credits)
  ms: number;
  note?: string; // e.g. "fallback: daily Sonnet budget used up"
}

export interface MonthCount { month: number; count: number } // month 1..12
export interface IdeaCount { idea: Idea; count: number; months: number }

/** Every number here is computed in Postgres, never by a model. */
export interface EditionStats {
  highlights: number;
  books: number;
  monthsActive: number;
  byMonth: MonthCount[]; // all 12 months, zero-filled; empty array if no dates
  topIdeas: IdeaCount[]; // sorted by count desc, max 8
  returningIdea: IdeaCount | null; // idea present in the most distinct months
  turnMonth: { month: number; from: Idea; to: Idea } | null; // first month the dominant idea changed for good
  topBook: { book: string; author: string | null; count: number } | null;
  longest: { id: number; chars: number } | null; // highlight idx of the longest passage
  ideaByMonth: { month: number; idea: Idea; count: number }[]; // feeds the generative cover
  cacheHits: number; // passages already tagged by the shared cache (Commons)
}

export interface Citation { id: number } // highlight idx within the edition

export interface Paragraph { text: string; cites: number[] }

export interface Chapter {
  idea: Idea;
  kicker: string; // short label above the headline
  headline: string;
  paragraphs: Paragraph[];
  pullQuote: number; // highlight idx
}

export interface QuizQuestion {
  kind: "cloze" | "source";
  prompt: string; // cloze: text with "____"; source: "Who wrote…"/"Which book…"
  options: string[];
  answer: number; // index into options
  cite: number; // highlight idx
}

export const PALETTES = ["ink", "oxblood", "sea", "moss", "saffron", "plum", "graphite", "rose"] as const;
export const LAYOUTS = ["classic", "column", "grid", "monolith"] as const;
export const ORNAMENTS = ["weave", "rings", "bars", "stars"] as const;

export interface DesignBrief {
  palette: (typeof PALETTES)[number];
  layout: (typeof LAYOUTS)[number];
  ornament: (typeof ORNAMENTS)[number];
  coverLines: string[]; // 2–4 short cover lines
  issueName: string; // e.g. "The Patience Issue"
}

export interface EditionBody {
  title: string; // edition title
  dek: string; // one-sentence subtitle
  editorsLetter: string[]; // paragraphs
  chapters: Chapter[]; // 3–6
  sentenceOfTheYear: number; // highlight idx
  sentenceWhy: string;
  quiz: QuizQuestion[]; // 5
  design: DesignBrief;
}

export interface HighlightOut {
  id: number; // idx within edition
  text: string;
  book: string;
  author: string | null;
  date: string | null;
  ideas: Idea[];
  kind: "highlight" | "note" | "title";
}

export interface Edition {
  slug: string;
  readerName: string;
  mode: InputMode;
  isSample: boolean;
  inCommons: boolean;
  stage: Stage;
  stageDetail: { done?: number; total?: number; message?: string };
  createdAt: string;
  completedAt: string | null;
  version: number;
  stats: EditionStats | null;
  body: EditionBody | null;
  highlights: HighlightOut[];
  receipts: Receipt[];
  quizBest: { score: number; total: number } | null;
}

export interface CommonsData {
  editions: number;
  readers: number;
  highlights: number;
  cacheHits: number;
  creditsSaved: number;
  topIdeas: { idea: Idea; readers: number; highlights: number }[];
  sharedPassages: { text: string; book: string; author: string | null; readers: number }[];
  topBooks: { book: string; author: string | null; readers: number }[];
  recent: { slug: string; readerName: string; title: string; issueName: string; palette: string }[];
}

/** The Commons edition closest to this one (pure SQL, see netlify/functions/neighbor.mts). */
export interface Neighbor {
  slug: string;
  readerName: string;
  title: string | null;
  similarity: number; // idea overlap, Jaccard %
  sharedIdeas: string[];
  sharedBooks: number;
  sharedPassages: number;
  example: { text: string; book: string } | null;
}
