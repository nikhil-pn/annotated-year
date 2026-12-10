import type { Config } from "@netlify/functions";
import { pressStatus } from "../lib/guards";
import { json } from "../lib/http";

export default async () => json(await pressStatus(), 200, { "cache-control": "no-store" });

export const config: Config = { path: "/api/status", method: "GET" };
