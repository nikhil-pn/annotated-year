import type { Edition } from "../shared/types";
import { LAYOUTS } from "../shared/types";
import { noWidow, roman, seeded, spell } from "../lib/format";
import { paletteVars } from "../lib/palettes";
import { Ornament } from "./Ornament";
import "../styles/cover.css";

export type Layout = (typeof LAYOUTS)[number];

export function issueNumber(slug: string) {
  return 1 + Math.floor(seeded(slug)() * 360);
}

/** A faux barcode whose bars encode the edition's monthly counts. Purely decorative, but honest. */
function Barcode({ e }: { e: Edition }) {
  const months = e.stats?.byMonth.length ? e.stats.byMonth.map((m) => m.count) : [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8];
  const rnd = seeded(e.slug + "bar");
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (const m of [2, ...months, 2]) {
    for (let i = 0; i < 3; i++) {
      const w = i === 0 ? 1 + Math.min(4, m) : 1 + Math.round(rnd() * 2);
      bars.push({ x, w });
      x += w + 1 + Math.round(rnd() * 2);
    }
  }
  return (
    <svg className="cover__barcode" viewBox={`0 0 ${x} 30`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={30} />
      ))}
    </svg>
  );
}

interface CoverProps {
  edition: Edition;
  /** Override layout/ornament/palette (used by the design specimens on /how). */
  layout?: Layout;
  ornament?: "weave" | "rings" | "bars" | "stars";
  palette?: string;
  mini?: boolean;
  animate?: boolean;
  headingLevel?: "h1" | "h2" | "p";
}

export function Cover({ edition: e, layout, ornament, palette, mini, animate, headingLevel = "h2" }: CoverProps) {
  const body = e.body;
  const stats = e.stats;
  if (!body || !stats) return null;
  const d = body.design;
  const L: Layout = layout ?? ((LAYOUTS as readonly string[]).includes(d.layout) ? d.layout : "classic");
  const pal = palette ?? d.palette;
  const Title = headingLevel;
  const no = issueNumber(e.slug);
  const lines = d.coverLines.slice(0, 4);

  return (
    <article
      className={`cover cover--${L}${mini ? " cover--mini" : ""}${animate ? " cover--animate" : ""}`}
      style={paletteVars(pal)}
      aria-label={`Cover: ${body.title}, ${d.issueName}, edited from the margins of ${e.readerName}`}
    >
      <div className="cover__grain" aria-hidden="true" />
      <div className="cover__page">
      <header className="cover__mast">
        <div className="cover__folio">
          <span>Vol. MMXXVI</span>
          <span className="cover__dot" aria-hidden="true" />
          <span>No. {roman(no)}</span>
          <span className="cover__folio-right">{stats.highlights} passages</span>
        </div>
        <p className="cover__masthead">
          The <em>Annotated</em> Year
        </p>
      </header>

      <div className="cover__art">
        <Ornament kind={ornament ?? d.ornament} palette={pal} stats={stats} seed={e.slug} className="cover__svg" invert={L === "monolith"} />
      </div>

      <div className="cover__title">
        <p className="cover__issue">{d.issueName}</p>
        <Title className="cover__headline">{noWidow(body.title)}</Title>
        {!mini && <p className="cover__dek">{body.dek}</p>}
      </div>

      {!mini && (
        <ul className="cover__lines">
          {lines.map((l, i) => (
            <li key={i}>
              <span className="cover__line-no">{String(i + 1).padStart(2, "0")}</span>
              {l}
            </li>
          ))}
        </ul>
      )}

      <footer className="cover__foot">
        <span className="cover__reader">
          <span className="cover__from">From the margins of</span> {e.readerName}
        </span>
        {!mini && (
          <span className="cover__meta">
            {spell(stats.books)} books · {spell(stats.monthsActive || 0)} months
          </span>
        )}
        {!mini && <Barcode e={e} />}
      </footer>
      </div>
    </article>
  );
}

/** A typographic cover for list views where only the title/palette are known (no stats). */
export function CoverCard({ slug, title, issueName, readerName, palette }: { slug: string; title: string; issueName: string; readerName: string; palette: string }) {
  const rnd = seeded(slug);
  const rules = Array.from({ length: 9 }, () => 0.25 + rnd() * 0.75);
  return (
    <div className="covercard" style={paletteVars(palette)}>
      <div className="cover__grain" aria-hidden="true" />
      <p className="covercard__mast">
        The <em>Annotated</em> Year
      </p>
      <div className="covercard__rules" aria-hidden="true">
        {rules.map((w, i) => (
          <span key={i} style={{ width: `${w * 100}%`, opacity: i % 3 === 0 ? 1 : 0.55 }} className={i % 3 === 0 ? "is-accent" : ""} />
        ))}
      </div>
      <p className="covercard__issue">{issueName}</p>
      <p className="covercard__title">{noWidow(title)}</p>
      <p className="covercard__reader">{readerName}</p>
    </div>
  );
}
