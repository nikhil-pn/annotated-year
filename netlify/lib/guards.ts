// Credit guards. The free Netlify plan has 300 credits/month for everything; running out pauses the site.
// So: a monthly AI budget kill-switch (samples stay readable), a daily frontier budget (then Haiku "pocket editions"),
// and a per-reader limit on new editions. All of it is just SQL over the ai_calls receipts.
import { sql } from "./db";
import { MODELS } from "./ai";

export const AI_MONTHLY_CREDITS = Number(process.env.AI_MONTHLY_CREDITS ?? 150);
export const SONNET_EDITIONS_PER_DAY = Number(process.env.SONNET_EDITIONS_PER_DAY ?? 2);
export const EDITIONS_PER_READER_PER_HOUR = Number(process.env.EDITIONS_PER_READER_PER_HOUR ?? 4);

// Netlify's usage period starts on the 15th at 00:00 Pacific (08:00 UTC), so the AI budget follows that period,
// not the calendar month: otherwise two "months" of AI spend could land in one Netlify period.
export const AI_PERIOD_DAY = Math.min(28, Math.max(1, Number(process.env.AI_PERIOD_DAY ?? 15)));

export async function monthSpend(): Promise<number> {
  const [r] = await sql<{ c: string }>`
    SELECT COALESCE(sum(credits), 0)::text AS c FROM ai_calls
    WHERE created_at >= (
      SELECT (CASE WHEN now() AT TIME ZONE 'UTC' >= s THEN s ELSE s - interval '1 month' END) AT TIME ZONE 'UTC'
      FROM (SELECT date_trunc('month', now() AT TIME ZONE 'UTC') + make_interval(days => ${AI_PERIOD_DAY - 1}::int, hours => 8) AS s) p
    )`;
  return Number(r?.c ?? 0);
}

export const SITE_EDITIONS_PER_HOUR = Number(process.env.SITE_EDITIONS_PER_HOUR ?? 30);
// Worst-case credits an unfinished edition may still spend (a Sonnet edition measures ~6).
const RESERVE_SONNET = 7, RESERVE_POCKET = 1;

/** Sonnet editions today: editions admitted with Sonnet, plus receipts from editions admitted before that column existed. */
export async function sonnetEditionsToday(): Promise<number> {
  const [r] = await sql<{ n: number }>`
    SELECT (
      (SELECT count(*) FROM editions
        WHERE editor_model = ${MODELS.editor} AND NOT is_sample AND stage <> 'failed' AND created_at >= date_trunc('day', now()))
      +
      (SELECT count(*) FROM ai_calls a LEFT JOIN editions e ON e.id = a.edition_id
        WHERE a.desk = 'editor' AND a.model = ${MODELS.editor} AND a.credits > 0 AND a.created_at >= date_trunc('day', now())
          AND (e.id IS NULL OR e.editor_model IS NULL))
    )::int AS n`;
  return r?.n ?? 0;
}

/** Credits that editions still on the press may yet spend: counted against the cap before they spend it. */
export async function reservedCredits(): Promise<number> {
  const [r] = await sql<{ c: string }>`
    SELECT COALESCE(sum(CASE WHEN editor_model = ${MODELS.editor} THEN ${RESERVE_SONNET}::numeric ELSE ${RESERVE_POCKET}::numeric END), 0)::text AS c
    FROM editions WHERE stage NOT IN ('done', 'failed') AND NOT is_sample AND created_at > now() - interval '30 minutes'`;
  return Number(r?.c ?? 0);
}

export async function siteEditionsLastHour(): Promise<number> {
  const [r] = await sql<{ n: number }>`SELECT count(*)::int AS n FROM editions WHERE NOT is_sample AND created_at > now() - interval '1 hour'`;
  return r?.n ?? 0;
}

export async function pickEditorModel(): Promise<string> {
  return (await sonnetEditionsToday()) < SONNET_EDITIONS_PER_DAY ? MODELS.editor : MODELS.editorPocket;
}

export async function pressStatus() {
  const [spent, reserved, sonnet] = await Promise.all([monthSpend(), reservedCredits(), sonnetEditionsToday()]);
  const open = spent + reserved < AI_MONTHLY_CREDITS;
  const editorModel = sonnet < SONNET_EDITIONS_PER_DAY ? MODELS.editor : MODELS.editorPocket;
  return {
    pressesOpen: open,
    editorModel,
    sonnetLeftToday: Math.max(0, SONNET_EDITIONS_PER_DAY - sonnet),
    creditsSpentThisMonth: Math.round(spent * 100) / 100,
    creditBudget: AI_MONTHLY_CREDITS,
    message: !open
      ? "The presses are resting until next month (this site runs on a free plan). Every edition already printed is still here to read."
      : editorModel === MODELS.editor
        ? "Tonight's editor: Claude Sonnet 5.5"
        : "Sonnet's shift is over for today. Tonight's pocket edition is edited by Claude Haiku 5.5.",
  };
}

export async function readerEditionsLastHour(ipHash: string): Promise<number> {
  const [r] = await sql<{ n: number }>`SELECT count(*)::int AS n FROM editions WHERE ip_hash = ${ipHash} AND created_at > now() - interval '1 hour'`;
  return r?.n ?? 0;
}
