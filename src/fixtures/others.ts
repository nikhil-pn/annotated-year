import type { Edition, Receipt } from "../shared/types";
import { credits, makeEdition, type Row } from "./build";

/* ------------------------------------------------------------------ The Novelist (paste mode) */

const MM = "Middlemarch";
const GE = "George Eliot";
const PP = "Pride and Prejudice";
const JA = "Jane Austen";
const RO = "A Room of One's Own";
const VW = "Virginia Woolf";

const novelistRows: Row[] = [
  /* 0 */ ["Mrs. Dalloway said she would buy the flowers herself.", "Mrs. Dalloway", VW, "2026-01-11", ["writing", "freedom"]],
  /* 1 */ ["It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.", PP, JA, "2026-02-03", ["humor", "money", "love"]],
  /* 2 */ ["I declare after all there is no enjoyment like reading!", PP, JA, "2026-02-09", ["leisure", "happiness"]],
  /* 3 */ ["A woman must have money and a room of her own if she is to write fiction.", RO, VW, "2026-03-08", ["writing", "money", "freedom"]],
  /* 4 */ ["Lock up your libraries if you like; but there is no gate, no lock, no bolt that you can set upon the freedom of my mind.", RO, VW, "2026-03-08", ["freedom", "mind", "writing"]],
  /* 5 */ ["I would venture to guess that Anon, who wrote so many poems without signing them, was often a woman.", RO, VW, "2026-03-22", ["writing", "history", "identity"]],
  /* 6 */ ["I am no bird; and no net ensnares me: I am a free human being with an independent will.", "Jane Eyre", "Charlotte Brontë", "2026-04-17", ["freedom", "identity", "courage"]],
  /* 7 */ ["Reader, I married him.", "Jane Eyre", "Charlotte Brontë", "2026-05-02", ["love", "writing"]],
  /* 8 */ ["Heaven knows we need never be ashamed of our tears, for they are rain upon the blinding dust of earth, overlying our hard hearts.", "Great Expectations", "Charles Dickens", "2026-06-14", ["grief", "kindness"]],
  /* 9 */ ["Suffering has been stronger than all other teaching, and has taught me to understand what your heart used to be.", "Great Expectations", "Charles Dickens", "2026-07-01", ["grief", "learning", "love"]],
  /* 10 */ ["What do we live for, if it is not to make life less difficult to each other?", MM, GE, "2026-08-19", ["kindness", "community"]],
  /* 11 */ ["It is a narrow mind which cannot look at a subject from various points of view.", MM, GE, "2026-09-05", ["mind", "humility"]],
  /* 12 */ ["If we had a keen vision and feeling of all ordinary human life, it would be like hearing the grass grow and the squirrel's heart beat, and we should die of that roar which lies on the other side of silence.", MM, GE, "2026-10-12", ["attention", "wonder", "kindness"]],
  /* 13 */ ["For the growing good of the world is partly dependent on unhistoric acts; and that things are not so ill with you and me as they might have been, is half owing to the number who lived faithfully a hidden life, and rest in unvisited tombs.", MM, GE, "2026-11-28", ["kindness", "history", "community"]],
];

const novelistReceipts: Receipt[] = [
  { desk: "sorting", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 2210, outputTokens: 1640, credits: credits("flash", 2210, 1640), ms: 2380, note: "loose paste into 14 rows" },
  { desk: "copy", provider: "cache", model: "passage-hash", inputTokens: 0, outputTokens: 0, credits: 0, ms: 31, note: "3 passages already tagged by another reader" },
  { desk: "copy", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 1920, outputTokens: 940, credits: credits("flash", 1920, 940), ms: 1610 },
  { desk: "editor", provider: "anthropic", model: "claude-sonnet-5-5", inputTokens: 9120, outputTokens: 4980, credits: credits("sonnet", 9120, 4980), ms: 33420, note: "edition and design brief in one call" },
];

