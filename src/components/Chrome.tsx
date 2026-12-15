import { Link, NavLink, useLocation } from "react-router-dom";
import { Logo } from "./Logo";

export function SiteHeader() {
  const { pathname } = useLocation();
  const onMake = pathname.startsWith("/make") || pathname.startsWith("/press");
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link to="/" className="wordmark" aria-label="The Annotated Year, home">
          <Logo className="wordmark__logo" />
          <span>
            The <em>Annotated</em> Year
          </span>
          <span className="wordmark__vol">Vol. 2026</span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          <NavLink to="/e/the-builder">Sample</NavLink>
          <NavLink to="/commons">Commons</NavLink>
          <NavLink to="/how">How it works</NavLink>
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
  return (
    <footer className="site-footer no-print">
      <div className="page site-footer__row">
        <p className="site-footer__big">
          Everyone wraps what they played. <em>We print what you underlined.</em>
        </p>
        <nav className="site-footer__links" aria-label="Footer">
          <Link to="/make">Make yours</Link>
          <Link to="/commons">Commons</Link>
          <Link to="/how">How it works</Link>
          <Link to="/how#guards">Credit guards</Link>
        </nav>
      </div>
      <p className="page label site-footer__note">Printed on Netlify · AI Gateway + Netlify Database · Netlify Unwrapped 2026</p>
    </footer>
  );
}
