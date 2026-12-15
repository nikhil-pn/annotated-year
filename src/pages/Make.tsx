import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, createEdition, getStatus, type PressStatus } from "../api";
import { InkSticker, PencilSticker } from "../components/Stickers";
import { useDocumentTitle } from "../lib/hooks";
import { parseClippings, type KindleResult } from "../lib/kindle";
import type { CreateEditionRequest, HighlightIn, InputMode } from "../shared/types";
import "../styles/make.css";

// One box takes everything: a list of titles, a paste of notes, or a dropped My Clippings.txt.
// The page works out which it is, so a reader never has to pick a mode.

const EXAMPLES: { id: string; label: string; text: string }[] = [
  {
    id: "list",
    label: "A reading list",
    text: `Four Thousand Weeks, Oliver Burkeman
The Creative Act, Rick Rubin
Middlemarch, George Eliot
Walden, Henry David Thoreau
Meditations, Marcus Aurelius
Thinking, Fast and Slow, Daniel Kahneman`,
  },
  {
    id: "notes",
    label: "Messy notes",
    text: `Things I underlined in 2026

Jan - Four Thousand Weeks: "the day will never arrive when you finally have everything under control"
Feb, reading Seneca on the train. "While we are postponing, life speeds by."
March: Middlemarch, finally. "What do we live for, if it is not to make life less difficult to each other?"
- Thoreau (summer): simplicity, simplicity, simplicity!
note to self: read less news, more books. Oct.
Dec: "very little is needed to make a happy life" (Marcus Aurelius)`,
  },
];

const DRAFT_KEY = "annotated-year:draft2";

