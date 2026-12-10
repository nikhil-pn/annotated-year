import { useState } from "react";
import { saveQuiz } from "../api";
import type { Edition } from "../shared/types";
import { smart } from "../lib/format";

export function Quiz({ e }: { e: Edition }) {
  const qs = e.body!.quiz;
  const [answers, setAnswers] = useState<(number | null)[]>(() => qs.map(() => null));
  const [best, setBest] = useState(e.quizBest);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const done = answers.every((a) => a !== null);
  const score = answers.reduce<number>((s, a, i) => s + (a === qs[i].answer ? 1 : 0), 0);

  function choose(qi: number, oi: number) {
    if (answers[qi] !== null) return;
    const next = answers.map((a, i) => (i === qi ? oi : a));
    setAnswers(next);
    if (next.every((a) => a !== null)) {
      const s = next.reduce<number>((acc, a, i) => acc + (a === qs[i].answer ? 1 : 0), 0);
      setSaving("saving");
      saveQuiz(e.slug, s, qs.length).then(
        (r) => {
          setBest(r.best);
          setSaving("saved");
        },
        () => setSaving("error"),
      );
    }
  }

  function reset() {
    setAnswers(qs.map(() => null));
    setSaving("idle");
  }

  return (
    <div className="quiz">
      <ol className="quiz__list">
        {qs.map((q, qi) => {
          const a = answers[qi];
          const h = e.highlights[q.cite];
          const parts = q.prompt.split("____");
          return (
            <li key={qi} className={`q${a !== null ? " is-answered" : ""}`}>
              <p className="q__kind label">{q.kind === "cloze" ? "Fill the gap" : "Name the source"}</p>
              <p className="q__prompt" id={`q-${qi}`}>
                {parts.map((p, i) => (
                  <span key={i}>
                    {smart(p)}
                    {i < parts.length - 1 && (
                      <span className="q__blank">{a !== null ? q.options[q.answer] : "   "}</span>
                    )}
                  </span>
                ))}
              </p>
              <div className="q__opts" role="group" aria-labelledby={`q-${qi}`}>
                {q.options.map((o, oi) => {
                  const state = a === null ? "" : oi === q.answer ? " is-right" : oi === a ? " is-wrong" : " is-dim";
                  return (
                    <button key={oi} type="button" className={`q__opt${state}`} onClick={() => choose(qi, oi)} disabled={a !== null} aria-pressed={a === oi}>
                      <span className="q__letter">{String.fromCharCode(65 + oi)}</span>
                      {o}
                    </button>
                  );
                })}
              </div>
              {a !== null && h && (
                <p className="q__source" aria-live="polite">
                  <span className="label">{a === q.answer ? "Retained" : "Not quite"}</span> {smart(`"${truncate(h.text, 170)}"`)}{" "}
                  <em>{h.book}</em>
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="quiz__result" aria-live="polite">
        {done ? (
          <>
            <p className="quiz__score">
              Retained <strong>{score}</strong>
              <span>/{qs.length}</span>
            </p>
            <p className="quiz__note">
              {saving === "saving" && "Filing your score with the statistics desk…"}
              {saving === "saved" && best && `Best on record for this edition: ${best.score}/${best.total}. It is printed in the colophon.`}
              {saving === "error" && "We could not file your score, but you know what you know."}
            </p>
            <button type="button" className="btn btn--ghost btn--small" onClick={reset}>
              Try again
            </button>
          </>
        ) : (
          <p className="quiz__note">
            {answers.filter((a) => a !== null).length} of {qs.length} answered
            {best ? ` · best on record ${best.score}/${best.total}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}

export function truncate(s: string, n: number) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  return cut.slice(0, cut.lastIndexOf(" ")) + "…";
}
