// Parses a Kindle "My Clippings.txt" entirely in the browser. Only highlight/note text, book, author and date leave the page.
import type { HighlightIn } from "../shared/types";

export interface KindleResult {
  items: HighlightIn[];
  entries: number;
  otherYears: number;
  bookmarks: number;
  duplicates: number;
  books: number;
}

const MONTHS: Record<string, number> = {};
[
  ["january", "jan", "janvier", "enero", "januar", "gennaio", "janeiro"],
  ["february", "feb", "février", "fevrier", "febrero", "februar", "febbraio", "fevereiro"],
  ["march", "mar", "mars", "marzo", "märz", "maerz", "março", "marco"],
  ["april", "apr", "avril", "abril", "aprile"],
  ["may", "mai", "mayo", "maggio", "maio"],
  ["june", "jun", "juin", "junio", "juni", "giugno", "junho"],
  ["july", "jul", "juillet", "julio", "juli", "luglio", "julho"],
  ["august", "aug", "août", "aout", "agosto"],
  ["september", "sep", "sept", "septembre", "septiembre", "settembre", "setembro"],
  ["october", "oct", "octobre", "octubre", "oktober", "ottobre", "outubro"],
  ["november", "nov", "novembre", "noviembre", "novembro"],
  ["december", "dec", "décembre", "decembre", "diciembre", "dezember", "dicembre", "dezembro"],
].forEach((names, i) => names.forEach((n) => (MONTHS[n] = i + 1)));

const pad = (n: number) => String(n).padStart(2, "0");

/** Pulls a YYYY-MM-DD date out of a Kindle meta line in US, UK, ISO or several European forms. */
export function parseKindleDate(meta: string): string | null {
  const added = meta.split("|").pop() ?? meta;
  const iso = added.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) return `${iso[1]}-${pad(+iso[2])}-${pad(+iso[3])}`;
  const year = added.match(/\b(19|20)\d{2}\b/);
  if (!year) return null;
  const words = added.toLowerCase().match(/\p{L}+/gu) ?? [];
  const month = words.map((w) => MONTHS[w]).find(Boolean);
  if (!month) {
    // numeric dd/mm/yyyy or mm/dd/yyyy: assume day-first unless impossible
    const n = added.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{4})/);
    if (!n) return null;
    let [d, m] = [+n[1], +n[2]];
    if (m > 12) [d, m] = [m, d];
    return `${n[3]}-${pad(m)}-${pad(d)}`;
  }
  // strip the time so "9:15:02" never looks like a day
  const noTime = added.replace(/\d{1,2}:\d{2}(:\d{2})?/g, " ").replace(year[0], " ");
  const day = noTime.match(/\b(\d{1,2})\b/);
  return `${year[0]}-${pad(month)}-${pad(day ? Math.min(31, +day[1]) : 1)}`;
}

export function splitTitle(line: string): { book: string; author?: string } {
  const clean = line.replace(/^﻿/, "").trim();
  const m = clean.match(/^(.*)\(([^()]*)\)\s*$/);
  if (!m || !m[1].trim()) return { book: clean };
  let author = m[2].trim();
  // "Thoreau, Henry David" -> "Henry David Thoreau"
  const parts = author.split(",").map((s) => s.trim());
  if (parts.length === 2 && parts[0] && parts[1] && !author.includes(";")) author = `${parts[1]} ${parts[0]}`;
  return { book: m[1].trim(), author: author || undefined };
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").replace(/[^\p{L}\p{N} ]/gu, "").trim();

export function parseClippings(raw: string, year = 2026): KindleResult {
  const blocks = raw.replace(/\r\n?/g, "\n").split(/^=+\s*$/m);
  const out: (HighlightIn & { key: string })[] = [];
  let entries = 0;
  let otherYears = 0;
  let bookmarks = 0;
  let duplicates = 0;

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim());
    while (lines.length && !lines[0]) lines.shift();
    if (lines.length < 2) continue;
    entries++;
    const [titleLine, meta, ...rest] = lines;
    const text = rest.join(" ").replace(/\s+/g, " ").trim();
    const lower = meta.toLowerCase();
    if (/bookmark|lesezeichen|marcador|signet|segnalibro/.test(lower) || !text) {
      bookmarks++;
      continue;
    }
    const date = parseKindleDate(meta);
    if (date && Number(date.slice(0, 4)) !== year) {
      otherYears++;
      continue;
    }
    const { book, author } = splitTitle(titleLine);
    const key = norm(text);
    // Kindle writes a new clipping each time a highlight is extended: keep the longest overlapping one.
    const clash = out.findIndex((o) => o.book === book && (o.key.includes(key) || key.includes(o.key)));
    if (clash >= 0) {
      duplicates++;
      if (key.length > out[clash].key.length) out[clash] = { text, book, author, date: date ?? undefined, key };
      continue;
    }
    out.push({ text, book, author, date: date ?? undefined, key });
  }

  const items: HighlightIn[] = out.map((o) => ({ text: o.text, book: o.book, author: o.author, date: o.date }));
  return { items, entries, otherYears, bookmarks, duplicates, books: new Set(items.map((i) => i.book)).size };
}

export const SAMPLE_CLIPPINGS = `Walden (Thoreau, Henry David)
- Your Highlight on page 12 | Location 180-182 | Added on Sunday, 1 March 2026 09:15:02

Our life is frittered away by detail. Simplicity, simplicity, simplicity!
==========
Meditations (Marcus Aurelius)
- Your Highlight at location 1022-1023 | Added on Tuesday, April 14, 2026 9:41:17 PM

Very little indeed is necessary for living a happy life.
==========
`;
