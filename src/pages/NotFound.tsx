import { Link } from "react-router-dom";
import { useDocumentTitle } from "../lib/hooks";

export default function NotFound() {
  useDocumentTitle("Page not found · The Annotated Year");
  return (
    <div className="state page">
      <div>
        <p className="label label--accent">Erratum</p>
        <h1>This page was never printed.</h1>
        <p>
          <Link to="/" className="textlink">
            Back to the front page
          </Link>
        </p>
      </div>
    </div>
  );
}
