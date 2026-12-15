// The finished edition as a little book that opens itself: cover, then the year in numbers beside the
// contents, then the editor's letter beside chapter one. Pages are plain JSX sized in cqi units.
import type { CSSProperties } from "react";
import { cap, MONTHS, roman, smart } from "../lib/format";
import { paletteVars } from "../lib/palettes";
import type { Edition } from "../shared/types";
import { BookFlip } from "./BookFlip";
import { Cover } from "./Cover";

const page: CSSProperties = {
  position: "absolute",
  inset: 0,
  padding: "9cqi 8cqi 8cqi 10cqi",
  display: "flex",
  flexDirection: "column",
  gap: "3cqi",
  fontFamily: "var(--serif)",
  color: "var(--ink)",
  overflow: "hidden",
};
const kicker: CSSProperties = {
  margin: 0,
  fontFamily: "var(--sans)",
  fontWeight: 600,
  fontSize: "2.5cqi",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--accent)",
};
const folio: CSSProperties = { position: "absolute", bottom: "5cqi", left: "10cqi", right: "8cqi", display: "flex", justifyContent: "space-between", fontFamily: "var(--sans)", fontSize: "2.1cqi", color: "var(--ink-3)" };

function Numbers({ e }: { e: Edition }) {
  const s = e.stats!;
  const big: CSSProperties = { fontFamily: "var(--display)", fontSize: "15cqi", lineHeight: 0.9, letterSpacing: "-0.03em", color: "var(--accent)" };
  const small: CSSProperties = { margin: "1cqi 0 0", fontFamily: "var(--sans)", fontSize: "2.6cqi", fontWeight: 550, color: "var(--ink-2)" };
  const top = s.topIdeas.slice(0, 4);
  const max = Math.max(1, ...top.map((t) => t.count));
  return (
    <div style={page}>
      <p style={kicker}>The year in numbers</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5cqi 4cqi", marginTop: "2cqi" }}>
        {[
          [s.highlights, "passages"],
          [s.books, s.books === 1 ? "book" : "books"],
          [s.monthsActive, s.monthsActive === 1 ? "month" : "months"],
          [e.body!.chapters.length, "chapters"],
        ].map(([n, l]) => (
          <div key={String(l)}>
            <div style={big}>{n}</div>
            <p style={small}>{l}</p>
          </div>
        ))}
      </div>
      <div style={{ marginTop: "auto", display: "grid", gap: "2.2cqi" }}>
        {top.map((t) => (
          <div key={t.idea} style={{ display: "grid", gridTemplateColumns: "22cqi 1fr", alignItems: "center", gap: "3cqi" }}>
            <span style={{ fontFamily: "var(--sans)", fontSize: "2.6cqi", fontWeight: 550 }}>{cap(t.idea)}</span>
            <span style={{ height: "2.2cqi", borderRadius: "1cqi", background: "var(--ink)", width: `${(t.count / max) * 100}%`, opacity: 0.85 }} />
          </div>
        ))}
        {s.turnMonth && (
          <p style={{ margin: "2cqi 0 0", fontStyle: "italic", fontSize: "3.1cqi", color: "var(--ink-2)" }}>
            In {MONTHS[s.turnMonth.month - 1]}, {s.turnMonth.from} gave way to {s.turnMonth.to}.
          </p>
        )}
      </div>
    </div>
  );
}

function Contents({ e }: { e: Edition }) {
  return (
    <div style={page}>
      <p style={kicker}>In this issue</p>
      <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: "3.2cqi" }}>
        {e.body!.chapters.map((c, i) => (
          <li key={i} style={{ display: "grid", gridTemplateColumns: "8cqi 1fr", borderTop: "1px solid color-mix(in srgb, currentColor 22%, transparent)", paddingTop: "2.4cqi" }}>
            <span style={{ fontFamily: "var(--display)", fontSize: "3.4cqi", color: "var(--accent)" }}>{roman(i + 1)}</span>
            <span style={{ fontFamily: "var(--display)", fontSize: "4.8cqi", lineHeight: 1.05 }}>{c.headline}</span>
          </li>
        ))}
      </ol>
      <p style={{ margin: "auto 0 0", fontStyle: "italic", fontSize: "3cqi", color: "var(--ink-2)" }}>Plus the sentence of the year, a quiz, and every passage.</p>
    </div>
  );
}

function Letter({ e }: { e: Edition }) {
  const first = e.body!.editorsLetter.slice(0, 2).join(" ");
  return (
    <div style={page}>
      <p style={kicker}>From the editor</p>
      <p style={{ margin: 0, fontFamily: "var(--display)", fontSize: "7cqi", lineHeight: 1 }}>Dear {e.readerName.replace(/^the\s+/i, "")},</p>
      <p style={{ margin: 0, fontSize: "3.3cqi", lineHeight: 1.5 }}>{smart(clip(first, 760))}</p>
      <p style={{ margin: "auto 0 6cqi", fontStyle: "italic", fontSize: "3.4cqi" }}>The Editors</p>
      <div style={folio}>
        <span>The Annotated Year</span>
        <span>4</span>
      </div>
    </div>
  );
}

function ChapterOne({ e }: { e: Edition }) {
  const c = e.body!.chapters[0];
  if (!c) return null;
  return (
    <div style={page}>
      <p style={kicker}>Chapter I · {cap(c.idea)}</p>
      <h2 style={{ margin: 0, fontFamily: "var(--display)", fontWeight: 450, fontSize: "8cqi", lineHeight: 0.95, letterSpacing: "-0.02em" }}>{c.headline}</h2>
      {c.paragraphs.slice(0, 2).map((p, i) => (
        <p key={i} style={{ margin: 0, fontSize: "3.2cqi", lineHeight: 1.5 }}>
          {smart(clip(p.text, i === 0 ? 420 : 300))}
        </p>
      ))}
      <div style={folio}>
        <span>{e.body!.design.issueName}</span>
        <span>5</span>
      </div>
    </div>
  );
}

function clip(s: string, n: number) {
  return s.length > n ? s.slice(0, s.lastIndexOf(" ", n - 1)) + "…" : s;
}

export function EditionBook({ e, autoPlay }: { e: Edition; autoPlay: boolean }) {
  return (
    <BookFlip
      aria-label={`${e.body!.title}, as a book`}
      style={{ ...paletteVars(e.body!.design.palette), maxWidth: 1040, marginInline: "auto" }}
      front={<Cover edition={e} headingLevel="h1" />}
      insideCover={<Numbers e={e} />}
      pages={[<Contents key="c" e={e} />, <ChapterOne key="o" e={e} />]}
      backs={[<Letter key="l" e={e} />]}
      labels={["The cover", "Contents", "Chapter one"]}
      autoPlay={autoPlay}
      startDelay={2600}
      dwell={2600}
    />
  );
}
