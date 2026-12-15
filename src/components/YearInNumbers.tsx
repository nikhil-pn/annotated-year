import type { Edition } from "../shared/types";
import { cap, MON, monthName, num, spell } from "../lib/format";
import { useCountUp } from "../lib/hooks";
import { Ornament } from "./Ornament";

function Big({ value, label, sub }: { value: number; label: string; sub?: string }) {
  const n = useCountUp(value);
  return (
    <div className="big">
      <dt className="label">{label}</dt>
      <dd>
        <span className="big__n">{Math.round(n)}</span>
        {sub && <span className="big__sub">{sub}</span>}
      </dd>
    </div>
  );
}

export function YearInNumbers({ e }: { e: Edition }) {
  const s = e.stats!;
  const d = e.body!.design;
  const peak = Math.max(1, ...s.byMonth.map((m) => m.count));
  const peakMonth = s.byMonth.reduce((a, b) => (b.count > a.count ? b : a), s.byMonth[0] ?? { month: 0, count: 0 });
  const topMax = Math.max(1, ...s.topIdeas.map((t) => t.count));
  const longest = s.longest ? e.highlights[s.longest.id] : null;

  return (
    <div className="numbers">
      <dl className="numbers__bigs">
        <Big value={s.highlights} label="Passages kept" sub={e.mode === "titles" ? "books and notes" : "highlights and notes"} />
        <Big value={s.books} label="Books" sub={s.topBook && s.topBook.count > 1 ? `most marked: ${s.topBook.book}` : undefined} />
        {s.monthsActive > 0 ? (
          <Big value={s.monthsActive} label="Months with a pen in hand" sub="of twelve" />
        ) : (
          <Big value={s.topIdeas.length} label="Ideas found" sub="across your list" />
        )}
      </dl>

      {s.byMonth.length > 0 && (
        <figure className="months" aria-label="Passages per month">
          <figcaption className="label">Passages by month{peakMonth.count ? `, busiest in ${monthName(peakMonth.month)}` : ""}</figcaption>
          <div className="months__chart">
            {s.byMonth.map((m) => {
              const turn = s.turnMonth?.month === m.month;
              return (
                <div key={m.month} className={`months__col${turn ? " is-turn" : ""}`}>
                  <span className="months__v">{m.count || ""}</span>
                  <span className="months__bar" style={{ height: `${(m.count / peak) * 100}%` }} />
                  <span className="months__m">{MON[m.month - 1]}</span>
                  {turn && <span className="months__flag">the turn</span>}
                </div>
              );
            })}
          </div>
        </figure>
      )}

      <div className="numbers__grid">
        <div className="numbers__ideas">
          <p className="label label--accent">Ideas you highlighted most</p>
          <ol className="ideas">
            {s.topIdeas.map((t, i) => (
              <li key={t.idea} className={i === 0 ? "is-top" : ""}>
                <span className="ideas__name">{t.idea}</span>
                <span className="ideas__rule" aria-hidden="true">
                  <span style={{ width: `${(t.count / topMax) * 100}%` }} />
                </span>
                <span className="ideas__n">
                  {t.count}
                  {t.months > 0 && <span className="ideas__m"> · {t.months} mo</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="numbers__facts">
          {s.returningIdea && (
            <div className="fact">
              <p className="label">The idea you kept returning to</p>
              <p className="fact__big">{cap(s.returningIdea.idea)}</p>
              <p className="fact__sub">
                in {spell(s.returningIdea.months)} different months, {s.returningIdea.count} passages in all
              </p>
            </div>
          )}
          {s.turnMonth && (
            <div className="fact">
              <p className="label">The month your reading turned</p>
              <p className="fact__big">{monthName(s.turnMonth.month)}</p>
              <p className="fact__sub">
                from <em>{s.turnMonth.from}</em> to <em>{s.turnMonth.to}</em>, and it never went back
              </p>
            </div>
          )}
          {s.topBook && s.topBook.count > 1 && (
            <div className="fact">
              <p className="label">The book you marked most</p>
              <p className="fact__big fact__big--book">{s.topBook.book}</p>
              <p className="fact__sub">
                {s.topBook.author ? `${s.topBook.author}, ` : ""}
                {s.topBook.count} {s.topBook.count === 1 ? "passage" : "passages"}
              </p>
            </div>
          )}
          {longest && (
            <div className="fact">
              <p className="label">Your longest passage</p>
              <p className="fact__sub">
                {num(s.longest!.chars)} characters, from <em>{longest.book}</em>
              </p>
            </div>
          )}
        </div>

        <figure className="numbers__orn">
          <Ornament kind={d.ornament} palette={d.palette} stats={s} seed={e.slug} labels title="The cover ornament with its key: ideas by month" />
          <figcaption>
            <span className="label">The cover, with its key</span> {s.monthsActive > 0 ? "Each mark is one idea in one month. The heavier the mark, the more passages." : "Each mark is one of your ideas. With no dates given, they are spread evenly around the ring."}
          </figcaption>
        </figure>
      </div>

      <p className="numbers__note">
        <span className="pg-mark" aria-hidden="true">
          SQL
        </span>
        Every figure on these pages was computed in Postgres on Netlify Database, never by a model.
        {s.cacheHits > 0 && ` ${s.cacheHits} of your passages had already been tagged for another reader, so they cost nothing.`}
      </p>
    </div>
  );
}
