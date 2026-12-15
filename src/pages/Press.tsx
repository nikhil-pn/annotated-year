import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError, getEdition } from "../api";
import { DESK_LABELS, fmtCredits, fmtMs, modelLabel, num } from "../lib/format";
import { useDocumentTitle } from "../lib/hooks";
import type { Edition, Receipt, Stage } from "../shared/types";
import "../styles/press.css";

const ORDER: Stage[] = ["queued", "sorting", "tagging", "counting", "writing", "setting", "done"];

// Name the model that actually did the work (from its receipts), and say so when a desk fell back.
function liveWho(stage: Stage, planned: string, receipts: Receipt[]): string {
  const desk = stage === "sorting" ? "sorting" : stage === "tagging" ? "copy" : stage === "writing" ? "editor" : null;
  if (!desk) return planned;
  const rs = receipts.filter((r) => r.desk === desk && r.provider !== "cache");
  if (!rs.length) return planned;
  const ok = rs.filter((r) => !/^failed/.test(r.note ?? ""));
  if (!ok.length) return "Model unavailable · simple fallback used";
  const last = ok[ok.length - 1];
  return `${modelLabel(last.model)} · AI Gateway${/fallback/.test(last.note ?? "") ? " (fallback)" : ""}`;
}

const DESKS: { stage: Stage; name: string; who: string; doing: string; done: string }[] = [
  { stage: "sorting", name: "Sorting desk", who: "DeepSeek V4 Flash · AI Gateway", doing: "Turning your pages into passages", done: "Passages sorted" },
  { stage: "tagging", name: "Copy desk", who: "DeepSeek V4 Flash · AI Gateway", doing: "Tagging every passage with three ideas", done: "Every passage tagged" },
  { stage: "counting", name: "Statistics desk", who: "Postgres · Netlify Database", doing: "Counting your year in SQL", done: "The numbers are in" },
  { stage: "writing", name: "Editor-in-chief", who: "Claude Sonnet 5.5 · AI Gateway", doing: "Reading your margins, writing the issue", done: "Copy filed" },
  { stage: "setting", name: "Art director", who: "Same call · drawn in your browser", doing: "Choosing the ink, setting the type", done: "Type set" },
];

