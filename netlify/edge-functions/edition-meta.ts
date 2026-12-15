// Gives each shared edition its own link preview: the issue's title and dek instead of the site's.
import type { Config, Context } from "@netlify/edge-functions";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export default async (req: Request, context: Context) => {
  const res = await context.next();
  const slug = new URL(req.url).pathname.split("/")[2];
  if (!slug || !/^[a-z0-9-]{1,80}$/.test(slug) || !(res.headers.get("content-type") ?? "").includes("text/html")) return res;
  try {
    const api = await fetch(new URL(`/api/editions/${slug}`, req.url), { signal: AbortSignal.timeout(1500) });
    if (!api.ok) return res;
    const e = (await api.json()) as { readerName?: string; body?: { title?: string; dek?: string } };
    if (!e.body?.title) return res;
    const title = esc(`${e.body.title} · ${e.readerName ?? "A Reader"}'s year in reading`);
    const desc = esc(e.body.dek ?? "A one-off annual, printed on Netlify from one reader's highlights.");
    const html = (await res.text())
      .replace(/<title>[^<]*<\/title>/, `<title>${title} · The Annotated Year</title>`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${title}`)
      .replace(/(<meta property="og:description" content=")[^"]*/, `$1${desc}`)
      .replace(/(<meta name="description" content=")[^"]*/, `$1${desc}`);
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    return new Response(html, { status: res.status, headers });
  } catch {
    return res;
  }
};

export const config: Config = { path: "/e/*" };
