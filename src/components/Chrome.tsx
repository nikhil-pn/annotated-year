import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getSamples } from "../api";
import type { CommonsData } from "../shared/types";

export function SiteHeader() {
  const { pathname } = useLocation();
  const onMake = pathname.startsWith("/make") || pathname.startsWith("/press");
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link to="/" className="wordmark" aria-label="The Annotated Year, home">
          <span>
            The <em>Annotated</em> Year
          </span>
          <span className="wordmark__vol">Vol. 2026</span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          <NavLink to="/e/the-builder">Read a sample</NavLink>
          <NavLink to="/commons">The Commons</NavLink>
          <NavLink to="/how">How it's made</NavLink>
          {!onMake && (
            <Link to="/make" className="btn btn--small btn--accent">
              Make my edition
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const [samples, setSamples] = useState<CommonsData["recent"]>([]);
  useEffect(() => {
    getSamples().then(setSamples, () => {});
  }, []);
  return (
    <footer className="site-footer no-print">
      <div className="page site-footer__grid">
        <div>
          <p className="site-footer__big">
            Everyone wraps what they played. <em>We print what you underlined.</em>
          </p>
          <p className="label">Set in Fraunces &amp; Newsreader · Printed on Netlify · Week 2 of Netlify Unwrapped</p>
        </div>
        <div>
          <p className="label label--accent">The paper</p>
          <ul>
            <li><Link to="/make">Make my edition</Link></li>
            {samples.slice(0, 3).map((s) => (
              <li key={s.slug}>
                <Link to={`/e/${s.slug}`}>{s.readerName}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label label--accent">The press</p>
          <ul>
            <li><Link to="/commons">The Commons</Link></li>
            <li><Link to="/how">How it's made</Link></li>
            <li><Link to="/how#guards">Credit guards</Link></li>
            <li><Link to="/how#sql">The SQL</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
