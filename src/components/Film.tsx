import { useState } from "react";

const ID = "xhjtOYxJJz4";
export const FILM_URL = `https://youtu.be/${ID}`;

/** The one-minute film. A still and a play button until clicked, so YouTube loads nothing on page load. */
export function Film({ caption = true }: { caption?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="film">
      <div className="film__frame">
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0`}
            title="The Annotated Year in one minute"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button type="button" className="film__poster" onClick={() => setOn(true)} aria-label="Play the one-minute film">
            <img src="/film-poster.jpg" alt="" width={1280} height={720} loading="lazy" />
            <span className="film__play" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
            </span>
            <span className="film__len label">1 min · printed live</span>
          </button>
        )}
      </div>
      {caption && (
        <figcaption className="film__cap">
          One edition, printed live on the production site in 18 seconds. <a href={FILM_URL} target="_blank" rel="noreferrer">Watch on YouTube</a>
        </figcaption>
      )}
    </figure>
  );
}
