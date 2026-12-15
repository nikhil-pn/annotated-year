export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...headers } });
export const fail = (status: number, message: string) => json({ message }, status);

/** Error text that is safe to print in public receipts: no URLs, no long tokens or paths (attack suite E2). */
export function publicError(e: unknown, max = 100): string {
  const raw = String((e as Error)?.message ?? e ?? "error");
  return raw
    .replace(/https?:\/\/\S+/g, "[url]")
    .replace(/(?:\/[\w.-]+){2,}/g, "[path]")
    .replace(/[A-Za-z0-9_-]{24,}/g, "[…]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
