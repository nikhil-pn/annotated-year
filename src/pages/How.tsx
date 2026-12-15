import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getEdition, getStatus, type PressStatus } from "../api";
import { Receipts } from "../components/Colophon";
import { Cover } from "../components/Cover";
import { Film } from "../components/Film";
import { SQL_SNIPPETS } from "../content/sql";
import { PALETTE } from "../lib/palettes";
import { useDocumentTitle, useReveal } from "../lib/hooks";
import { LAYOUTS, type Edition } from "../shared/types";
import "../styles/pages.css";

const PIPE = [
  { step: "Your browser", prim: "Client", what: "Parses My Clippings.txt locally. Only passage text, book, author and date are sent." },
  { step: "Sorting desk", prim: "AI Gateway", what: "Pasted text only: a small model turns loose notes into rows." },
  { step: "Copy desk", prim: "AI Gateway + Database", what: "Three ideas per passage from a fixed list. Cached by passage hash, shared across readers." },
  { step: "Statistics desk", prim: "Netlify Database", what: "Postgres computes every number: months, ideas, the turn, the top book." },
  { step: "Editor-in-chief", prim: "AI Gateway", what: "Claude Sonnet 5.5 writes the issue and the design brief in one call, citing passage ids." },
  { step: "Art director", prim: "Client", what: "The cover is drawn as SVG from the ideas-by-month table. No image model, no image credits." },
];

const PRIMITIVES = [
  ["Netlify Functions", "The API: create an edition, poll it, file a quiz score, read the Commons. The press runs as a background job so no request waits on a model."],
  ["Netlify AI Gateway", "One keyless route to three providers. The copy desk uses DeepSeek V4 Flash through OpenRouter, the editor uses Claude, and every call returns token usage for the receipts."],
  ["Netlify Database (Postgres)", "Readers, editions, passages, the shared tag cache, quiz scores and the Commons. It is also the statistics desk: the numbers in every edition are SQL."],
  ["Netlify CDN", "This React app, the fonts and every edition URL. Editions are permanent links you can share and print."],
];

const GUARDS = [
  ["Credit kill-switch", "The press keeps a running total of credits spent this month. Near the free plan's limit it closes new editions and says so; the samples stay open."],
  ["Daily Sonnet budget", "After a fixed number of full editions a day, the editor's desk falls back to Claude Haiku 5.5 and prints a pocket edition. The colophon says which model it got."],
  ["No racing the budget", "The editor's model is fixed the moment an edition is admitted, and every edition still on the press reserves its worst-case credits. Twenty editions started in the same second can't all slip under the cap."],
  ["Per-reader and site-wide limits", "A few editions per hour per address (IPv6 counted per /64), and a ceiling for the whole site per hour. Enough to try twice, not enough to run up a bill."],
  ["Shared tag cache", "A passage is tagged once, ever. When a second reader highlights the same sentence, the copy desk reads the tags from Postgres for nothing."],
  ["Hard caps", "At most a few hundred passages per edition, a representative set picked in SQL. No call runs longer than a minute."],
];

