import type { Edition, Receipt } from "../shared/types";
import { credits, makeEdition, type Row } from "./build";

const F = "The Autobiography of Benjamin Franklin";
const FA = "Benjamin Franklin";
const S = "Moral Letters to Lucilius";
const SS = "On the Shortness of Life";
const SA = "Seneca";
const W = "Walden";
const WA = "Henry David Thoreau";
const E = "Self-Reliance";
const EA = "Ralph Waldo Emerson";
const M = "Meditations";
const MA = "Marcus Aurelius";

const rows: Row[] = [
  /* 0 */ ["TEMPERANCE. Eat not to dullness; drink not to elevation.", F, FA, "2026-01-04", ["discipline", "habits", "health"]],
  /* 1 */ ["ORDER. Let all your things have their places; let each part of your business have its time.", F, FA, "2026-01-04", ["discipline", "systems", "time"]],
  /* 2 */ ["RESOLUTION. Resolve to perform what you ought; perform without fail what you resolve.", F, FA, "2026-01-05", ["discipline", "decisions", "habits"]],
  /* 3 */ ["INDUSTRY. Lose no time; be always employ'd in something useful; cut off all unnecessary actions.", F, FA, "2026-01-09", ["discipline", "work", "time"]],
  /* 4 */ ["I was surpris'd to find myself so much fuller of faults than I had imagined; but I had the satisfaction of seeing them diminish.", F, FA, "2026-01-12", ["habits", "humility", "progress"]],
  /* 5 */ ["Nothing, Lucilius, is ours, except time.", S, SA, "2026-02-02", ["time"]],
  /* 6 */ ["Hold every hour in your grasp. Lay hold of to-day's task, and you will not need to depend so much upon to-morrow's. While we are postponing, life speeds by.", S, SA, "2026-02-02", ["time", "discipline", "work"]],
  /* 7 */ ["We are more often frightened than hurt; and we suffer more from imagination than from reality.", S, SA, "2026-02-14", ["fear", "mind"]],
  /* 8 */ ["It is not that we have a short space of time, but that we waste much of it.", SS, SA, "2026-03-01", ["time", "attention"]],
  /* 9 */ ["Life is long if you know how to use it.", SS, SA, "2026-03-03", ["time", "learning"]],
  /* 10 */ ["Each day acquire something which will fortify you against poverty, against death, indeed against other misfortunes as well.", S, SA, "2026-03-19", ["discipline", "learning", "habits"]],
  /* 11 */ ["Everywhere means nowhere.", S, SA, "2026-04-06", ["attention", "discipline"]],
  /* 12 */ ["Dost thou love life? Then do not squander time, for that's the stuff life is made of.", "Poor Richard's Almanack", FA, "2026-04-11", ["time", "discipline"]],
  /* 13 */ ["I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived.", W, WA, "2026-05-02", ["simplicity", "nature", "death"]],
  /* 14 */ ["The mass of men lead lives of quiet desperation.", W, WA, "2026-05-02", ["simplicity", "work", "freedom"]],
  /* 15 */ ["Our life is frittered away by detail. An honest man has hardly need to count more than his ten fingers, or in extreme cases he may add his ten toes, and lump the rest. Simplicity, simplicity, simplicity!", W, WA, "2026-05-06", ["simplicity", "attention"]],
  /* 16 */ ["The cost of a thing is the amount of what I will call life which is required to be exchanged for it, immediately or in the long run.", W, WA, "2026-05-10", ["money", "time", "simplicity"]],
  /* 17 */ ["Most of the luxuries, and many of the so-called comforts of life, are not only not indispensable, but positive hindrances to the elevation of mankind.", W, WA, "2026-05-21", ["simplicity", "money"]],
  /* 18 */ ["I had three chairs in my house; one for solitude, two for friendship, three for society.", W, WA, "2026-06-03", ["solitude", "friendship", "home"]],
  /* 19 */ ["I never found the companion that was so companionable as solitude.", W, WA, "2026-06-07", ["solitude"]],
  /* 20 */ ["Time is but the stream I go a-fishing in. I drink at it; but while I drink I see the sandy bottom and detect how shallow it is.", W, WA, "2026-06-15", ["time", "nature", "simplicity"]],
  /* 21 */ ["Rather than love, than money, than fame, give me truth.", W, WA, "2026-06-29", ["truth", "simplicity"]],
  /* 22 */ ["If one advances confidently in the direction of his dreams, and endeavors to live the life which he has imagined, he will meet with a success unexpected in common hours.", W, WA, "2026-07-08", ["ambition", "courage"]],
  /* 23 */ ["Heaven is under our feet as well as over our heads.", W, WA, "2026-07-12", ["nature", "wonder", "simplicity"]],
  /* 24 */ ["We need the tonic of wildness.", W, WA, "2026-07-25", ["nature", "freedom"]],
  /* 25 */ ["Trust thyself: every heart vibrates to that iron string.", E, EA, "2026-08-09", ["identity", "courage"]],
  /* 26 */ ["A foolish consistency is the hobgoblin of little minds, adored by little statesmen and philosophers and divines.", E, EA, "2026-08-09", ["identity", "change"]],
  /* 27 */ ["To be great is to be misunderstood.", E, EA, "2026-08-17", ["ambition", "identity"]],
  /* 28 */ ["Insist on yourself; never imitate.", E, EA, "2026-08-30", ["identity", "creativity"]],
  /* 29 */ ["Nothing can bring you peace but yourself.", E, EA, "2026-09-04", ["solitude", "identity", "happiness"]],
  /* 30 */ ["Begin the morning by saying to thyself, I shall meet with the busy-body, the ungrateful, arrogant, deceitful, envious, unsocial.", M, MA, "2026-09-20", ["patience", "discipline"]],
  /* 31 */ ["Do not act as if thou wert going to live ten thousand years. Death hangs over thee. While thou livest, while it is in thy power, be good.", M, MA, "2026-09-27", ["death", "time"]],
  /* 32 */ ["Time is like a river made up of the events which happen, and a violent stream; for as soon as a thing has been seen, it is carried away, and another comes in its place, and this will be carried away too.", M, MA, "2026-10-03", ["time", "change"]],
  /* 33 */ ["The best way of avenging thyself is not to become like the wrong doer.", M, MA, "2026-10-11", ["patience", "justice"]],
  /* 34 */ ["Look within. Within is the fountain of good, and it will ever bubble up, if thou wilt ever dig.", M, MA, "2026-10-19", ["solitude", "mind"]],
  /* 35 */ ["Loss is nothing else but change, and change is Nature's delight.", M, MA, "2026-11-02", ["change", "grief", "nature"]],
  /* 36 */ ["Waste no more time arguing about what a good man should be. Be one.", M, MA, "2026-11-08", ["decisions", "time"]],
  /* 37 */ ["Remember this, that very little indeed is necessary for living a happy life.", M, MA, "2026-11-21", ["simplicity", "happiness"]],
  /* 38 */ ["I left the woods for as good a reason as I went there. Perhaps it seemed to me that I had several more lives to live, and could not spare any more time for that one.", W, WA, "2026-12-01", ["change", "time", "decisions"]],
  /* 39 */ ["Note to self, on the second reading: the cabin was never the point. The counting was.", W, WA, "2026-12-06", ["simplicity", "time"], "note"],
];