export default function Press() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const [e, setE] = useState<Edition | null>(null);
  const [error, setError] = useState<string>("");
  const [now, setNow] = useState(Date.now());
  useDocumentTitle(e && e.stage !== "done" ? `${e.stageDetail.message ?? "Printing"} · The press room` : "The press room · The Annotated Year");

  useEffect(() => {
    let live = true;
    let timer = 0;
    let misses = 0;
    const tick = async () => {
      try {
        const ed = await getEdition(slug);
        if (!live) return;
        misses = 0;
        setE(ed);
        if (ed.stage === "done") {
          timer = window.setTimeout(() => navigate(`/e/${slug}`, { replace: true, state: { fresh: true } }), 1400);
          return;
        }
        if (ed.stage === "failed") return;
      } catch (err) {
        if (!live) return;
        if (err instanceof ApiError && err.status === 404) {
          setError("We could not find that edition on the press.");
          return;
        }
        if (++misses > 6) {
          setError("Lost contact with the press room. Your edition may still be printing.");
          return;
        }
      }
      timer = window.setTimeout(tick, 1500);
    };
    void tick();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [slug, navigate]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (error)
    return (
      <div className="state page">
        <div>
          <h1>{error}</h1>
          <p className="press-actions">
            <button className="btn" onClick={() => window.location.reload()}>
              Look again
            </button>
            <Link className="btn btn--ghost" to="/e/the-builder">
              Read a sample
            </Link>
          </p>
        </div>
      </div>
    );

  const stage = e?.stage ?? "queued";
  const idx = ORDER.indexOf(stage);
  const failed = stage === "failed";
  const desks = DESKS.filter((d) => d.stage !== "sorting" || e?.mode === "paste" || e?.receipts.some((r) => r.desk === "sorting"));
  const receipts = e?.receipts ?? [];
  const credits = receipts.reduce((s, r) => s + r.credits, 0);
  const tokens = receipts.reduce((s, r) => s + r.inputTokens + r.outputTokens, 0);
  const cacheHits = e?.stats?.cacheHits ?? parseCache(receipts);
  const done = e?.stageDetail.done ?? 0;
  const total = e?.stageDetail.total ?? 0;
  const elapsed = e ? Math.max(0, Math.round(((e.completedAt ? new Date(e.completedAt).getTime() : now) - new Date(e.createdAt).getTime()) / 1000)) : 0;

  const progress = failed ? 0 : Math.min(1, (Math.max(0, idx - 1) + (stage === "tagging" && total ? done / total : 0)) / (ORDER.length - 2));

  return (
    <div className={`press page${failed ? " is-failed" : ""}${stage === "done" ? " is-done" : ""}`}>
      <div className="dateline label">
        <span>The press room</span>
        <span>Edition for {e?.readerName ?? "…"}</span>
        <span>
          {String(Math.floor(elapsed / 60)).padStart(2, "0")}:{String(elapsed % 60).padStart(2, "0")} on the press
        </span>
      </div>

      <section className="press__stage" aria-live="polite">
        <p className="label label--accent">{failed ? "Stopped" : stage === "done" ? "Off the press" : "Now printing"}</p>
        <h1 className="press__headline">
          {failed ? "The press jammed." : stage === "done" ? "Your edition is ready." : e?.stageDetail.message ?? "Warming the presses"}
          {!failed && stage !== "done" && <span className="press-dots" aria-hidden="true" />}
        </h1>
        {failed ? (
          <div className="press__failed">
            <p>{e?.stageDetail.message || "One of the desks failed. Nothing was charged twice: tags already paid for are cached."}</p>
            <p className="press-actions">
              <Link className="btn btn--accent" to="/make">
                Try again
              </Link>
              <Link className="btn btn--ghost" to="/e/the-builder">
                Read a sample edition
              </Link>
            </p>
          </div>
        ) : (
          <div className="press__rule" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Printing progress">
            <span style={{ transform: `scaleX(${stage === "done" ? 1 : progress})` }} />
          </div>
        )}
      </section>

      <div className="press__grid">
        <ol className="desklist">
          {desks.map((d) => {
            const di = ORDER.indexOf(d.stage);
            const state = failed && di === idx ? "failed" : idx > di ? "done" : idx === di ? "active" : "waiting";
            return (
              <li key={d.stage} className={`deskrow is-${state}`}>
                <span className="deskrow__mark" aria-hidden="true" />
                <div>
                  <p className="deskrow__name">
                    {d.name}
                    <span className="sr-only"> ({state})</span>
                  </p>
                  <p className="deskrow__who label">{liveWho(d.stage, d.who, e?.receipts ?? [])}</p>
                  <p className="deskrow__doing">
                    {state === "done" ? d.done : state === "active" ? d.doing : state === "failed" ? "Stopped here" : "Waiting"}
                    {state === "active" && d.stage === "tagging" && total > 0 && (
                      <span className="deskrow__count">
                        {" "}
                        · {done} of {total}
                      </span>
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="press__side">
          <dl className="counters">
            <div>
              <dt className="label">Passages tagged</dt>
              <dd>
                {idx > ORDER.indexOf("tagging") ? total || done : done}
                <span>/{total || "…"}</span>
              </dd>
            </div>
            <div>
              <dt className="label">Already tagged by another reader</dt>
              <dd>{cacheHits}</dd>
            </div>
            <div>
              <dt className="label">Tokens</dt>
              <dd>{num(tokens)}</dd>
            </div>
            <div>
              <dt className="label">Credits so far</dt>
              <dd>{fmtCredits(credits)}</dd>
            </div>
          </dl>

          <div className="slips">
            <p className="label">Receipts, as they arrive</p>
            {receipts.length === 0 && <p className="slips__empty">No calls yet. The first receipt prints when a desk finishes its work.</p>}
            <ol>
              {receipts.map((r, i) => (
                <li key={i} className={`slip${r.provider === "cache" ? " is-cache" : ""}`}>
                  <span className="slip__desk">{DESK_LABELS[r.desk]}</span>
                  <span className="slip__model">{modelLabel(r.model)}</span>
                  <span className="slip__nums">
                    {r.provider === "cache" ? "0 tokens" : `${num(r.inputTokens)} in · ${num(r.outputTokens)} out`} · {fmtCredits(r.credits)} cr · {fmtMs(r.ms)}
                  </span>
                  {r.note && <span className="slip__note">{r.note}</span>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function parseCache(rs: Receipt[]) {
  const c = rs.find((r) => r.provider === "cache");
  const m = c?.note?.match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}