export const novelist: Edition = makeEdition({
  slug: "the-novelist",
  readerName: "The Novelist",
  mode: "paste",
  rows: novelistRows,
  cacheHits: 3,
  receipts: novelistReceipts,
  createdAt: "2026-12-08T20:05:44.000Z",
  body: {
    title: "A Room, a Roar, a Hidden Life",
    dek: "Fourteen sentences that taught a novelist where fiction comes from: money, a locked door, and the people nobody writes about.",
    editorsLetter: [
      "Your year began with a woman buying flowers and ended at an unvisited tomb. In between you read like a novelist reads, which is to say you highlighted the sentences that do the most work in the fewest words.",
      "The idea you kept returning to was freedom, but not the grand kind. It was a room, a lock, an income, a bird that refuses the net. By autumn it had turned into something gentler: George Eliot's insistence that most of the good in the world is done by people no one remembers.",
    ],
    chapters: [
      {
        idea: "freedom",
        kicker: "The idea you kept returning to",
        headline: "No Gate, No Lock, No Bolt",
        paragraphs: [
          { text: "In March you highlighted Woolf twice in one afternoon: first the practical claim, that fiction requires money and a room; then the defiant one, that no lock can be set upon the freedom of a mind.", cites: [3, 4] },
          { text: "A month later Jane Eyre said the same thing in the first person, and you marked it: no net ensnares me. You read it, we think, as a sentence about writing as much as about marriage.", cites: [6, 7] },
        ],
        pullQuote: 4,
      },
      {
        idea: "grief",
        kicker: "Midsummer",
        headline: "Rain on the Blinding Dust",
        paragraphs: [
          { text: "In June and July your reading went quiet and wet. Dickens gave you permission not to be ashamed of tears, and then the harder lesson that suffering teaches what nothing else can.", cites: [8, 9] },
        ],
        pullQuote: 8,
      },
      {
        idea: "kindness",
        kicker: "The month your reading turned: August",
        headline: "The Roar on the Other Side of Silence",
        paragraphs: [
          { text: "Middlemarch arrived in August and stayed until the end of November. You marked its plainest question first: what do we live for, if not to make life less difficult for each other?", cites: [10, 11] },
          { text: "Then its two most famous passages, three months apart: the roar of ordinary life that would kill us if we could hear it, and the hidden lives on which the growing good of the world depends. It is a fitting place for a novelist to end a year.", cites: [12, 13] },
        ],
        pullQuote: 13,
      },
    ],
    sentenceOfTheYear: 13,
    sentenceWhy: "It is the last thing you highlighted, and it quietly answers the first: the flowers, the room and the tears all belong to unhistoric lives.",
    quiz: [
      { kind: "cloze", prompt: "A woman must have money and a ____ of her own if she is to write fiction.", options: ["voice", "room", "name", "year"], answer: 1, cite: 3 },
      { kind: "source", prompt: "Who wrote “I am no bird; and no net ensnares me”?", options: ["Jane Austen", "George Eliot", "Charlotte Brontë", "Virginia Woolf"], answer: 2, cite: 6 },
      { kind: "cloze", prompt: "I declare after all there is no enjoyment like ____!", options: ["dancing", "reading", "writing", "travel"], answer: 1, cite: 2 },
      { kind: "source", prompt: "Which book gave you the roar “on the other side of silence”?", options: ["Middlemarch", "Great Expectations", "Mrs. Dalloway", "Jane Eyre"], answer: 0, cite: 12 },
      { kind: "cloze", prompt: "The growing good of the world is partly dependent on ____ acts.", options: ["heroic", "unhistoric", "small", "private"], answer: 1, cite: 13 },
    ],
    design: {
      palette: "sea",
      layout: "monolith",
      ornament: "rings",
      issueName: "The Freedom Issue",
      coverLines: ["Woolf's room, measured", "Why Jane Eyre is not a bird", "Middlemarch, slowly"],
    },
  },
});
novelist.stats!.turnMonth = { month: 8, from: "freedom", to: "kindness" };

/* ------------------------------------------------------------------ The Skeptic (titles mode) */

const skepticRows: Row[] = [
  /* 0 */ ["A wise man proportions his belief to the evidence. Underlined twice.", "An Enquiry Concerning Human Understanding", "David Hume", "2026-01-01", ["reason", "belief", "truth"], "title"],
  /* 1 */ ["Reason is the slave of the passions. Annoyed me for weeks, which is how I knew it was right.", "A Treatise of Human Nature", "David Hume", "2026-02-01", ["reason", "desire", "mind"], "title"],
  /* 2 */ ["Que sais-je? Kept the motto on an index card all spring.", "Essays", "Michel de Montaigne", "2026-03-01", ["humility", "truth", "identity"], "title"],
  /* 3 */ ["Doubt everything once, properly, and then get on with breakfast.", "Meditations on First Philosophy", "René Descartes", "2026-04-01", ["reason", "belief"], "title"],
  /* 4 */ ["Silencing one dissenter robs everyone, even the people who were right.", "On Liberty", "John Stuart Mill", "2026-05-01", ["freedom", "truth", "justice"], "title"],
  /* 5 */ ["If men were angels, no government would be necessary.", "The Federalist Papers", "Madison, Hamilton and Jay", "2026-06-01", ["power", "justice", "systems"], "title"],
  /* 6 */ ["Solitary, poor, nasty, brutish, and short. Funnier than I expected.", "Leviathan", "Thomas Hobbes", "2026-07-01", ["power", "humor", "systems"], "title"],
  /* 7 */ ["Safer to be feared than loved. I disagree, but cannot prove it.", "The Prince", "Niccolò Machiavelli", "2026-08-01", ["power", "leadership", "strategy"], "title"],
  /* 8 */ ["We must cultivate our garden. The only conclusion of the year I fully trust.", "Candide", "Voltaire", "2026-10-01", ["simplicity", "work", "humor"], "title"],
  /* 9 */ ["Read it in winter; argued with it all year.", "The Gay Science", "Friedrich Nietzsche", "2026-11-01", ["belief", "faith", "truth"], "title"],
  /* 10 */ ["That it is a kind of comfort to be told how little we know.", "Essays", "Michel de Montaigne", "2026-12-01", ["humility", "happiness"], "title"],
];

