import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCommons, getEdition, getSamples, getStatus, type PressStatus } from "../api";
import { Cover } from "../components/Cover";
import { Ornament } from "../components/Ornament";
import { fmtCredits, num } from "../lib/format";
import { useDocumentTitle, useReveal } from "../lib/hooks";
import type { CommonsData, Edition } from "../shared/types";
import "../styles/landing.css";

const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const DESKS = [
  {
    no: "01",
    name: "Copy desk",
    who: "DeepSeek V4 Flash",
    via: "via Netlify AI Gateway",
    what: "Tags every passage with three ideas from a fixed vocabulary of sixty-four. Tags are cached by passage hash, so no passage is ever paid for twice.",
  },
  {
    no: "02",
    name: "Statistics desk",
    who: "Postgres",
    via: "on Netlify Database",
    what: "Your year by month, the idea you kept returning to, the month your reading turned. Every number in the issue comes from SQL, none from a model.",
  },
  {
    no: "03",
    name: "Editor-in-chief",
    who: "Claude Sonnet 5.5",
    via: "via Netlify AI Gateway",
    what: "Reads your margins and writes the issue: a letter, chapters, a sentence of the year, a quiz. Every paragraph cites the passages behind it.",
  },
  {
    no: "04",
    name: "Art director",
    who: "Same call",
    via: "one brief, no image credits",
    what: "Chooses the ink, the layout and the ornament. We draw the cover from your own ideas by month, so no two issues look alike.",
  },
];