export default function Make() {
  useDocumentTitle("Make my edition · The Annotated Year");
  const navigate = useNavigate();
  const ids = useId();
  const [draft] = useState(readDraft);
  const area = useRef<HTMLTextAreaElement>(null);
  const typing = useRef<number | null>(null);

  const [text, setText] = useState(draft?.text ?? "");
  const [kindle, setKindle] = useState<(KindleResult & { file: string }) | null>(null);
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [name, setName] = useState(draft?.name ?? "");
  const [commons, setCommons] = useState(draft?.commons ?? true);
  const [status, setStatus] = useState<PressStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    getStatus().then(setStatus, () => setStatus(null));
    return () => {
      if (typing.current) cancelAnimationFrame(typing.current);
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ text, name, commons }));
    } catch {
      /* private mode */
    }
  }, [text, name, commons]);

  // Drop a file anywhere on the page, not just on a target.
  useEffect(() => {
    const over = (e: globalThis.DragEvent) => {
      if (e.dataTransfer?.types.includes("Files")) {
        e.preventDefault();
        setDragging(true);
      }
    };
    const leave = (e: globalThis.DragEvent) => {
      if (!e.relatedTarget) setDragging(false);
    };
    const drop = (e: globalThis.DragEvent) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      setDragging(false);
      void readFile(e.dataTransfer.files[0]);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, []);

  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2 && !/^"?title"?\s*,\s*"?author/i.test(l)); // a Goodreads CSV header is not a book
  const mode: InputMode = kindle ? "kindle" : looksLikeTitles(lines) ? "titles" : "paste";
  // A pasted paragraph counts by sentences, not just by line breaks.
  const sentences = mode === "paste" ? text.split(/[.!?…]+[\s\n]+|\n+/).filter((x) => x.trim().length > 12).length : 0;
  const count = kindle ? kindle.items.length : Math.max(lines.length, sentences);
  const valid = count >= 3 || (mode === "paste" && text.trim().length >= 150);
  const closed = status ? !status.pressesOpen : false;

  async function readFile(file: File) {
    setFileError("");
    if (file.size > 25 * 1024 * 1024) {
      setFileError("That file is larger than 25 MB. Is it really My Clippings.txt?");
      return;
    }
    const raw = await file.text();
    const res = parseClippings(raw);
    if (res.entries) {
      setKindle({ ...res, file: file.name });
      return;
    }
    // Not a Kindle file: treat it as notes.
    setKindle(null);
    if (raw.trim().length > 10) setText(raw.slice(0, 60000));
    else setFileError("That file looks empty. Try My Clippings.txt from your Kindle's documents folder.");
  }

  function typeIn(sample: string) {
    // Type the example in quickly, so it feels written rather than pasted.
    if (typing.current) cancelAnimationFrame(typing.current);
    setKindle(null);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setText(sample);
      return;
    }
    const start = performance.now();
    const ms = 900;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - k, 2);
      setText(sample.slice(0, Math.round(sample.length * eased)));
      if (k < 1) typing.current = requestAnimationFrame(step);
      else {
        typing.current = null;
        area.current?.focus();
      }
    };
    typing.current = requestAnimationFrame(step);
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    setTouched(true);
    setError("");
    if (!valid || busy || closed) return;
    const req: CreateEditionRequest = {
      mode,
      readerName: name.trim() || "A Reader",
      inCommons: commons,
      ...(mode === "paste" ? { text } : { items: mode === "titles" ? titleItems(lines) : kindle!.items.slice(0, 2000) }),
    };
    setBusy(true);
    try {
      const { slug } = await createEdition(req);
      navigate(`/press/${slug}`);
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.status === 429) setError(err.message || "The press is busy with your earlier editions. Try again within the hour.");
      else if (err instanceof ApiError && err.status === 503) setError(err.message || "The presses are closed for tonight. The sample editions are still open.");
      else if (err instanceof ApiError && err.status === 413) setError(err.message || "That is more than one edition can hold. Try fewer passages.");
      else setError(err instanceof Error ? err.message : "Something jammed the press.");
    }
  }

  const hint = kindle
    ? `${kindle.items.length} highlights from 2026 · ${kindle.books} books`
    : count === 0
      ? "Three lines is enough"
      : mode === "titles"
        ? `${count} ${count === 1 ? "book" : "books"}${count < 3 ? ` · ${count === 1 ? "two more" : "one more"} and we can print` : ""}`
        : `${count} ${count === 1 ? "line" : "lines"} of notes${!valid ? ` · ${count === 1 ? "two more" : "one more"} and we can print` : ""}`;

  return (
    <div className={`make page${dragging ? " is-dragging" : ""}`}>
      <header className="make__head">
        <h1 className="make__title">
          Bring your year. <em>We set the type.</em>
        </h1>
        <p className="make__dek">Paste the books you read or the lines you underlined, or drop your Kindle's My Clippings.txt.</p>
        <PencilSticker className="make__sticker" size={110} />
      </header>

      <form className="composer" onSubmit={submit} noValidate>
        <div className={`composer__sheet${kindle ? " has-file" : ""}${valid ? " is-ready" : ""}`} onDragOver={(e: DragEvent) => e.preventDefault()}>
          {kindle ? (
            <div className="kfile" aria-live="polite">
              <InkSticker size={78} tilt={-8} />
              <div className="kfile__body">
                <p className="kfile__name">{kindle.file}</p>
                <p className="kfile__count">
                  <strong>{kindle.items.length}</strong> highlights from 2026, across {kindle.books} books
                </p>
                {kindle.items[0] && <q className="kfile__quote">{clip(kindle.items[0].text, 140)}</q>}
                <p className="kfile__note">Read in your browser. Only the highlights leave it.</p>
              </div>
              <button type="button" className="chip" onClick={() => setKindle(null)}>
                Remove
              </button>
            </div>
          ) : (
            <>
              <label htmlFor={`${ids}-text`} className="sr-only">
                Your year of reading
              </label>
              <textarea
                ref={area}
                id={`${ids}-text`}
                className="composer__area"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={"Walden, Henry David Thoreau\nMiddlemarch, George Eliot\nMarch: “What do we live for, if not to make life less difficult to each other?”"}
                rows={8}
                maxLength={60000}
                spellCheck={false}
              />
            </>
          )}
          <div className="composer__bar">
            {!kindle && (
              <div className="composer__chips">
                {EXAMPLES.map((ex) => (
                  <button key={ex.id} type="button" className="chip" onClick={() => typeIn(ex.text)}>
                    {ex.label}
                  </button>
                ))}
                <label className="chip chip--file">
                  <input type="file" accept=".txt,text/plain" className="sr-only" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
                  Kindle file
                </label>
              </div>
            )}
            <span className={`composer__count${valid ? " is-ready" : ""}`} key={valid ? "ok" : "no"} aria-live="polite">
              {valid && <span className="tick" aria-hidden="true" />}
              {hint}
            </span>
          </div>
          <div className="composer__drop" aria-hidden="true">
            <span>Drop it. We'll read it in your browser.</span>
          </div>
        </div>
        {fileError && (
          <p className="form-error" role="alert">
            {fileError}
          </p>
        )}

        <div className="composer__foot">
          <label className="pen">
            <span className="sr-only">Name on the cover</span>
            <input className="pen__field" value={name} maxLength={40} placeholder="Name on the cover" onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
          </label>
          <label className="switch" title="Share your passages, anonymously, on the Commons shelf">
            <input type="checkbox" checked={commons} onChange={(e) => setCommons(e.target.checked)} />
            <span className="switch__track" aria-hidden="true" />
            <span>
              Add to the <Link to="/commons">Commons</Link>
            </span>
          </label>
          <button type="submit" className={`btn btn--accent composer__go${busy ? " is-busy" : ""}`} disabled={busy || closed} aria-disabled={!valid}>
            {busy ? "Sending to the press" : "Print my edition"}
            {!busy && (
              <span className="arrow" aria-hidden="true">
                →
              </span>
            )}
          </button>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {touched && !valid && (
          <p className="form-error" role="alert">
            Add at least three books or lines.
          </p>
        )}

        {status && (
          <p className={`press-line${closed ? " is-closed" : ""}`}>
            <span className="status-dot" aria-hidden="true" />
            {closed
              ? status.message || "The presses are closed for tonight."
              : typeof status.sonnetLeftToday === "number" && status.sonnetLeftToday > 0
                ? `Claude Sonnet is editing today · ${status.sonnetLeftToday} full ${status.sonnetLeftToday === 1 ? "edition" : "editions"} left`
                : "Pocket editions today, edited by Claude Haiku"}
            {closed && (
              <Link to="/e/the-builder" className="press-line__link">
                Read a sample
              </Link>
            )}
          </p>
        )}
      </form>
    </div>
  );
}

/** A plain list of titles: short lines with no quotes and no "Month:" notes. */
function looksLikeTitles(lines: string[]): boolean {
  if (lines.length === 0) return true;
  return lines.every((l) => l.length <= 90 && !/[“”"«»]/.test(l) && !/^[A-Za-z]{3,9}\s*[:\-–—]/.test(l) && !/^[-*•]/.test(l));
}

function titleItems(lines: string[]): HighlightIn[] {
  return lines.slice(0, 200).map((l) => {
    const { book, author } = splitAuthor(l);
    return { book, author, text: "" };
  });
}

function splitAuthor(s: string): { book: string; author?: string } {
  // Split on the LAST separator, so "Thinking, Fast and Slow, Daniel Kahneman" keeps its whole title.
  const m = s.match(/^(.+)(?:\s*,\s*|\s+by\s+|\s+[—–-]\s+)(.+?)$/i);
  if (m && m[2].split(" ").length <= 5) return { book: m[1].trim(), author: m[2].trim() };
  return { book: s };
}

function clip(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

function readDraft(): { text: string; name: string; commons: boolean } | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
