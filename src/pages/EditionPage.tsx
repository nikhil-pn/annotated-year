import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { ApiError, getEdition, getNeighbor } from "../api";
import { Colophon } from "../components/Colophon";
import { Cover, issueNumber } from "../components/Cover";
import { EditionBook } from "../components/EditionBook";
import { Quiz, truncate } from "../components/Quiz";
import { YearInNumbers } from "../components/YearInNumbers";
import { cap, fmtDate, modelLabel, noWidow, roman, smart } from "../lib/format";
import { useAsync, useDocumentTitle, useReveal } from "../lib/hooks";
import { paletteVars } from "../lib/palettes";
import type { Chapter, Edition, HighlightOut, Neighbor } from "../shared/types";
import "../styles/edition.css";
import "../styles/print.css";

const sup = (n: number) => String(n);

function Folio({ e, page, section }: { e: Edition; page: number; section: string }) {
  return (
    <div className="folio" aria-hidden="true">
      <span>The Annotated Year</span>
      <span className="folio__mid">{section}</span>
      <span>
        {e.body!.design.issueName} · {page}
      </span>
    </div>
  );
}

function Note({ n, h, id }: { n: number; h: HighlightOut; id: string }) {
  return (
    <li className="note" id={id}>
      <span className="note__n">{sup(n)}</span>
      <span className="note__body">
        {h.kind === "title" ? (
          <span className="note__q"><em>{h.book}</em></span>
        ) : (
          <span className="note__q">{smart(`"${truncate(h.text, 140)}"`)}</span>
        )}
        <span className="note__src">
          {h.kind === "title" ? (h.author ?? "on your list") : <em>{h.book}</em>}
          {h.date ? `, ${fmtDate(h.date)}` : ""}
          {h.kind === "note" ? " · your note" : ""}
        </span>
      </span>
    </li>
  );
}

