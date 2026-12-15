import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCommons, getEdition, getSamples, getStatus, type PressStatus } from "../api";
import { Cover } from "../components/Cover";
import { Film } from "../components/Film";
import { Ornament } from "../components/Ornament";
import { BarsSticker, BookmarkSticker, NibSticker, PaletteSticker, StampSticker, TagSticker } from "../components/Stickers";
import { fmtCredits, num } from "../lib/format";
import { useDocumentTitle, useReveal } from "../lib/hooks";
import type { CommonsData, Edition } from "../shared/types";
import "../styles/landing.css";

const DESKS = [
  { name: "Copy desk", Icon: TagSticker, what: "DeepSeek tags every passage with three ideas", via: "AI Gateway" },
  { name: "Statistics desk", Icon: BarsSticker, what: "Every number in your issue is a SQL query", via: "Netlify Database" },
  { name: "Editor", Icon: NibSticker, what: "Claude Sonnet writes the issue, citing your passages", via: "AI Gateway" },
  { name: "Art director", Icon: PaletteSticker, what: "Your own ideas, month by month, draw the cover", via: "No image credits" },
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
  const totalCredits = featured?.receipts.reduce((s, r) => s + r.credits, 0) ?? 0;

  return (
    <div className="landing">
      <section className="hero page" aria-labelledby="hero-title">
        <div className="hero__copy">
          <h1 id="hero-title" className="hero__title">
            Everyone wraps what they played. <em>We print what you underlined.</em>
          </h1>
          <p className="hero__dek">Paste your reading or drop your Kindle file. A press room on Netlify sets it as a one-off magazine, with a cover drawn from your own ideas.</p>
          <div className="hero__ctas">
            <Link to="/make" className="btn btn--accent">
              Make my edition <span className="arrow" aria-hidden="true">→</span>
            </Link>
            <Link to="/e/the-builder" className="btn btn--ghost">
              Read a sample
            </Link>
          </div>
          {featured && (
            <p className="hero__proof">
              <span className={`status-dot${status && !status.pressesOpen ? " is-closed" : ""}`} aria-hidden="true" />
              This issue: {featured.stats!.highlights} passages · printed in{" "}
              {Math.round((new Date(featured.completedAt!).getTime() - new Date(featured.createdAt).getTime()) / 1000)} s · {fmtCredits(totalCredits)} credits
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
          <StampSticker className="hero__stamp" />
          <BookmarkSticker className="hero__bookmark" />
        </figure>
      </section>

      <section className="film-sec page" aria-labelledby="film-title">
        <header className="section-head" data-reveal>
          <h2 id="film-title">One minute, one edition</h2>
        </header>
        <div className="film-sec__body" data-reveal>
          <Film />
        </div>
      </section>

      <section className="samples page" aria-labelledby="samples-title">
        <header className="section-head" data-reveal>
          <h2 id="samples-title">Three readers, three issues</h2>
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
          <h2 id="desks-title">Four desks, one Netlify site</h2>
        </header>
        <ol className="desks__row">
          {DESKS.map((d, i) => (
            <li key={d.name} className="desk" data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
              <d.Icon size={58} />
              <p className="desk__name">{d.name}</p>
              <p className="desk__what">{d.what}</p>
              <p className="desk__via label">{d.via}</p>
            </li>
          ))}
        </ol>
        <p className="desks__more" data-reveal>
          <Link to="/how" className="textlink">
            See the SQL and the receipts
          </Link>
        </p>
      </section>

      {featured && (
        <section className="specimens page" aria-labelledby="spec-title">
          <header className="section-head" data-reveal>
            <h2 id="spec-title">Your ideas draw the cover</h2>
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
              <p className="teaser__dek">An anonymous shelf of every passage readers chose to share.</p>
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
              {commons.creditsSaved >= 1 && (
                <div>
                  <dt className="label">credits saved by the shared cache</dt>
                  <dd>{commons.creditsSaved.toFixed(1)}</dd>
                </div>
              )}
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
