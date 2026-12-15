import { getDatabase } from "@netlify/database";
import { createHash } from "node:crypto";

// Module scope: one pool per function instance (Netlify's guidance; per-request pools exhaust connections).
export const db = getDatabase();
export const sql = db.sql;

export function normText(s: string): string {
  return s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}
export function passageHash(text: string, book: string): string {
  return createHash("sha256").update(normText(text).toLowerCase() + "\u0000" + normText(book).toLowerCase()).digest("hex");
}
export function titleHash(book: string, author?: string | null): string {
  return "title:" + createHash("sha256").update(normText(book).toLowerCase() + "\u0000" + normText(author ?? "").toLowerCase()).digest("hex").slice(0, 40);
}
/** IPv6 readers are grouped by their /64 (one home or phone gets a whole /64, attack suite G1/G2). */
export function ipKey(ip: string): string {
  const v = ip.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!v.includes(":") || /^::ffff:\d+\.\d+\.\d+\.\d+$/.test(v)) return v.replace(/^::ffff:/, "");
  const [head, tail = ""] = v.split("::");
  const h = head ? head.split(":") : [];
  const t = v.includes("::") ? (tail ? tail.split(":") : []) : [];
  const groups = v.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
export function ipHash(ip: string): string {
  return createHash("sha256").update("annotated-year:" + ipKey(ip)).digest("hex").slice(0, 24);
}
export function inputHash(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}
