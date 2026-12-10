import type { Receipt } from "../shared/types";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MON = MONTHS.map((m) => m.slice(0, 3));

export const monthName = (m: number) => MONTHS[m - 1] ?? "";

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

const SMALL = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const spell = (n: number) => (n >= 0 && n <= 12 ? SMALL[n] : n.toLocaleString("en-US"));

export const num = (n: number) => n.toLocaleString("en-US");

export function roman(n: number): string {
  const map: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
  return out;
}

export const MODEL_LABELS: Record<string, string> = {
  "claude-sonnet-5-5": "Claude Sonnet 5.5",
  "claude-haiku-5-5": "Claude Haiku 5.5",
  "deepseek/deepseek-v4-flash": "DeepSeek V4 Flash",
  "passage-hash": "Shared tag cache",
};
export const modelLabel = (m: string) => MODEL_LABELS[m] ?? m;

export const DESK_LABELS: Record<Receipt["desk"], string> = {
  sorting: "Sorting desk",
  copy: "Copy desk",
  editor: "Editor-in-chief",
};

export const PROVIDER_LABELS: Record<Receipt["provider"], string> = {
  anthropic: "Anthropic via AI Gateway",
  openrouter: "OpenRouter via AI Gateway",
  openai: "OpenAI via AI Gateway",
  gemini: "Gemini via AI Gateway",
  cache: "Netlify Database",
  mock: "Fixture",
};

export const fmtCredits = (c: number) => (c === 0 ? "0" : c < 0.01 ? "<0.01" : c.toFixed(2));
export const fmtMs = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
export const usd = (credits: number) => `$${(credits / 180).toFixed(credits / 180 < 0.01 ? 4 : 3)}`;

export function fmtDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

/** Typographic quotes + non-breaking last word (no widows in headlines). */
export function noWidow(s: string): string {
  const i = s.lastIndexOf(" ");
  return i > 0 ? s.slice(0, i) + " " + s.slice(i + 1) : s;
}

export function smart(s: string): string {
  return s
    .replace(/(^|[\s(\[])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s(\[])'/g, "$1‘")
    .replace(/'/g, "’")
    .replace(/--/g, "—");
}

/** Deterministic PRNG for ornaments (mulberry32). */
export function seeded(seedStr: string) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
