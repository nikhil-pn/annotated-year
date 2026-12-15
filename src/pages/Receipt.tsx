// The year as a till receipt: every line is a number Postgres counted or a credit the AI Gateway billed.
import { Link, Navigate, useParams } from "react-router-dom";
import { getEdition } from "../api";
import { issueNumber } from "../components/Cover";
import { DESK_LABELS, MON, fmtCredits, modelLabel, monthName, num, roman, smart } from "../lib/format";
import { useAsync, useDocumentTitle } from "../lib/hooks";
import type { Edition } from "../shared/types";
import "../styles/receipt.css";

const W = 34; // characters per line on the till roll

function Row({ l, r, strong }: { l: string; r: string; strong?: boolean }) {
  return (
    <div className={strong ? "rc-row rc-row--strong" : "rc-row"}>
      <span className="rc-row__l">{l}</span>
      <span className="rc-row__dots" aria-hidden="true" />
      <span className="rc-row__r">{r}</span>
    </div>
  );
}

const Rule = ({ heavy }: { heavy?: boolean }) => <div className={heavy ? "rc-rule rc-rule--heavy" : "rc-rule"} aria-hidden="true" />;

/** A barcode drawn from the slug, so every receipt has its own. */
function Barcode({ seed }: { seed: string }) {
  let h = 2166136261;
  const bars: number[] = [];
  for (let i = 0; i < 46; i++) {
    h ^= seed.charCodeAt(i % seed.length) + i;
    h = Math.imul(h, 16777619) >>> 0;
    bars.push(1 + (h % 3));
  }
  let x = 0;
  return (
    <svg className="rc-barcode" viewBox="0 0 220 44" role="img" aria-label={`Barcode for ${seed}`}>
      {bars.map((w, i) => {
        const r = i % 2 === 0 ? <rect key={i} x={x} y={0} width={w * 1.4} height={44} fill="currentColor" /> : null;
        x += w * 1.4 + 1.2;
        return r;
      })}
    </svg>
  );
}

