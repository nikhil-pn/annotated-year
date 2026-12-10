// Offline stand-ins for the three AI desks, used only when MOCK_AI=1 (local dev before the gateway exists).
// Deterministic, so the rest of the pipeline (SQL stats, polling, rendering) can be tested for free.
import { IDEAS, PALETTES, LAYOUTS, ORNAMENTS, type EditionBody, type EditionStats, type HighlightIn, type Receipt } from "../../src/shared/types";
import type { HL } from "./editor";

const mockReceipt = (desk: Receipt["desk"], note: string): Receipt => ({ desk, provider: "mock", model: "mock", inputTokens: 0, outputTokens: 0, credits: 0, ms: 1, note });

function h32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Ideas by keyword where a word of the vocabulary (or its stem) appears, else by hash. */
function ideasFor(text: string): string[] {
  const t = text.toLowerCase();
  const hits = IDEAS.filter((i) => t.includes(i.slice(0, Math.max(4, i.length - 2))));
  if (hits.length) return hits.slice(0, 2);
  const h = h32(text);
  return [IDEAS[h % IDEAS.length], IDEAS[(h >>> 8) % IDEAS.length]];
}

export function mockTags(batch: { hash: string; text: string; book: string }[]) {
  const items = batch.map((r, i) => ({ i, ideas: ideasFor(r.text + " " + r.book), tone: "reflective", author: null, gist: r.hash.startsWith("title:") ? `A book about ${ideasFor(r.book)[0]}.` : null }));
  return { items, receipt: mockReceipt("copy", "mock tagging") };
}

export function mockSorted(raw: string) {
  const items: HighlightIn[] = raw
    .split(/\n{2,}|\r\n\r\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .slice(0, 300)
    .map((block) => {
      const m = block.match(/^(.*?)\s+[—-]{1,2}\s+(.+)$/s);
      return m ? { text: m[1].replace(/^["“]|["”]$/g, ""), book: m[2].trim() } : { text: block, book: "Untitled" };
    });
  return { items, receipt: mockReceipt("sorting", "mock sorting") };
}

export function mockBody(h: HL[], stats: EditionStats, readerName: string): { body: EditionBody; receipt: Receipt } {
  const seed = h32(readerName + stats.highlights);
  const top = stats.topIdeas.slice(0, 4);
  const pick = (idea: string) => h.filter((x) => x.ideas?.includes(idea));
  const body: EditionBody = {
    title: `The Year ${readerName} Read About ${top[0]?.idea ?? "Everything"}`,
    dek: `A mock edition: ${stats.highlights} highlights from ${stats.books} books, set without an editor.`,
    editorsLetter: [
      `This is a mock edition, printed locally with MOCK_AI=1. Every number in it came from Postgres; the words are placeholders.`,
      `You read ${stats.books} books and marked ${stats.highlights} passages across ${stats.monthsActive} months.`,
    ],
    chapters: top.map((t, ci) => {
      const items = pick(t.idea);
      return {
        idea: t.idea,
        kicker: `Chapter ${ci + 1}`,
        headline: `On ${t.idea}`,
        paragraphs: [
          { text: `You came back to ${t.idea} ${t.count} times, in ${t.months} different months. This paragraph would be written by the editor.`, cites: items.slice(0, 2).map((x) => x.idx) },
          { text: `A second paragraph about ${t.idea}, citing the passages it draws on, so the citation rendering can be tested.`, cites: items.slice(2, 4).map((x) => x.idx) },
        ],
        pullQuote: items[0]?.idx ?? 0,
      };
    }),
    sentenceOfTheYear: stats.longest?.id ?? 0,
    sentenceWhy: "In a real edition the editor explains this choice.",
    quiz: [],
    design: {
      palette: PALETTES[seed % PALETTES.length],
      layout: LAYOUTS[(seed >>> 4) % LAYOUTS.length],
      ornament: ORNAMENTS[(seed >>> 8) % ORNAMENTS.length],
      coverLines: top.slice(0, 3).map((t) => `On ${t.idea}`),
      issueName: `The ${(top[0]?.idea ?? "year").replace(/^./, (c) => c.toUpperCase())} Issue`,
    },
  };
  return { body, receipt: mockReceipt("editor", "mock editor") };
}
