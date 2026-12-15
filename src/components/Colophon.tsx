import "../styles/receipts.css";
import type { Edition } from "../shared/types";
import { DESK_LABELS, fmtCredits, fmtMs, modelLabel, num, PROVIDER_LABELS, usd } from "../lib/format";

export function Receipts({ receipts, compact }: { receipts: Edition["receipts"]; compact?: boolean }) {
  const totals = receipts.reduce(
    (t, r) => ({ in: t.in + r.inputTokens, out: t.out + r.outputTokens, credits: t.credits + r.credits, ms: t.ms + r.ms }),
    { in: 0, out: 0, credits: 0, ms: 0 },
  );
  return (
    <div className="receipts-wrap">
      <table className={`receipts${compact ? " receipts--compact" : ""}`}>
        <thead>
          <tr>
            <th scope="col">Desk</th>
            <th scope="col">Model</th>
            {!compact && <th scope="col">Provider</th>}
            <th scope="col" className="num">In</th>
            <th scope="col" className="num">Out</th>
            <th scope="col" className="num">Credits</th>
            <th scope="col" className="num">Time</th>
            {!compact && <th scope="col">Notes</th>}
          </tr>
        </thead>
        <tbody>
          {receipts.map((r, i) => (
            <tr key={i} className={r.provider === "cache" ? "is-cache" : ""}>
              <td>{DESK_LABELS[r.desk]}</td>
              <td className="receipts__model">{modelLabel(r.model)}</td>
              {!compact && <td>{PROVIDER_LABELS[r.provider]}</td>}
              <td className="num">{r.inputTokens ? num(r.inputTokens) : "–"}</td>
              <td className="num">{r.outputTokens ? num(r.outputTokens) : "–"}</td>
              <td className="num">{fmtCredits(r.credits)}</td>
              <td className="num">{fmtMs(r.ms)}</td>
              {!compact && <td className="receipts__note">{r.note ?? ""}</td>}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={compact ? 2 : 3}>
              Total
            </th>
            <td className="num">{num(totals.in)}</td>
            <td className="num">{num(totals.out)}</td>
            <td className="num">{fmtCredits(totals.credits)}</td>
            <td className="num">{fmtMs(totals.ms)}</td>
            {!compact && <td className="receipts__note">about {usd(totals.credits)} at 180 credits to the dollar</td>}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function Colophon({ e }: { e: Edition }) {
  const editor = e.receipts.find((r) => r.desk === "editor");
  const pocket = editor && /haiku/i.test(editor.model);
  const copy = e.receipts.filter((r) => r.desk === "copy" && r.provider !== "cache");
  const s = e.stats!;
  const printed = e.completedAt ? new Date(e.completedAt).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) : "";
  return (
    <div className="colophon">
      <div className="colophon__prose">
        <p>
          This edition was made from {s.highlights} passages across {s.books} books. The copy desk ({copy[0] ? modelLabel(copy[0].model) : "a small model"}, via Netlify AI
          Gateway) tagged each passage with ideas from a fixed vocabulary; {s.cacheHits ? `${s.cacheHits} ${s.cacheHits === 1 ? "was" : "were"} already in the shared tag cache, so ${s.cacheHits === 1 ? "it" : "they"} cost nothing; ` : ""}
          the statistics desk counted the year in Postgres on Netlify Database; and the editor-in-chief ({editor ? modelLabel(editor.model) : "Claude"}) wrote the words and
          the design brief in a single call.
          {pocket && " Tonight's Sonnet budget had run out, so the press printed a pocket edition with Haiku and said so here."}
        </p>
        <p>
          The cover ornament was drawn in the browser from the month-by-month table of your ideas. No images were generated. Set in Fraunces and Newsreader, with
          receipts in IBM Plex Mono. Printed on Netlify{printed ? `, ${printed} UTC` : ""}.
        </p>
        {e.quizBest && (
          <p className="colophon__retained">
            Retained {e.quizBest.score}/{e.quizBest.total} on the recall quiz.
          </p>
        )}
      </div>
      <Receipts receipts={e.receipts} />
    </div>
  );
}
