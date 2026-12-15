import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, createEdition, getStatus, type PressStatus } from "../api";
import { MONTHS } from "../lib/format";
import { useDocumentTitle } from "../lib/hooks";
import { parseClippings, type KindleResult } from "../lib/kindle";
import type { CreateEditionRequest, HighlightIn, InputMode } from "../shared/types";
import "../styles/make.css";

interface TitleRow {
  title: string;
  stuck: string;
  month: string; // "" or "1".."12"
}

const blankRow = (): TitleRow => ({ title: "", stuck: "", month: "" });

const EXAMPLE_TITLES: TitleRow[] = [
  { title: "Four Thousand Weeks, Oliver Burkeman", stuck: "You will never get on top of everything, and that is a relief.", month: "1" },
  { title: "The Creative Act, Rick Rubin", stuck: "Make the thing for yourself first.", month: "3" },
  { title: "Middlemarch, George Eliot", stuck: "Unhistoric acts.", month: "6" },
  { title: "Walden, Henry David Thoreau", stuck: "The cost of a thing is the life you trade for it.", month: "8" },
  { title: "Meditations, Marcus Aurelius", stuck: "", month: "11" },
];

const EXAMPLE_PASTE = `Things I underlined in 2026

Jan - Four Thousand Weeks: "the day will never arrive when you finally have everything under control"
Feb, reading Seneca on the train. "While we are postponing, life speeds by."
March: Middlemarch, finally. "What do we live for, if it is not to make life less difficult to each other?"
- Thoreau (summer): simplicity, simplicity, simplicity!
note to self: read less news, more books. Oct.
Dec: "very little is needed to make a happy life" (Marcus Aurelius)`;

const TABS: { id: InputMode; label: string; hint: string }[] = [
  { id: "titles", label: "Just titles", hint: "30 seconds, no files" },
  { id: "paste", label: "Paste anything", hint: "notes, highlights, a messy list" },
  { id: "kindle", label: "Kindle file", hint: "My Clippings.txt" },
];

const DRAFT_KEY = "annotated-year:draft";