export default function How() {
  useDocumentTitle("How it's made · The Annotated Year");
  const [e, setE] = useState<Edition | null>(null);
  const [status, setStatus] = useState<PressStatus | null>(null);
  useEffect(() => {
    getEdition("the-builder").then(setE, () => {});
    getStatus().then(setStatus, () => {});
  }, []);
  useReveal([!!e]);

  return (
    <div className="how page">
      <header className="pagehead">
        <p className="label label--accent">How it's made</p>
        <h1 className="pagehead__title">
          A press room, <em>built from Netlify primitives</em>
        </h1>
        <p className="pagehead__dek">
          Cheap models do the bulk work, Postgres does the counting, one expensive call does the writing, and the browser does the drawing. Every edition prints
          its own receipts.
        </p>
      </header>

      <section aria-label="The one-minute film" className="howsec howsec--film">
        <Film />
      </section>

      <section aria-labelledby="pipe-h" className="howsec">
        <h2 id="pipe-h" className="block-title">
          The pipeline
        </h2>
        <ol className="pipe">
          {PIPE.map((p, i) => (
            <li key={p.step} className="pipe__step" data-reveal style={{ transitionDelay: `${i * 70}ms` }}>
              <span className="pipe__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="pipe__prim label">{p.prim}</span>
              <span className="pipe__name">{p.step}</span>
              <span className="pipe__what">{p.what}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="prim-h" className="howsec">
        <h2 id="prim-h" className="block-title">
          Which primitive does what
        </h2>
        <dl className="prims">
          {PRIMITIVES.map(([k, v]) => (
            <div key={k} data-reveal>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="guards-h" className="howsec" id="guards">
        <h2 id="guards-h" className="block-title">
          The guards
        </h2>
        <p className="block-sub">The whole thing runs on a free plan of 300 credits. These keep it that way.</p>
        {status && (
          <p className="guard-live" data-reveal>
            <span className="label label--accent">Live</span> {status.message}
            {typeof status.creditsSpentThisMonth === "number" && typeof status.creditBudget === "number" && (
              <>
                {" "}
                · {status.creditsSpentThisMonth.toFixed(1)} of {status.creditBudget} credits spent this month
                <span className="guard-live__bar" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, (status.creditsSpentThisMonth / status.creditBudget) * 100)}%` }} />
                </span>
              </>
            )}
          </p>
        )}
        <ol className="guards">
          {GUARDS.map(([k, v], i) => (
            <li key={k} data-reveal>
              <span className="guards__n">{String.fromCharCode(97 + i)}</span>
              <p>
                <strong>{k}.</strong> {v}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="sql-h" className="howsec" id="sql">
        <h2 id="sql-h" className="block-title">
          The numbers are SQL
        </h2>
        <p className="block-sub">No model ever produces a figure that appears in an edition. These are the queries.</p>
        <div className="sqls">
          {SQL_SNIPPETS.map((s) => (
            <figure key={s.id} className="sql" data-reveal>
              <figcaption>
                <span className="sql__title">{s.title}</span>
                <span className="sql__note">{s.note}</span>
              </figcaption>
              <pre>
                <code>{s.sql}</code>
              </pre>
            </figure>
          ))}
        </div>
      </section>

      {e && (
        <section aria-labelledby="design-h" className="howsec">
          <h2 id="design-h" className="block-title">
            One brief, 128 covers
          </h2>
          <p className="block-sub">
            The art director returns a palette, a layout and an ornament. Here is The Builder's year set in all four layouts, each in a different ink.
          </p>
          <div className="layouts">
            {LAYOUTS.map((l, i) => (
              <figure key={l} data-reveal style={{ transitionDelay: `${i * 70}ms` }}>
                <Cover edition={e} layout={l} palette={(["oxblood", "moss", "plum", "graphite"] as const)[i]} ornament={(["weave", "bars", "stars", "rings"] as const)[i]} mini headingLevel="p" />
                <figcaption className="label">{l}</figcaption>
              </figure>
            ))}
          </div>
          <ul className="swatches" aria-label="The eight inks">
            {Object.entries(PALETTE).map(([k, p]) => (
              <li key={k}>
                <span className="swatch" style={{ background: p.accent, boxShadow: `inset 0 0 0 6px ${p.paper}` }} />
                <span className="label">{p.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {e && (
        <section aria-labelledby="receipt-h" className="howsec">
          <h2 id="receipt-h" className="block-title">
            A real receipt
          </h2>
          <p className="block-sub">The colophon of The Builder's edition: what each desk used and what it cost.</p>
          <Receipts receipts={e.receipts} />
          <p className="howsec__more">
            <Link to="/e/the-builder#colophon" className="textlink">
              See it in the edition
            </Link>
          </p>
        </section>
      )}
    </div>
  );
}