const receipts: Receipt[] = [
  { desk: "copy", provider: "cache", model: "passage-hash", inputTokens: 0, outputTokens: 0, credits: 0, ms: 38, note: "9 passages already tagged by another reader" },
  { desk: "copy", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 3120, outputTokens: 1480, credits: credits("flash", 3120, 1480), ms: 2140, note: "batch 1 of 3" },
  { desk: "copy", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 2980, outputTokens: 1390, credits: credits("flash", 2980, 1390), ms: 1985, note: "batch 2 of 3" },
  { desk: "copy", provider: "openrouter", model: "deepseek/deepseek-v4-flash", inputTokens: 1840, outputTokens: 862, credits: credits("flash", 1840, 862), ms: 1412, note: "batch 3 of 3" },
  { desk: "editor", provider: "anthropic", model: "claude-sonnet-5-5", inputTokens: 15840, outputTokens: 6120, credits: credits("sonnet", 15840, 6120), ms: 41260, note: "edition and design brief in one call" },
];

export const builder: Edition = makeEdition({
  slug: "the-builder",
  readerName: "The Builder",
  mode: "kindle",
  rows,
  cacheHits: 9,
  receipts,
  quizBest: { score: 4, total: 5 },
  body: {
    title: "Hold Every Hour",
    dek: "A builder's year in forty passages: from Franklin's ledger of virtues to a cabin by a pond, and the slow discovery that the hours were never the problem.",
    editorsLetter: [
      "You began the year with a ledger. In the first week of January you highlighted four of Benjamin Franklin's thirteen virtues in a single sitting, the way a person underlines a gym timetable: order, resolution, industry, temperance. The year you set out to have was a year of better-kept hours.",
      "Then something happened in May. You went to Walden, at least on the page, and stayed for three months. The word you kept returning to stayed the same — time appears in ten of the twelve months of your reading — but the question around it changed. You stopped asking how to spend your hours well and started asking what they cost.",
      "This edition follows that turn. It is set in four chapters, one for each idea your highlights kept circling, and every claim in it is pinned to something you marked. The margins are yours. We only did the typesetting.",
    ],
    chapters: [
      {
        idea: "time",
        kicker: "The idea you kept returning to",
        headline: "Nothing Is Ours Except Time",
        paragraphs: [
          { text: "If one sentence opened your year, it was Seneca's, highlighted on the second of February: nothing is ours except time. You marked the next line too, the one about holding every hour in your grasp, as if to make sure the first was not merely a mood.", cites: [5, 6] },
          { text: "By March you had moved from the letters to the essay, and from scarcity to waste. The problem, Seneca told you, is not that life is short but that we spend it carelessly; and the cure is not more hours but better use of the ones we have. Franklin said the same thing in April, in the plainer language of an almanac.", cites: [8, 9, 12] },
          { text: "What is striking is how the image changes. In the spring time is a possession to be guarded. By June, at the pond, it has become a stream you fish in and can see the bottom of. By October it is Marcus Aurelius's river, carrying everything away. You read the same idea three ways and kept all three.", cites: [20, 32] },
          { text: "And in December, rereading Walden, you highlighted Thoreau leaving the woods because he had several more lives to live. It is the most hopeful sentence about time in your whole year, and you saved it for last.", cites: [38, 31] },
        ],
        pullQuote: 6,
      },
      {
        idea: "discipline",
        kicker: "January, February, March",
        headline: "The Ledger of Virtues",
        paragraphs: [
          { text: "The first quarter of your reading reads like a training plan. Franklin's virtues arrive in the order he listed them, each one a short imperative, each one about doing less of something: less food, less drift, fewer unnecessary actions.", cites: [0, 1, 3] },
          { text: "The passage you lingered on, though, was not a rule but a confession. Franklin kept his little book of faults and was surprised by how many there were, and then pleased to watch them shrink. You highlighted the surprise and the satisfaction in the same line.", cites: [4, 2] },
          { text: "Seneca turned the ledger into a daily practice: acquire one thing each day that will fortify you. By September, Marcus Aurelius had made it a morning ritual — expect the busybody and the ungrateful before breakfast, and be patient with them anyway.", cites: [10, 30] },
        ],
        pullQuote: 4,
      },
      {
        idea: "simplicity",
        kicker: "The month your reading turned: May",
        headline: "Simplify, and Then Simplify Again",
        paragraphs: [
          { text: "In May the vocabulary changed. You arrived at the pond on the second, and in a single sitting you marked both the reason Thoreau went to the woods and his verdict on the rest of us: quiet desperation.", cites: [13, 14] },
          { text: "Four days later came the passage that best explains your year. Our life is frittered away by detail, Thoreau writes, and a person should be able to count on ten fingers. The builder who spent January listing virtues was now being told to stop counting.", cites: [15] },
          { text: "Then the accounting came back in a different currency. The cost of a thing, you highlighted on the tenth of May, is the amount of life it takes. Luxuries became hindrances. Fame, love and money lost out to truth.", cites: [16, 17, 21] },
          { text: "Marcus Aurelius closed the argument in November, in nine words you underlined twice: very little is needed for a happy life. Your own note in December puts it better than we can. The cabin was never the point.", cites: [37, 39] },
        ],
        pullQuote: 16,
      },
      {
        idea: "solitude",
        kicker: "Summer into autumn",
        headline: "One Chair for Solitude",
        paragraphs: [
          { text: "Thoreau kept three chairs: one for solitude, two for friendship, three for society. You highlighted the arrangement in June and, four days later, his confession that solitude was the best company he ever kept.", cites: [18, 19] },
          { text: "In August you went looking for what to do in that first chair. Emerson's answer was blunt — trust yourself, insist on yourself, never imitate — and you took it in four highlights across three weeks.", cites: [25, 28] },
          { text: "By autumn the instruction had turned inward, gentler. Nothing can bring you peace but yourself, Emerson said; look within, said Marcus Aurelius, where the fountain of good keeps rising if you keep digging. It is the quietest chapter of your year, and the one with the fewest pages turned.", cites: [29, 34] },
        ],
        pullQuote: 19,
      },
    ],
    sentenceOfTheYear: 16,
    sentenceWhy:
      "It turned every other passage in your year into arithmetic: hours on one side of the ledger, a life on the other. You marked it in May and the rest of your reading reads like a response to it.",
    quiz: [
      { kind: "cloze", prompt: "Nothing, Lucilius, is ours, except ____.", options: ["virtue", "time", "reason", "the present"], answer: 1, cite: 5 },
      { kind: "source", prompt: "Who wrote: “The cost of a thing is the amount of what I will call life which is required to be exchanged for it”?", options: ["Seneca", "Benjamin Franklin", "Henry David Thoreau", "Ralph Waldo Emerson"], answer: 2, cite: 16 },
      { kind: "cloze", prompt: "I had three chairs in my house; one for ____, two for friendship, three for society.", options: ["reading", "solitude", "work", "silence"], answer: 1, cite: 18 },
      { kind: "source", prompt: "Which book gave you “Everywhere means nowhere”?", options: ["Meditations", "Self-Reliance", "Moral Letters to Lucilius", "Walden"], answer: 2, cite: 11 },
      { kind: "cloze", prompt: "Loss is nothing else but change, and change is Nature's ____.", options: ["law", "gift", "rhythm", "delight"], answer: 3, cite: 35 },
    ],
    design: {
      palette: "oxblood",
      layout: "classic",
      ornament: "weave",
      issueName: "The Time Issue",
      coverLines: [
        "Franklin's ledger, kept for a season",
        "Three months at Walden Pond",
        "What the Stoics knew about mornings",
        "The sentence that cost a life",
      ],
    },
  },
});

// The statistics desk's own definition of the turn (dominant idea shifts for good) lands on May for this reader.
builder.stats!.turnMonth = { month: 5, from: "discipline", to: "simplicity" };