const skepticReceipts: Receipt[] = [
  { desk: "copy", provider: "cache", model: "passage-hash", inputTokens: 0, outputTokens: 0, credits: 0, ms: 22, note: "2 notes already tagged by another reader" },
  { desk: "copy", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 1480, outputTokens: 702, credits: credits("flash", 1480, 702), ms: 1290 },
  { desk: "editor", provider: "anthropic", model: "claude-haiku-5-5", inputTokens: 7340, outputTokens: 4210, credits: credits("haiku", 7340, 4210), ms: 18900, note: "pocket edition: the daily Sonnet budget was used up" },
];

export const skeptic: Edition = makeEdition({
  slug: "the-skeptic",
  readerName: "The Skeptic",
  mode: "titles",
  rows: skepticRows,
  cacheHits: 2,
  receipts: skepticReceipts,
  createdAt: "2026-12-09T08:12:03.000Z",
  body: {
    title: "Proportion Your Belief",
    dek: "Eleven books, one index card and a year spent arguing with the dead about what can be known.",
    editorsLetter: [
      "You read eleven books this year and told us one thing about each. Taken together, those eleven lines are a single argument with yourself about evidence, power and how much anyone can know.",
      "You started with Hume, which is like starting a diet with a fast. By summer you had moved from what we can know to who gets to decide, and by December, by way of a garden, you had made your peace with knowing less.",
    ],
    chapters: [
      {
        idea: "reason",
        kicker: "The idea you kept returning to",
        headline: "The Slave of the Passions",
        paragraphs: [
          { text: "Your first note of the year was Hume's rule of evidence, underlined twice. Your second was Hume undercutting it: reason serves the passions. You said it annoyed you for weeks. That is the most honest sentence in your year.", cites: [0, 1] },
          { text: "Descartes arrived in April as a kind of reply. Doubt everything once, you wrote, then get on with breakfast.", cites: [3, 2] },
        ],
        pullQuote: 0,
      },
      {
        idea: "power",
        kicker: "The month your reading turned: June",
        headline: "If Men Were Angels",
        paragraphs: [
          { text: "From June to August the question changed from knowledge to power. The Federalist, Hobbes and Machiavelli, read in that order, as if you were building a case and then cross-examining it.", cites: [5, 6, 7] },
        ],
        pullQuote: 5,
      },
      {
        idea: "humility",
        kicker: "The year's conclusion",
        headline: "Cultivate Your Garden",
        paragraphs: [
          { text: "You ended where Voltaire ended, in a garden, and where Montaigne began, with a question. It is a kind of comfort, you wrote in December, to be told how little we know.", cites: [8, 10] },
        ],
        pullQuote: 8,
      },
    ],
    sentenceOfTheYear: 0,
    sentenceWhy: "Everything else you read this year was weighed on this scale, including, eventually, Hume himself.",
    quiz: [
      { kind: "cloze", prompt: "A wise man proportions his ____ to the evidence.", options: ["belief", "speech", "wealth", "doubt"], answer: 0, cite: 0 },
      { kind: "source", prompt: "Who told you we must cultivate our garden?", options: ["Montaigne", "Voltaire", "Hume", "Mill"], answer: 1, cite: 8 },
      { kind: "source", prompt: "Which book held “If men were angels”?", options: ["Leviathan", "On Liberty", "The Federalist Papers", "The Prince"], answer: 2, cite: 5 },
      { kind: "cloze", prompt: "Reason is the slave of the ____.", options: ["passions", "senses", "state", "habits"], answer: 0, cite: 1 },
      { kind: "source", prompt: "Whose motto was “Que sais-je?”", options: ["Descartes", "Nietzsche", "Montaigne", "Hobbes"], answer: 2, cite: 2 },
    ],
    design: {
      palette: "saffron",
      layout: "grid",
      ornament: "stars",
      issueName: "The Doubt Issue",
      coverLines: ["Hume, underlined twice", "Three books on power, cross-examined", "A garden, at last"],
    },
  },
});
skeptic.stats!.turnMonth = { month: 6, from: "reason", to: "power" };
