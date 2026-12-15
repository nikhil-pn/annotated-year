// AI routing through Netlify AI Gateway. No API keys live in this repo: Netlify injects
// ANTHROPIC_* and OPENROUTER_* at request time (credit-based plans, after one production deploy).
import Anthropic from "@anthropic-ai/sdk";
import { publicError } from "./http";
import type { Receipt } from "../../src/shared/types";

/** USD per 1M tokens, from https://api.netlify.com/api/v1/ai-gateway/providers/detailed (11 Dec 2026). */
export const PRICES: Record<string, { input: number; output: number }> = {
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "deepseek/deepseek-v4-flash": { input: 0.07, output: 0.14 },
};
/** Netlify bills AI Gateway usage at 180 credits per USD. */
export const CREDITS_PER_USD = 180;

export const MODELS = {
  copy: "deepseek/deepseek-v4-flash", // cheap, good enough for tagging (one model per job)
  copyFallback: "claude-haiku-5-5",
  editor: "claude-sonnet-5-5", // the one frontier call per edition
  editorPocket: "claude-haiku-5-5", // after the daily budget, or if Sonnet fails
} as const;

export function credits(model: string, inTok: number, outTok: number): number {
  const p = PRICES[model] ?? { input: 2, output: 10 };
  return ((inTok * p.input + outTok * p.output) / 1e6) * CREDITS_PER_USD;
}

export function gatewayReady(): boolean {
  return Boolean(process.env.ANTHROPIC_BASE_URL || process.env.NETLIFY_AI_GATEWAY_URL);
}
export function mockMode(): boolean {
  return process.env.MOCK_AI === "1" || (!gatewayReady() && process.env.NETLIFY_DEV === "true");
}

let anthropic: Anthropic | null = null;
const getAnthropic = () => (anthropic ??= new Anthropic());

export interface ToolCallResult<T> { data: T; receipt: Receipt }

/** One forced tool call to Claude: the tool's input_schema is the output contract. */
export async function claudeTool<T>(opts: {
  model: string;
  desk: Receipt["desk"];
  system: string;
  user: string;
  tool: { name: string; description: string; input_schema: Record<string, unknown> };
  maxTokens: number;
}): Promise<ToolCallResult<T>> {
  const t0 = Date.now();
  // Sonnet 5.5 / Opus 5.5 reject forced tool_choice ("tool"/"any") with a 400: use "auto",
  // name the tool in the system prompt, and give thinking room in max_tokens.
  const forcedOk = !/sonnet-5-5|opus-5-5|fable-5-[12]/.test(opts.model);
  const msg = await getAnthropic().messages.create({
    model: opts.model,
    max_tokens: forcedOk ? opts.maxTokens : opts.maxTokens + 8000,
    system: forcedOk ? opts.system : `${opts.system}\n\nReply with exactly one call to the \`${opts.tool.name}\` tool and no other text.`,
    tools: [opts.tool as Anthropic.Tool],
    tool_choice: forcedOk ? { type: "tool", name: opts.tool.name } : { type: "auto", disable_parallel_tool_use: true },
    ...(forcedOk ? {} : { output_config: { effort: "low" as const } }),
    messages: [{ role: "user", content: opts.user }],
  });
  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error(`no tool_use from ${opts.model} (stop: ${msg.stop_reason})`);
  const inTok = msg.usage.input_tokens;
  const outTok = msg.usage.output_tokens;
  return {
    data: block.input as T,
    receipt: {
      desk: opts.desk, provider: "anthropic", model: opts.model,
      inputTokens: inTok, outputTokens: outTok, credits: credits(opts.model, inTok, outTok), ms: Date.now() - t0,
      note: msg.stop_reason === "max_tokens" ? "hit max_tokens" : undefined,
    },
  };
}

/** Cheap JSON call: DeepSeek V4 Flash via the gateway's OpenRouter route, Haiku 5.5 as the fallback. */
export async function cheapJson<T>(opts: { desk: Receipt["desk"]; system: string; user: string; maxTokens: number }): Promise<ToolCallResult<T>> {
  const t0 = Date.now();
  try {
    // Plain fetch to the gateway's OpenAI-compatible endpoint: the SDK's response schema check rejected
    // some replies, and DeepSeek V4 can spend a small budget on reasoning and return empty content.
    const base = (process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1").replace(/\/$/, "");
    const http = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` },
      body: JSON.stringify({
        model: MODELS.copy,
        messages: [
          { role: "system", content: opts.system + "\nReply with one JSON object only, no prose." },
          { role: "user", content: opts.user },
        ],
        max_tokens: opts.maxTokens * 2 + 1500,
        temperature: 0.2,
        response_format: { type: "json_object" },
        reasoning: { enabled: false, exclude: true },
      }),
    });
    if (!http.ok) throw new Error(`gateway ${http.status}: ${(await http.text()).slice(0, 60)}`);
    const r = (await http.json()) as { choices?: { finish_reason?: string; message?: { content?: unknown } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
    const content = r.choices?.[0]?.message?.content;
    const text = typeof content === "string" ? content : Array.isArray(content) ? content.map((c: { text?: string }) => c.text ?? "").join("") : "";
    if (!text.trim()) throw new Error(`empty reply (finish: ${r.choices?.[0]?.finish_reason ?? "?"})`);
    let data: T;
    try { data = parseJsonLoose<T>(text); } catch { throw new Error(`not JSON (finish: ${r.choices?.[0]?.finish_reason ?? "?"}): ${text.slice(0, 40)}`); }
    const inTok = r.usage?.prompt_tokens ?? 0;
    const outTok = r.usage?.completion_tokens ?? 0;
    return {
      data,
      receipt: { desk: opts.desk, provider: "openrouter", model: MODELS.copy, inputTokens: inTok, outputTokens: outTok, credits: credits(MODELS.copy, inTok, outTok), ms: Date.now() - t0 },
    };
  } catch (err) {
    // Fallback: same job on Claude Haiku 5.5 (another provider behind the same gateway).
    const t1 = Date.now();
    const msg = await getAnthropic().messages.create({
      model: MODELS.copyFallback,
      max_tokens: opts.maxTokens + 1000,
      // Haiku 5.5 thinks by default; on a small budget that left no room for the JSON itself.
      thinking: { type: "disabled" },
      system: opts.system + "\nReply with one JSON object only, no prose.",
      messages: [{ role: "user", content: opts.user }],
    });
    const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const inTok = msg.usage.input_tokens;
    const outTok = msg.usage.output_tokens;
    return {
      data: parseJsonLoose<T>(text),
      receipt: {
        desk: opts.desk, provider: "anthropic", model: MODELS.copyFallback, inputTokens: inTok, outputTokens: outTok,
        credits: credits(MODELS.copyFallback, inTok, outTok), ms: Date.now() - t1,
        note: `fallback: ${publicError(err, 80)}`,
      },
    };
  }
}

export function parseJsonLoose<T>(text: string): T {
  const s = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(s) as T;
  } catch {
    const a = s.indexOf("{");
    const b = s.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(s.slice(a, b + 1)) as T;
    throw new Error("model did not return JSON");
  }
}
