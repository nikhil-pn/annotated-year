// The generative cover ornament. Every mark is drawn from stats.ideaByMonth (computed in Postgres):
// no two readers' years produce the same picture.
import { memo } from "react";
import type { EditionStats, Idea } from "../shared/types";
import { ORNAMENTS } from "../shared/types";
import { MON, seeded } from "../lib/format";
import { paletteOf } from "../lib/palettes";

export type OrnamentKind = (typeof ORNAMENTS)[number];

interface Props {
  kind: OrnamentKind;
  palette: string;
  stats: EditionStats;
  seed: string;
  className?: string;
  /** Draw month/idea labels (used outside the cover, e.g. in the numbers spread). */
  labels?: boolean;
  title?: string;
  /** Light marks on a dark ground (monolith covers). */
  invert?: boolean;
}

type Cell = { month: number; idea: Idea; count: number };

/** Ideas in rank order + a month×idea matrix. Falls back to an even spread if the reader gave no dates. */
function shape(stats: EditionStats, maxIdeas: number) {
  let cells: Cell[] = stats.ideaByMonth;
  const ranked: Idea[] = stats.topIdeas.map((t) => t.idea);
  for (const c of cells) if (!ranked.includes(c.idea)) ranked.push(c.idea);
  const ideas = ranked.slice(0, maxIdeas);
  if (!cells.length) {
    // no dates: lay each idea's count across the year deterministically
    cells = stats.topIdeas.flatMap((t, i) =>
      Array.from({ length: Math.max(1, Math.min(12, t.count)) }, (_, k) => ({
        month: ((i * 5 + k * 7) % 12) + 1,
        idea: t.idea,
        count: 1,
      })),
    );
  }
  const grid = new Map<string, number>();
  for (const c of cells) if (ideas.includes(c.idea)) grid.set(`${c.month}|${c.idea}`, (grid.get(`${c.month}|${c.idea}`) ?? 0) + c.count);
  const max = Math.max(1, ...grid.values());
  const at = (m: number, idea: Idea) => grid.get(`${m}|${idea}`) ?? 0;
  const monthTotal = (m: number) => ideas.reduce((s, i) => s + at(m, i), 0);
  return { ideas, at, max, monthTotal };
}