function ReceiptBody({ e }: { e: Edition }) {
  const s = e.stats!;
  const b = e.body!;
  const printed = new Date(e.completedAt ?? e.createdAt);
  const books = new Map<string, { n: number; author: string | null }>();
  for (const h of e.highlights) {
    const k = h.book;
    const cur = books.get(k);
    books.set(k, { n: (cur?.n ?? 0) + (h.kind === "title" ? 0 : 1), author: cur?.author ?? h.author });
  }
  const items = [...books.entries()].sort((a, z) => z[1].n - a[1].n);
  const shown = items.slice(0, 12);
  const sentence = e.highlights.find((h) => h.id === b.sentenceOfTheYear);
  const paid = e.receipts.filter((r) => r.provider !== "cache");
  const cache = e.receipts.find((r) => r.provider === "cache");
  const total = paid.reduce((a, r) => a + r.credits, 0);
  const busiest = s.byMonth.length ? s.byMonth.reduce((a, m) => (m.count > a.count ? m : a), s.byMonth[0]) : null;
  const titlesOnly = e.mode === "titles";

  return (
    <>
      <header className="rc-head">
        <p className="rc-shop">THE ANNOTATED YEAR</p>
        <p>PRESS ROOM ON NETLIFY</p>
        <p>
          VOL. 2026 · NO. {roman(issueNumber(e.slug))}
        </p>
        <p className="rc-small">
          {printed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()}{" "}
          {printed.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} · TILL 01
        </p>
        <p className="rc-small">CUSTOMER: {e.readerName.toUpperCase()}</p>
      </header>
      <Rule heavy />
      <div className="rc-cols rc-small" aria-hidden="true">
        <span>BOOK</span>
        <span>{titlesOnly ? "" : "MARKS"}</span>
      </div>
      <ul className="rc-items">
        {shown.map(([book, v]) => (
          <li key={book}>
            <span className="rc-item__name">
              {book.toUpperCase().slice(0, W)}
              {v.author && <span className="rc-item__by">{v.author}</span>}
            </span>
            <span className="rc-item__n">{titlesOnly ? "1" : v.n}</span>
          </li>
        ))}
        {items.length > shown.length && (
          <li className="rc-small">
            <span className="rc-item__name">+ {items.length - shown.length} MORE BOOKS</span>
            <span className="rc-item__n" />
          </li>
        )}
      </ul>
      <Rule />
      <Row l="PASSAGES" r={num(s.highlights)} />
      <Row l="BOOKS" r={num(s.books)} />
      {s.monthsActive > 0 && <Row l="ACTIVE MONTHS" r={String(s.monthsActive)} />}
      {busiest && busiest.count > 0 && <Row l="BUSIEST MONTH" r={MON[busiest.month - 1].toUpperCase()} />}
      {s.topIdeas[0] && <Row l="TOP IDEA" r={s.topIdeas[0].idea.toUpperCase()} />}
      {s.returningIdea && <Row l="KEPT COMING BACK TO" r={s.returningIdea.idea.toUpperCase()} />}
      {s.turnMonth && <Row l={`THE TURN (${monthName(s.turnMonth.month).toUpperCase().slice(0, 3)})`} r={`${s.turnMonth.from.toUpperCase()} → ${s.turnMonth.to.toUpperCase()}`} />}
      <Rule />
      {sentence && (
        <>
          <p className="rc-label">SENTENCE OF THE YEAR</p>
          <p className="rc-quote">{smart(`"${sentence.text.length > 220 ? sentence.text.slice(0, 217).trimEnd() + "…" : sentence.text}"`)}</p>
          <p className="rc-small rc-right">{sentence.book.toUpperCase()}</p>
          <Rule />
        </>
      )}
      <p className="rc-label">PRINTING COSTS (NETLIFY CREDITS)</p>
      {paid.map((r, i) => (
        <Row key={i} l={`${DESK_LABELS[r.desk].toUpperCase()} · ${modelLabel(r.model).replace(/^Claude /, "").toUpperCase()}`} r={fmtCredits(r.credits)} />
      ))}
      {cache && s.cacheHits > 0 && <Row l={`SHARED CACHE · ${s.cacheHits} FREE`} r="0.00" />}
      <Rule heavy />
      <Row l="TOTAL" r={`${fmtCredits(total)} CR`} strong />
      <Row l="IN DOLLARS" r={`$${(total / 180).toFixed(3)}`} />
      <Row l="CHANGE" r="KEEP IT" />
      <Rule />
      <p className="rc-center rc-small">{b.design.issueName.toUpperCase()}</p>
      <Barcode seed={e.slug} />
      <p className="rc-center rc-small">{e.slug}</p>
      <p className="rc-center rc-thanks">THANK YOU FOR READING</p>
      <p className="rc-center rc-small">NO RETURNS ON UNDERLINES</p>
    </>
  );
}

export default function ReceiptPage() {
  const { slug = "" } = useParams();
  const { data: e, error, loading } = useAsync(() => getEdition(slug), slug);
  useDocumentTitle(e?.body ? `Receipt · ${e.body.title} · The Annotated Year` : "Receipt · The Annotated Year");

  if (loading && !e)
    return (
      <div className="state">
        <p className="label press-dots">Warming up the till</p>
      </div>
    );
  if (error || !e)
    return (
      <div className="state page">
        <div>
          <h1>No receipt for that one.</h1>
          <p>
            <Link to="/e/the-stoic" className="textlink">
              See a sample receipt
            </Link>
          </p>
        </div>
      </div>
    );
  if (e.stage !== "done" || !e.body || !e.stats) return <Navigate to={`/press/${e.slug}`} replace />;

  return (
    <main className="rc-page">
      <div className="rc-slot" aria-hidden="true" />
      <div className="rc-feed">
        <article className="rc-paper" aria-label={`${e.readerName}'s year in reading, as a receipt`}>
          <ReceiptBody e={e} />
        </article>
      </div>
      <nav className="rc-actions no-print" aria-label="Receipt actions">
        <Link to={`/e/${e.slug}`} className="btn btn--small">
          Read the edition
        </Link>
        <button type="button" className="btn btn--small btn--ghost" onClick={() => window.print()}>
          Print receipt
        </button>
        <Link to="/make" className="btn btn--small btn--accent">
          Ring up yours <span className="arrow" aria-hidden="true">→</span>
        </Link>
      </nav>
    </main>
  );
}