export default function Landing() {
  useDocumentTitle("The Annotated Year · Your 2026 in reading, set in type");
  const [editions, setEditions] = useState<Edition[]>([]);
  const [commons, setCommons] = useState<CommonsData | null>(null);
  const [status, setStatus] = useState<PressStatus | null>(null);

  useEffect(() => {
    let live = true;
    getSamples()
      .then((list) => Promise.all(list.slice(0, 3).map((s) => getEdition(s.slug))))
      .catch(() => Promise.all(["the-builder", "the-novelist"].map((s) => getEdition(s))))
      .then((eds) => live && setEditions(eds.filter((e) => e.body && e.stats)))
      .catch(() => {});
    getCommons().then((c) => live && setCommons(c), () => {});
    getStatus().then((s) => live && setStatus(s), () => {});
    return () => {
      live = false;
    };
  }, []);

  useReveal([editions.length, !!commons]);

  const featured = editions.find((e) => e.slug === "the-builder") ?? editions[0];
  const editorCredits = featured?.receipts.filter((r) => r.desk === "editor").reduce((s, r) => s + r.credits, 0) ?? 0;
  const totalCredits = featured?.receipts.reduce((s, r) => s + r.credits, 0) ?? 0;

  return (
    <div className="landing">
      <div className="page">
        <div className="dateline label">
          <span>{today}</span>
          <span>The year-in-review issue</span>
          <span>Free · No account · No tracking</span>
        </div>
      </div>

      <section className="hero page" aria-labelledby="hero-title">
        <div className="hero__copy">
          <p className="label label--accent hero__kicker">Your 2026 in reading, set in type</p>
          <h1 id="hero-title" className="hero__title">
            Everyone wraps what they played. <em>We print what you underlined.</em>
          </h1>
          <p className="hero__dek">
            Give us your year of reading: a list of titles, a paste of notes, or the <span className="smallcaps">My Clippings</span> file from
            your Kindle. A press room on Netlify sets it as a one-off magazine, with a cover drawn from your ideas, chapters annotated in your own
            margins, and a quiz on what actually stuck.
          </p>
          <div className="hero__ctas">
            <Link to="/make" className="btn btn--accent">
              Make my edition <span className="arrow" aria-hidden="true">→</span>
            </Link>
            <Link to="/e/the-builder" className="textlink">
              Or read a finished one
            </Link>
          </div>
          {featured && (
            <dl className="hero__proof">
              <div>
                <dt className="label">This issue</dt>
                <dd>
                  {featured.stats!.highlights} passages, {featured.body!.chapters.length} chapters
                </dd>
              </div>
              <div>
                <dt className="label">Printed in</dt>
                <dd>{Math.round((new Date(featured.completedAt!).getTime() - new Date(featured.createdAt).getTime()) / 1000)} seconds</dd>
              </div>
              <div>
                <dt className="label">Cost</dt>
                <dd>
                  {fmtCredits(totalCredits)} credits
                  <span className="hero__proof-sub"> ({fmtCredits(editorCredits)} for the editor)</span>
                </dd>
              </div>
            </dl>
          )}
          {status && (
            <p className="hero__status label">
              <span className={`status-dot${status.pressesOpen ? "" : " is-closed"}`} aria-hidden="true" />
              {status.pressesOpen ? status.message : "The presses are resting. Samples are always open."}
            </p>
          )}
        </div>

        <figure className="hero__cover">
          {featured ? (
            <Link to={`/e/${featured.slug}`} className="hero__cover-link" aria-label={`Open ${featured.readerName}'s edition`}>
              <Cover edition={featured} animate headingLevel="p" />
            </Link>
          ) : (
            <div className="cover-skeleton" aria-hidden="true" />
          )}
          <figcaption className="hero__caption">
            <span className="label">On the cover</span> {featured ? `${featured.readerName}'s year. ` : ""}The woven ornament is drawn from the
            ideas in their highlights, month by month. Yours will look different.
          </figcaption>
        </figure>
      </section>

      <section className="samples page" aria-labelledby="samples-title">
        <header className="section-head" data-reveal>
          <p className="label label--accent">Three readers, three issues</p>
          <h2 id="samples-title">Open one in a click</h2>
        </header>
        <div className="samples__grid">
          {(editions.length ? editions : [null, null, null]).map((e, i) =>
            e ? (
              <Link key={e.slug} to={`/e/${e.slug}`} className="sample" data-reveal style={{ transitionDelay: `${i * 90}ms` }}>
                <div className="sample__cover">
                  <Cover edition={e} mini headingLevel="p" />
                </div>
                <div className="sample__meta">
                  <p className="label">{e.readerName}</p>
                  <p className="sample__title">{e.body!.title}</p>
                  <p className="sample__sub">
                    {e.stats!.highlights} {e.mode === "titles" ? "books and notes" : "passages"} · {modeLabel(e.mode)}
                  </p>
                </div>
              </Link>
            ) : (
              <div key={i} className="sample">
                <div className="cover-skeleton" />
              </div>
            ),
          )}
        </div>
      </section>

      <section className="desks page" aria-labelledby="desks-title">
        <header className="section-head" data-reveal>
          <p className="label label--accent">How the press works</p>
          <h2 id="desks-title">Four desks, one Netlify site</h2>
        </header>
        <ol className="desks__row">
          {DESKS.map((d, i) => (
            <li key={d.no} className="desk" data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
              <span className="desk__no">{d.no}</span>
              <p className="label">{d.name}</p>
              <p className="desk__who">{d.who}</p>
              <p className="desk__via">{d.via}</p>
              <p className="desk__what">{d.what}</p>
            </li>
          ))}
        </ol>
        <p className="desks__more" data-reveal>
          <Link to="/how" className="textlink">
            How it's made, with the SQL
          </Link>
        </p>
      </section>

      {featured && (
        <section className="specimens page" aria-labelledby="spec-title">
          <header className="section-head" data-reveal>
            <p className="label label--accent">The signature</p>
            <h2 id="spec-title">One year of ideas, four ways to draw it</h2>
            <p className="section-head__dek">
              The art director picks one of four ornaments and one of eight inks. The marks themselves are your data: each thread, ring, rule or
              star is an idea you highlighted in a given month.
            </p>
          </header>
          <div className="specimens__row">
            {(
              [
                ["weave", "oxblood", "Weave", "months are the warp, ideas the weft"],
                ["rings", "sea", "Rings", "one ring per idea, like a tree's year"],
                ["bars", "ink", "Rules", "a month-by-month histogram set as type rules"],
                ["stars", "saffron", "Stars", "a constellation that joins each idea across the year"],
              ] as const
            ).map(([k, p, name, desc], i) => (
              <figure key={k} className="specimen" data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
                <div className="specimen__plate" style={{ background: "var(--paper-2)" }}>
                  <Ornament kind={k} palette={p} stats={featured.stats!} seed={featured.slug} />
                </div>
                <figcaption>
                  <span className="specimen__name">{name}</span> {desc}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {commons && (
        <section className="teaser page" aria-labelledby="commons-title">
          <div className="teaser__inner" data-reveal>
            <div>
              <p className="label label--accent">The Commons</p>
              <h2 id="commons-title">What everyone underlined this year</h2>
              <p className="teaser__dek">Readers who opt in add their passages, anonymously, to a shared shelf. The counts are a SQL query away.</p>
              <Link to="/commons" className="btn btn--ghost">
                Open the Commons <span className="arrow" aria-hidden="true">→</span>
              </Link>
            </div>
            <dl className="teaser__stats">
              <div>
                <dt className="label">editions printed</dt>
                <dd>{num(commons.editions)}</dd>
              </div>
              <div>
                <dt className="label">passages</dt>
                <dd>{num(commons.highlights)}</dd>
              </div>
              <div>
                <dt className="label">already tagged by another reader</dt>
                <dd>{num(commons.cacheHits)}</dd>
              </div>
              <div>
                <dt className="label">credits saved by the shared cache</dt>
                <dd>{commons.creditsSaved.toFixed(1)}</dd>
              </div>
            </dl>
            {commons.sharedPassages[0] && (
              <blockquote className="teaser__quote">
                <p>{commons.sharedPassages[0].text}</p>
                <footer className="label">
                  {commons.sharedPassages[0].book} · highlighted by {commons.sharedPassages[0].readers} readers
                </footer>
              </blockquote>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function modeLabel(m: Edition["mode"]) {
  return m === "kindle" ? "from a Kindle file" : m === "paste" ? "from pasted notes" : "from a list of titles";
}