export default function Make() {
  useDocumentTitle("Make my edition · The Annotated Year");
  const navigate = useNavigate();
  const ids = useId();
  const draft = useRef(readDraft()).current;

  const [mode, setMode] = useState<InputMode>(draft?.mode ?? "titles");
  const [rows, setRows] = useState<TitleRow[]>(draft?.rows ?? [blankRow(), blankRow(), blankRow()]);
  const [paste, setPaste] = useState(draft?.paste ?? "");
  const [kindle, setKindle] = useState<(KindleResult & { file: string }) | null>(null);
  const [kindleError, setKindleError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [name, setName] = useState(draft?.name ?? "");
  const [commons, setCommons] = useState(draft?.commons ?? true);
  const [status, setStatus] = useState<PressStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    getStatus().then(setStatus, () => setStatus(null));
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ mode, rows, paste, name, commons }));
    } catch {
      /* private mode */
    }
  }, [mode, rows, paste, name, commons]);

  const titleItems: HighlightIn[] = rows
    .filter((r) => r.title.trim())
    .map((r) => {
      const { book, author } = splitAuthor(r.title.trim());
      return { book, author, text: r.stuck.trim(), date: r.month ? `2026-${r.month.padStart(2, "0")}-01` : undefined };
    });
  const pasteLines = paste.split(/\n+/).map((l) => l.trim()).filter((l) => l.length > 2).length;
  const count = mode === "titles" ? titleItems.length : mode === "paste" ? pasteLines : kindle?.items.length ?? 0;
  const valid = count >= 3;
  const closed = status ? !status.pressesOpen : false;

  function updateRow(i: number, patch: Partial<TitleRow>) {
    setRows((rs) => {
      const next = rs.map((r, j) => (j === i ? { ...r, ...patch } : r));
      // a fresh empty row appears as soon as the last one is used
      if (i === next.length - 1 && next[i].title.trim() && next.length < 40) next.push(blankRow());
      return next;
    });
  }

  async function readFile(file: File) {
    setKindleError("");
    if (file.size > 25 * 1024 * 1024) {
      setKindleError("That file is larger than 25 MB. Is it really My Clippings.txt?");
      return;
    }
    const text = await file.text();
    const res = parseClippings(text);
    if (!res.entries) {
      setKindle(null);
      setKindleError("We could not find any clippings in that file. It should be the My Clippings.txt from your Kindle's documents folder.");
      return;
    }
    setKindle({ ...res, file: file.name });
  }

  function onDrop(ev: DragEvent) {
    ev.preventDefault();
    setDragging(false);
    const f = ev.dataTransfer.files?.[0];
    if (f) void readFile(f);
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
      ...(mode === "paste" ? { text: paste } : { items: mode === "titles" ? titleItems : kindle!.items.slice(0, 2000) }),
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

  return (
    <div className="make page">
      <header className="make__head">
        <p className="label label--accent">Make my edition</p>
        <h1 className="make__title">
          Bring your year. <em>We'll set the type.</em>
        </h1>
        <p className="make__dek">Three ways in, cheapest first. Anything with three or more books or passages will make an issue.</p>
      </header>

      <form className="make__form" onSubmit={submit} noValidate>
        <div className="tabs" role="tablist" aria-label="How would you like to bring your reading?">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${ids}-tab-${t.id}`}
              aria-selected={mode === t.id}
              aria-controls={`${ids}-panel`}
              tabIndex={mode === t.id ? 0 : -1}
              className="tab"
              onClick={() => setMode(t.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  const n = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
                  setMode(n.id);
                  document.getElementById(`${ids}-tab-${n.id}`)?.focus();
                }
              }}
            >
              <span className="tab__no">0{i + 1}</span>
              <span className="tab__label">{t.label}</span>
              <span className="tab__hint">{t.hint}</span>
            </button>
          ))}
        </div>

        <div className="panel" role="tabpanel" id={`${ids}-panel`} aria-labelledby={`${ids}-tab-${mode}`}>
          {mode === "titles" && (
            <div className="titles">
              <div className="titles__head label" aria-hidden="true">
                <span />
                <span>Book, essay or article</span>
                <span>What stuck (optional)</span>
                <span>Month</span>
              </div>
              {rows.map((r, i) => (
                <div className="titles__row" key={i}>
                  <span className="titles__n" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <label className="sr-only" htmlFor={`${ids}-t${i}`}>
                    Title {i + 1}
                  </label>
                  <input
                    id={`${ids}-t${i}`}
                    className="field"
                    value={r.title}
                    placeholder={i === 0 ? "Walden, Henry David Thoreau" : i === 1 ? "Middlemarch" : "Another title"}
                    onChange={(e) => updateRow(i, { title: e.target.value })}
                    autoComplete="off"
                  />
                  <label className="sr-only" htmlFor={`${ids}-s${i}`}>
                    What stuck from title {i + 1}
                  </label>
                  <input
                    id={`${ids}-s${i}`}
                    className="field field--italic"
                    value={r.stuck}
                    placeholder={i === 0 ? "Simplify, simplify." : ""}
                    onChange={(e) => updateRow(i, { stuck: e.target.value })}
                    autoComplete="off"
                  />
                  <label className="sr-only" htmlFor={`${ids}-m${i}`}>
                    Month you read title {i + 1}
                  </label>
                  <select id={`${ids}-m${i}`} className="field field--select" value={r.month} onChange={(e) => updateRow(i, { month: e.target.value })}>
                    <option value="">—</option>
                    {MONTHS.map((m, k) => (
                      <option key={m} value={String(k + 1)}>
                        {m.slice(0, 3)}
                      </option>
                    ))}
                  </select>
                  {rows.length > 3 && (
                    <button type="button" className="titles__x" aria-label={`Remove row ${i + 1}`} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
                      ×
                    </button>
                  )}
                </div>
              ))}
              <div className="panel__foot">
                <button type="button" className="textlink linkbtn" onClick={() => setRows([...EXAMPLE_TITLES, blankRow()])}>
                  Fill with an example
                </button>
                <span className="label">Tip: write the title and author separated by a comma.</span>
              </div>
            </div>
          )}

          {mode === "paste" && (
            <div className="paste">
              <label htmlFor={`${ids}-paste`} className="label">
                Paste highlights, notes, a reading list, anything
              </label>
              <textarea
                id={`${ids}-paste`}
                className="field field--area"
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                placeholder={"Jan, Four Thousand Weeks: “the day will never arrive when you finally have everything under control”\nMarch — Middlemarch, finally…"}
                rows={12}
                maxLength={60000}
              />
              <div className="panel__foot">
                <button type="button" className="textlink linkbtn" onClick={() => setPaste(EXAMPLE_PASTE)}>
                  Fill with an example
                </button>
                <span className="label">
                  {pasteLines} lines · the sorting desk turns loose text into rows
                </span>
              </div>
            </div>
          )}

          {mode === "kindle" && (
            <div className="kindle">
              <label
                className={`drop${dragging ? " is-over" : ""}${kindle ? " has-file" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
              >
                <input type="file" accept=".txt,text/plain" className="sr-only" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
                <span className="drop__title">{kindle ? kindle.file : "Drop My Clippings.txt here"}</span>
                <span className="drop__sub">
                  {kindle ? "Read in your browser. Choose another file to replace it." : "or click to choose it. Plug in your Kindle and look in the documents folder."}
                </span>
              </label>
              {kindleError && (
                <p className="form-error" role="alert">
                  {kindleError}
                </p>
              )}
              {kindle && (
                <div className="kindle__summary" aria-live="polite">
                  <p className="kindle__count">
                    <strong>{kindle.items.length}</strong> highlights from 2026, across {kindle.books} books
                  </p>
                  <p className="label">
                    {kindle.entries} clippings read · {kindle.otherYears} from other years left out · {kindle.bookmarks} bookmarks skipped · {kindle.duplicates} duplicates merged
                  </p>
                  <ul className="kindle__preview">
                    {kindle.items.slice(0, 3).map((h, i) => (
                      <li key={i}>
                        <q>{h.text.length > 160 ? h.text.slice(0, 157) + "…" : h.text}</q> <em>{h.book}</em>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="panel__note">Only the highlight text, book, author and date leave your browser. Your Kindle's other files never do.</p>
            </div>
          )}
        </div>

        <div className="make__aside">
          <div className="pen">
            <label htmlFor={`${ids}-name`} className="label">
              Pen name for the cover
            </label>
            <input
              id={`${ids}-name`}
              className="field field--name"
              value={name}
              maxLength={40}
              placeholder="A Reader"
              onChange={(e) => setName(e.target.value)}
              autoComplete="nickname"
            />
          </div>
          <label className="check">
            <input type="checkbox" checked={commons} onChange={(e) => setCommons(e.target.checked)} />
            <span>
              Add my passages to <Link to="/commons">the Commons</Link> (anonymous)
            </span>
          </label>
          <p className="privacy">We store your highlights to print your edition. No account, no tracking.</p>

          {status && (
            <p className={`press-status${closed ? " is-closed" : ""}`}>
              <span className="status-dot" aria-hidden="true" />
              <span>
                {closed ? status.message || "The presses are closed for tonight." : status.message}
                {!closed && typeof status.sonnetLeftToday === "number" && (
                  <span className="press-status__sub">
                    {status.sonnetLeftToday > 0 ? `${status.sonnetLeftToday} full editions left today, then pocket editions` : "Full editions are sold out today: yours will be a pocket edition"}
                  </span>
                )}
              </span>
            </p>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {touched && !valid && (
            <p className="form-error" role="alert">
              {mode === "kindle" ? "Choose your My Clippings.txt with at least three 2026 highlights." : "Add at least three books or passages."}
            </p>
          )}

          <button type="submit" className="btn btn--accent make__submit" disabled={busy || closed} aria-disabled={!valid}>
            {busy ? "Sending to the press…" : "Print my edition"} {!busy && <span className="arrow" aria-hidden="true">→</span>}
          </button>
          <p className="make__count label">
            {count} {count === 1 ? "item" : "items"} ready{count < 3 ? ` · ${3 - count} more to go` : ""}
          </p>
          {closed && (
            <p>
              <Link to="/e/the-builder" className="textlink">
                Read a sample while you wait
              </Link>
            </p>
          )}
        </div>
      </form>
    </div>
  );
}

function splitAuthor(s: string): { book: string; author?: string } {
  // Split on the LAST separator, so "Thinking, Fast and Slow, Daniel Kahneman" keeps its whole title.
  const m = s.match(/^(.+)(?:\s*,\s*|\s+by\s+|\s+[—–-]\s+)(.+?)$/i);
  if (m && m[2].split(" ").length <= 5) return { book: m[1].trim(), author: m[2].trim() };
  return { book: s };
}

function readDraft(): { mode: InputMode; rows: TitleRow[]; paste: string; name: string; commons: boolean } | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