function ChapterView({ e, ch, index, page, hl }: { e: Edition; ch: Chapter; index: number; page: number; hl: Map<number, HighlightOut> }) {
  let n = 0;
  const pullH = hl.get(ch.pullQuote);
  const pull = pullH && pullH.kind !== "title" ? pullH : undefined;
  const pullAfter = ch.paragraphs.length > 2 ? 1 : 0;
  return (
    <section className="chapter sheet" id={`ch-${index + 1}`} aria-labelledby={`ch-${index + 1}-h`}>
      <Folio e={e} page={page} section={`Chapter ${roman(index + 1)}`} />
      <header className="chapter__head" data-reveal>
        <p className="chapter__no">
          <span className="label label--accent">Chapter {roman(index + 1)}</span>
          <span className="chapter__idea">{ch.idea}</span>
        </p>
        <p className="chapter__kicker">{ch.kicker}</p>
        <h2 id={`ch-${index + 1}-h`} className="chapter__headline">
          {noWidow(ch.headline)}
        </h2>
      </header>
      <div className="chapter__body">
        {ch.paragraphs.map((p, pi) => {
          const cites = p.cites.map((c) => hl.get(c)).filter((h): h is HighlightOut => !!h);
          const nums = cites.map(() => ++n);
          const first = pi === 0;
          return (
            <Fragment key={pi}>
              <div className="para" data-reveal>
                <p className={first ? "para__text dropcap" : "para__text"}>
                  {smart(p.text)}
                  {nums.length > 0 && (
                    <span className="cites">
                      {nums.map((k, j) => (
                        <Fragment key={k}>
                          {j > 0 ? "," : ""}
                          <a href={`#n-${index}-${k}`} className="cite" aria-label={`Note ${k}`}>
                            {sup(k)}
                          </a>
                        </Fragment>
                      ))}
                    </span>
                  )}
                </p>
                {cites.length > 0 && (
                  <ol className="margin" aria-label="Marginal notes">
                    {cites.map((h, j) => (
                      <Note key={j} n={nums[j]} h={h} id={`n-${index}-${nums[j]}`} />
                    ))}
                  </ol>
                )}
              </div>
              {pi === pullAfter && pull && (
                <blockquote className="pull" data-reveal>
                  <p>{smart(pull.text)}</p>
                  <footer>
                    <span className="label">{pull.author ?? ""}</span> <em>{pull.book}</em>
                  </footer>
                </blockquote>
              )}
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}

function numWord(n: number) {
  const w = ["No questions", "One question", "Two questions", "Three questions", "Four questions", "Five questions", "Six questions", "Seven questions"];
  return w[n] ?? `${n} questions`;
}

function Actions({ e, end }: { e: Edition; end?: boolean }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/e/${e.slug}` : `/e/${e.slug}`;
  async function share() {
    const data = { title: `${e.body!.title} · The Annotated Year`, text: `${e.readerName}'s 2026 in reading, set in type.`, url };
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* user cancelled */
    }
  }
  return (
    <div className="actions no-print">
      <button type="button" className="btn btn--small" onClick={share}>
        {copied ? "Link copied" : "Share this edition"}
      </button>
      {end ? (
        <button type="button" className="btn btn--small btn--ghost" onClick={() => window.print()}>
          Print this annual
        </button>
      ) : (
        <Link to={`/e/${e.slug}/receipt`} className="btn btn--small btn--ghost">
          Your year as a receipt
        </Link>
      )}
      <Link to="/make" className="btn btn--small btn--accent btn--brand">
        Make your own <span className="arrow" aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

function NearestReader({ slug }: { slug: string }) {
  const [n, setN] = useState<Neighbor | null>(null);
  useEffect(() => {
    let live = true;
    setN(null);
    getNeighbor(slug).then((r) => live && setN(r));
    return () => {
      live = false;
    };
  }, [slug]);
  if (!n) return null;
  const why = n.example
    ? <>you both underlined <q>{smart(truncate(n.example.text, 90))}</q></>
    : n.sharedBooks > 0
      ? <>{n.sharedBooks} {n.sharedBooks === 1 ? "book" : "books"} in common{n.sharedIdeas.length ? `, and ${n.sharedIdeas.slice(0, 3).join(", ")}` : ""}</>
      : <>you share {n.sharedIdeas.slice(0, 3).join(", ")}</>;
  return (
    <Link to={`/e/${n.slug}`} className="neighbor no-print" aria-label={`Your nearest reader: ${n.readerName}`}>
      <span className="neighbor__label">Nearest reader in the Commons</span>
      <span className="neighbor__name">
        {n.readerName}
        <span className="neighbor__pct">{n.similarity}% alike</span>
      </span>
      <span className="neighbor__why">{why}</span>
    </Link>
  );
}

export default function EditionPage() {
  const { slug = "" } = useParams();
  const { data: e, error, loading } = useAsync(() => getEdition(slug), slug);
  const fresh = Boolean((useLocation().state as { fresh?: boolean } | null)?.fresh);
  // The book opens itself right after printing, and once per session for anyone else.
  const [autoPlay] = useState(() => {
    try {
      const key = `annotated-year:opened:${slug}`;
      const seen = sessionStorage.getItem(key);
      sessionStorage.setItem(key, "1");
      return fresh || !seen;
    } catch {
      return true;
    }
  });
  useDocumentTitle(e?.body ? `${e.body.title} · ${e.readerName} · The Annotated Year` : "The Annotated Year");
  useReveal([e?.slug]);

  const hl = useMemo(() => new Map((e?.highlights ?? []).map((h) => [h.id, h])), [e]);
  const byBook = useMemo(() => {
    const m = new Map<string, HighlightOut[]>();
    for (const h of e?.highlights ?? []) m.set(h.book, [...(m.get(h.book) ?? []), h]);
    return [...m.entries()];
  }, [e]);

  useEffect(() => {
    if (e && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [e]);

  if (loading && !e)
    return (
      <div className="state">
        <p className="label press-dots">Fetching the edition from the archive</p>
      </div>
    );
  if (error || !e)
    return (
      <div className="state page">
        <div>
          <h1>{error instanceof ApiError && error.status === 404 ? "No such edition." : "The archive is not answering."}</h1>
          <p>{error?.message}</p>
          <p>
            <Link to="/e/the-builder" className="textlink">
              Read a sample instead
            </Link>
          </p>
        </div>
      </div>
    );
  if (e.stage !== "done" || !e.body || !e.stats) return <Navigate to={`/press/${e.slug}`} replace />;

  const b = e.body;
  const sentence = hl.get(b.sentenceOfTheYear);
  const isTitle = sentence?.kind === "title";
  const sentenceLabel = isTitle ? "The book of the year" : "The sentence of the year";
  const chStart = 6;
  const after = chStart + b.chapters.length * 2;
  const contents = [
    { id: "letter", t: "From the editor", p: 3 },
    { id: "numbers", t: "The year in numbers", p: 4 },
    ...b.chapters.map((c, i) => ({ id: `ch-${i + 1}`, t: c.headline, p: chStart + i * 2, k: `${roman(i + 1)}. ${cap(c.idea)}` })),
    { id: "sentence", t: sentenceLabel, p: after },
    { id: "quiz", t: "What did you actually learn?", p: after + 1 },
    { id: "colophon", t: "Colophon", p: after + 2 },
    { id: "appendix", t: "Appendix: every passage", p: after + 3 },
  ];
  const editor = e.receipts.find((r) => r.desk === "editor");

  return (
    <article className="edition" style={paletteVars(b.design.palette)}>
      <section className="edition__cover" aria-label="Cover">
        <div className="edition__book no-print">
          <EditionBook e={e} autoPlay={autoPlay} />
        </div>
        <div className="edition__cover-inner print-only">
          <Cover edition={e} headingLevel="p" />
        </div>
        <aside className="edition__cover-side no-print">
          <p className="label label--accent">{e.isSample ? "A sample edition" : "Your edition"}</p>
          <p className="edition__side-title">
            {e.readerName}'s year in reading, No. {roman(issueNumber(e.slug))}
          </p>
          <p className="edition__side-dek">{b.dek}</p>
          <Actions e={e} />
          <NearestReader slug={e.slug} />
          <p className="edition__side-meta label">
            Edited by {editor ? modelLabel(editor.model) : "the editor-in-chief"} · {e.stats.highlights} passages · {b.chapters.length} chapters
          </p>
        </aside>
      </section>

      <div className="edition__pages">
        <section className="contents sheet" aria-labelledby="contents-h">
          <Folio e={e} page={2} section="Contents" />
          <h2 id="contents-h" className="sheet__title">
            In this issue
          </h2>
          <ol className="toc">
            {contents.map((c) => (
              <li key={c.id}>
                <a href={`#${c.id}`}>
                  <span className="toc__k">{"k" in c ? c.k : ""}</span>
                  <span className="toc__t">{c.t}</span>
                  <span className="toc__dots" aria-hidden="true" />
                  <span className="toc__p">{c.p}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section className="letter sheet" id="letter" aria-labelledby="letter-h">
          <Folio e={e} page={3} section="From the editor" />
          <p className="label label--accent">From the editor</p>
          <h2 id="letter-h" className="sheet__title">
            Dear {e.readerName.replace(/^the\s+/i, "")},
          </h2>
          <div className="letter__body">
            {b.editorsLetter.map((p, i) => (
              <p key={i} className={i === 0 ? "dropcap" : ""} data-reveal>
                {smart(p)}
              </p>
            ))}
            <p className="letter__sign">
              The Editors
              <span className="label">
                written by {editor ? modelLabel(editor.model) : "the editor-in-chief"} from your margins, counted by Postgres
              </span>
            </p>
          </div>
        </section>

        <section className="sheet" id="numbers" aria-labelledby="numbers-h">
          <Folio e={e} page={4} section="The year in numbers" />
          <p className="label label--accent">Statistics desk</p>
          <h2 id="numbers-h" className="sheet__title">
            The year in numbers
          </h2>
          <YearInNumbers e={e} />
        </section>

        {b.chapters.map((ch, i) => (
          <ChapterView key={i} e={e} ch={ch} index={i} page={chStart + i * 2} hl={hl} />
        ))}

        {sentence && (
          <section className="sentence sheet" id="sentence" aria-labelledby="sentence-h">
            <Folio e={e} page={after} section={sentenceLabel} />
            <h2 id="sentence-h" className="label">
              {sentenceLabel}
            </h2>
            <blockquote className={`sentence__q${isTitle ? " sentence__q--title" : ""}${sentence.text.length > 260 ? " sentence__q--long" : sentence.text.length > 150 ? " sentence__q--mid" : ""}`} data-reveal>
              <p>{isTitle ? <em>{sentence.book}</em> : smart(sentence.text)}</p>
              <footer>
                {isTitle ? (
                  sentence.author && <span>{sentence.author}</span>
                ) : (
                  <>
                    {sentence.author && <span>{sentence.author}, </span>}
                    <em>{sentence.book}</em>
                  </>
                )}
                {sentence.date && <span className="label"> · marked {fmtDate(sentence.date)}</span>}
              </footer>
            </blockquote>
            <p className="sentence__why" data-reveal>
              <span className="label label--accent">Why this one</span> {smart(b.sentenceWhy)}
            </p>
          </section>
        )}

        <section className="sheet" id="quiz" aria-labelledby="quiz-h">
          <Folio e={e} page={after + 1} section="Recall" />
          <p className="label label--accent">Recall</p>
          <h2 id="quiz-h" className="sheet__title">
            What did you actually learn?
          </h2>
          <p className="sheet__dek">{numWord(b.quiz.length)} made from your own {e.mode === "titles" ? "reading list" : "highlights"}. Your best score is kept with the edition.</p>
          <Quiz e={e} />
        </section>

        <section className="sheet" id="colophon" aria-labelledby="colophon-h">
          <Folio e={e} page={after + 2} section="Colophon" />
          <p className="label label--accent">Colophon</p>
          <h2 id="colophon-h" className="sheet__title">
            Who did what, and what it cost
          </h2>
          <Colophon e={e} />
        </section>

        <section className="sheet appendix" id="appendix" aria-labelledby="appendix-h">
          <Folio e={e} page={after + 3} section="Appendix" />
          <p className="label label--accent">Appendix</p>
          <h2 id="appendix-h" className="sheet__title">
            Every passage, by book
          </h2>
          <div className="appendix__cols">
            {byBook.map(([book, hs]) => (
              <div key={book} className="appendix__book">
                <h3>
                  <em>{book}</em>
                  {hs[0].author && <span className="label"> {hs[0].author}</span>}
                </h3>
                <ol>
                  {hs.map((h) => (
                    <li key={h.id}>
                      <span className="appendix__text">{smart(h.text)}</span>
                      <span className="appendix__meta label">
                        {h.date ? fmtDate(h.date) : ""}
                        {h.ideas.length ? ` · ${h.ideas.join(", ")}` : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <div className="edition__end no-print">
          <span className="fleuron" aria-hidden="true">
            ❦
          </span>
          <p className="edition__end-line">That was {e.readerName}'s year. Yours will look nothing like it.</p>
          <Actions e={e} end />
        </div>
      </div>
    </article>
  );
}
