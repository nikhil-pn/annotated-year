import { Link } from "react-router-dom";
import { getCommons } from "../api";
import { CoverCard } from "../components/Cover";
import { cap, num } from "../lib/format";
import { useAsync, useCountUp, useDocumentTitle, useReveal } from "../lib/hooks";
import "../styles/pages.css";

function Count({ value, label, decimals = 0 }: { value: number; label: string; decimals?: number }) {
  const n = useCountUp(value, 1100);
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd>{decimals ? n.toFixed(decimals) : num(Math.round(n))}</dd>
    </div>
  );
}

export default function Commons() {
  useDocumentTitle("The Commons · The Annotated Year");
  const { data: c, error } = useAsync(getCommons, "commons");
  useReveal([!!c]);

  if (error)
    return (
      <div className="state page">
        <div>
          <h1>The Commons is closed for a moment.</h1>
          <p>{error.message}</p>
        </div>
      </div>
    );
  if (!c)
    return (
      <div className="state">
        <p className="label press-dots">Counting the Commons</p>
      </div>
    );

  const maxReaders = Math.max(1, ...c.topIdeas.map((t) => t.readers));

  return (
    <div className="commons page">
      <header className="pagehead">
        <p className="label label--accent">The Commons</p>
        <h1 className="pagehead__title">
          What everyone <em>underlined</em> in 2026
        </h1>
        <p className="pagehead__dek">
          Readers who tick the box add their passages to a shared shelf, anonymously. Everything on this page is one SQL query over all of them. The same
          passage hashes power the tag cache: a sentence tagged for one reader is never paid for again.
        </p>
      </header>

      <dl className="commons__counts">
        <Count value={c.editions} label="Editions printed" />
        <Count value={c.readers} label="Readers" />
        <Count value={c.highlights} label="Passages on the shelf" />
        <Count value={c.cacheHits} label="Tags served from the cache" />
        {c.creditsSaved >= 1 && <Count value={c.creditsSaved} label="Credits saved" decimals={1} />}
      </dl>

      <div className="commons__grid">
        <section aria-labelledby="ideas-h" data-reveal>
          <h2 id="ideas-h" className="block-title">
            Ideas of 2026
          </h2>
          <p className="block-sub">Ranked by how many readers kept returning to them</p>
          <ol className="bars">
            {c.topIdeas.map((t, i) => (
              <li key={t.idea} className={i === 0 ? "is-top" : ""}>
                <span className="bars__rank">{String(i + 1).padStart(2, "0")}</span>
                <span className="bars__name">{cap(t.idea)}</span>
                <span className="bars__track" aria-hidden="true">
                  <span style={{ width: `${(t.readers / maxReaders) * 100}%` }} />
                </span>
                <span className="bars__n">
                  {t.readers} readers <span>· {num(t.highlights)} passages</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="books-h" data-reveal>
          <h2 id="books-h" className="block-title">
            Most-read books
          </h2>
          <p className="block-sub">Across every edition in the Commons</p>
          <ol className="books">
            {c.topBooks.map((b) => (
              <li key={b.book}>
                <span className="books__title">{b.book}</span>
                <span className="books__by">{b.author}</span>
                <span className="books__n">{b.readers}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="shared" aria-labelledby="shared-h">
        <h2 id="shared-h" className="block-title" data-reveal>
          Passages more than one reader marked
        </h2>
        <div className="shared__list">
          {c.sharedPassages.map((p, i) => (
            <blockquote key={i} className={`shared__q${i === 0 ? " is-lead" : ""}`} data-reveal>
              <p>{p.text}</p>
              <footer>
                <span className="shared__readers">{p.readers} readers</span>
                <span>
                  {p.author ? `${p.author}, ` : ""}
                  <em>{p.book}</em>
                </span>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section aria-labelledby="recent-h">
        <h2 id="recent-h" className="block-title" data-reveal>
          Recent editions
        </h2>
        <div className="recent">
          {c.recent.map((r) => (
            <Link key={r.slug} to={`/e/${r.slug}`} className="recent__item" data-reveal>
              <CoverCard {...r} />
            </Link>
          ))}
          <Link to="/make" className="recent__item recent__make" data-reveal>
            <span>Yours goes here</span>
            <span className="label">Make my edition →</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