/** Smooth closed ribbon through points with varying half-widths (Catmull-Rom to cubic Bezier). */
function ribbon(pts: { x: number; y: number; h: number }[]) {
  const top = pts.map((p) => [p.x, p.y - p.h] as const);
  const bot = pts.map((p) => [p.x, p.y + p.h] as const).reverse();
  const curve = (a: (readonly [number, number])[]) => {
    let d = "";
    for (let i = 0; i < a.length - 1; i++) {
      const p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(a.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  };
  return `M ${top[0][0].toFixed(1)} ${top[0][1].toFixed(1)}${curve(top)} L ${bot[0][0].toFixed(1)} ${bot[0][1].toFixed(1)}${curve(bot)} Z`;
}

function Weave({ stats, c, seed, labels }: { stats: EditionStats; c: ReturnType<typeof paletteOf>; seed: string; labels?: boolean }) {
  const { ideas, at, max } = shape(stats, 7);
  const rnd = seeded(seed + "weave");
  const L = labels ? 175 : 20, R = 580, T = 70, B = 530;
  const xs = Array.from({ length: 12 }, (_, i) => L + ((R - L) / 11) * i);
  const gap = (B - T) / Math.max(1, ideas.length - 1);
  const ys = ideas.map((_, i) => (ideas.length === 1 ? (T + B) / 2 : T + gap * i));
  const maxH = Math.min(gap * 0.62, 46);
  return (
    <g>
      {/* warp: one thread per month, behind */}
      {xs.map((x, m) => (
        <line key={m} x1={x} y1={T - 50} x2={x} y2={B + 50} stroke={c.ink} strokeOpacity={0.45} strokeWidth={1.2} />
      ))}
      {ideas.map((idea, r) => {
        const y = ys[r];
        const sway = 3 + rnd() * 5;
        const pts = [
          { x: L - 40, y, h: 0.7 },
          ...xs.map((x, m) => {
            const k = at(m + 1, idea);
            return { x, y: y + Math.sin(m * 0.9 + r * 1.7) * sway, h: k ? 2.5 + (k / max) * maxH : 0.7 };
          }),
          { x: R + 40, y, h: 0.7 },
        ];
        const fill = r === 0 ? c.accent : c.ink;
        return (
          <g key={idea}>
            <path d={ribbon(pts)} fill={fill} opacity={r === 0 ? 1 : 0.92 - r * 0.06} />
            {/* the warp passes over the weft on alternate crossings */}
            {xs.map((x, m) =>
              (m + r) % 2 === 0 && at(m + 1, idea) ? (
                <g key={m}>
                  <line x1={x} y1={pts[m + 1].y - pts[m + 1].h - 2} x2={x} y2={pts[m + 1].y + pts[m + 1].h + 2} stroke={c.paper} strokeWidth={5} />
                  <line x1={x} y1={pts[m + 1].y - pts[m + 1].h - 2} x2={x} y2={pts[m + 1].y + pts[m + 1].h + 2} stroke={c.ink} strokeOpacity={0.55} strokeWidth={1.2} />
                </g>
              ) : null,
            )}
            {labels && (
              <text x={L - 46} y={y + 5} textAnchor="end" className="orn-label">
                {idea}
              </text>
            )}
          </g>
        );
      })}
      {labels &&
        xs.map((x, m) => (
          <text key={m} x={x} y={B + 76} textAnchor="middle" className="orn-label">
            {MON[m][0]}
          </text>
        ))}
    </g>
  );
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function Rings({ stats, c, labels }: { stats: EditionStats; c: ReturnType<typeof paletteOf>; labels?: boolean }) {
  const { ideas, at, max } = shape(stats, 7);
  const cx = 300, cy = 300;
  const step = 230 / Math.max(ideas.length, 1);
  const seg = (Math.PI * 2) / 12;
  return (
    <g>
      <circle cx={cx} cy={cy} r={10} fill={c.accent} />
      <circle cx={cx} cy={cy} r={268} fill="none" stroke={c.ink} strokeOpacity={0.3} strokeWidth={0.8} />
      {Array.from({ length: 12 }, (_, m) => {
        const a = -Math.PI / 2 + seg * m;
        return (
          <line key={m} x1={cx + 262 * Math.cos(a)} y1={cy + 262 * Math.sin(a)} x2={cx + 276 * Math.cos(a)} y2={cy + 276 * Math.sin(a)} stroke={c.ink} strokeOpacity={0.6} strokeWidth={1} />
        );
      })}
      {ideas.map((idea, i) => {
        const r = 34 + step * i + step / 2;
        return (
          <g key={idea}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={i === 0 ? c.accent : c.ink} strokeOpacity={0.35} strokeWidth={0.7} strokeDasharray="1 3" />
            {Array.from({ length: 12 }, (_, m) => {
              const k = at(m + 1, idea);
              if (!k) return null;
              const a0 = -Math.PI / 2 + seg * m + 0.05;
              const a1 = a0 + seg - 0.1;
              return (
                <path key={m} d={arc(cx, cy, r, a0, a1)} fill="none" stroke={i === 0 ? c.accent : c.ink} strokeWidth={Math.min(step - 3, step * 0.45 + (k / max) * step * 0.5)} strokeLinecap="butt" opacity={i === 0 ? 1 : 0.88 - i * 0.06} />
              );
            })}
            {labels && (
              <text x={cx + 6} y={cy - r + 4} className="orn-label">
                {idea}
              </text>
            )}
          </g>
        );
      })}
      {labels &&
        Array.from({ length: 12 }, (_, m) => {
          const a = -Math.PI / 2 + seg * (m + 0.5);
          return (
            <text key={m} x={cx + 292 * Math.cos(a)} y={cy + 292 * Math.sin(a) + 4} textAnchor="middle" className="orn-label">
              {MON[m][0]}
            </text>
          );
        })}
    </g>
  );
}

function Bars({ stats, c, labels }: { stats: EditionStats; c: ReturnType<typeof paletteOf>; labels?: boolean }) {
  const { ideas, at, monthTotal } = shape(stats, 8);
  const totals = Array.from({ length: 12 }, (_, m) => monthTotal(m + 1));
  const peak = Math.max(1, ...totals);
  const L = 70, R = 560, T = 50;
  const rowH = 500 / 12;
  return (
    <g>
      {totals.map((t, m) => {
        const y = T + rowH * m + rowH / 2;
        let x = L;
        const width = ((R - L) * t) / peak;
        return (
          <g key={m}>
            <line x1={L} y1={y + rowH / 2 - 2} x2={R} y2={y + rowH / 2 - 2} stroke={c.ink} strokeOpacity={0.22} strokeWidth={0.6} />
            <text x={L - 16} y={y + 5} textAnchor="end" className="orn-label orn-label--bars" fill={c.ink}>
              {labels ? MON[m] : MON[m][0]}
            </text>
            {t === 0 && <line x1={L} y1={y} x2={L + 14} y2={y} stroke={c.ink} strokeWidth={1} />}
            {ideas.map((idea, i) => {
              const k = at(m + 1, idea);
              if (!k) return null;
              const w = (width * k) / t - 4;
              const seg = (
                <line key={idea} x1={x} y1={y} x2={x + Math.max(2, w)} y2={y} stroke={i === 0 ? c.accent : c.ink} strokeWidth={i === 0 ? rowH * 0.58 : rowH * (0.42 - i * 0.035)} opacity={i === 0 ? 1 : 0.92 - i * 0.07} />
              );
              x += w + 4;
              return seg;
            })}
          </g>
        );
      })}
    </g>
  );
}

function Stars({ stats, c, seed, labels }: { stats: EditionStats; c: ReturnType<typeof paletteOf>; seed: string; labels?: boolean }) {
  const { ideas, at, max } = shape(stats, 7);
  const rnd = seeded(seed + "stars");
  const cx = 300, cy = 300;
  const seg = (Math.PI * 2) / 12;
  const dust = Array.from({ length: 140 }, () => ({ x: rnd() * 600, y: rnd() * 600, r: rnd() * 1.2 + 0.3 }));
  const star = (x: number, y: number, s: number) =>
    `M ${x} ${y - s} L ${x + s * 0.22} ${y - s * 0.22} L ${x + s} ${y} L ${x + s * 0.22} ${y + s * 0.22} L ${x} ${y + s} L ${x - s * 0.22} ${y + s * 0.22} L ${x - s} ${y} L ${x - s * 0.22} ${y - s * 0.22} Z`;
  return (
    <g>
      {dust.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={c.ink} opacity={0.35} />
      ))}
      <circle cx={cx} cy={cy} r={272} fill="none" stroke={c.ink} strokeOpacity={0.25} strokeWidth={0.7} strokeDasharray="2 5" />
      {ideas.map((idea, i) => {
        const pts = Array.from({ length: 12 }, (_, m) => {
          const k = at(m + 1, idea);
          if (!k) return null;
          const jitter = (rnd() - 0.5) * 22;
          const r = 262 - (ideas.length > 1 ? (i / (ideas.length - 1)) * 200 : 100) + jitter;
          const a = -Math.PI / 2 + seg * (m + 0.5) + (rnd() - 0.5) * 0.18;
          return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), k };
        }).filter((p): p is { x: number; y: number; k: number } => !!p);
        const color = i === 0 ? c.accent : c.ink;
        return (
          <g key={idea}>
            {pts.length > 1 && (
              <polyline points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")} fill="none" stroke={color} strokeWidth={i === 0 ? 2.2 : 1.1} strokeOpacity={i === 0 ? 0.95 : 0.6} />
            )}
            {pts.map((p, j) =>
              p.k > 1 || i === 0 ? (
                <path key={j} d={star(p.x, p.y, 9 + (p.k / max) * 16)} fill={color} />
              ) : (
                <circle key={j} cx={p.x} cy={p.y} r={4.2} fill={color} />
              ),
            )}
            {labels && pts[0] && (
              <text x={pts[0].x + 10} y={pts[0].y - 8} className="orn-label">
                {idea}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

export const Ornament = memo(function Ornament({ kind, palette, stats, seed, className, labels, title, invert }: Props) {
  const base = paletteOf(palette);
  const c = invert ? { ...base, ink: base.paper, paper: base.ink, accent: base.soft } : base;
  const k: OrnamentKind = (ORNAMENTS as readonly string[]).includes(kind) ? kind : "weave";
  const vb = labels ? "-20 -20 660 660" : "0 0 600 600";
  return (
    <svg className={className} viewBox={vb} role="img" aria-label={title ?? `Generative ${k} ornament drawn from this reader's ideas by month`} preserveAspectRatio="xMidYMid meet">
      {k === "weave" && <Weave stats={stats} c={c} seed={seed} labels={labels} />}
      {k === "rings" && <Rings stats={stats} c={c} labels={labels} />}
      {k === "bars" && <Bars stats={stats} c={c} labels={labels} />}
      {k === "stars" && <Stars stats={stats} c={c} seed={seed} labels={labels} />}
    </svg>
  );
});
