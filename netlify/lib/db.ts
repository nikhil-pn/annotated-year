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
export function ipHash(ip: string): string {
  return createHash("sha256").update("annotated-year:" + ip).digest("hex").slice(0, 24);
}
export function inputHash(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}
