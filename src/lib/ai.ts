import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * One AI layer, two kinds of provider:
 *
 * 1. Any OpenAI-compatible API (free options: Google Gemini, Groq, OpenRouter, Mistral, local Ollama)
 *      AI_PROVIDER_URL=https://generativelanguage.googleapis.com/v1beta/openai/
 *      AI_API_KEY=...
 *      AI_MODEL=gemini-2.5-flash
 *
 * 2. Anthropic Claude
 *      ANTHROPIC_API_KEY=...
 *      AI_MODEL=claude-haiku-5-5
 *
 * If AI_PROVIDER_URL is set it wins. If nothing is set, AI is off and the app uses its built-in parser.
 */

type Provider = "openai" | "anthropic" | null;

function provider(): Provider {
  if (process.env.AI_PROVIDER_URL) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

export const aiEnabled = () => {
  const p = provider();
  if (p === "anthropic") return true;
  if (p === "openai") {
    // Local servers like Ollama don't need a key; hosted ones do.
    const local = /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(process.env.AI_PROVIDER_URL ?? "");
    return local || Boolean(process.env.AI_API_KEY);
  }
  return false;
};

const model = () => process.env.AI_MODEL || (provider() === "openai" ? "gemini-2.5-flash" : "claude-haiku-5-5");

type JsonOpts = { system: string; prompt: string; toolName: string; description: string; schema: Record<string, unknown>; maxTokens?: number };
type TextOpts = { system: string; prompt: string; maxTokens?: number };

/** Ask the model for JSON matching `schema`. Always returns a parsed object or throws. */
export async function aiJson<T>(opts: JsonOpts): Promise<T> {
  if (!aiEnabled()) throw new Error("AI is not configured.");
  return provider() === "openai" ? openaiJson<T>(opts) : anthropicJson<T>(opts);
}

/** Ask the model for plain text. */
export async function aiText(opts: TextOpts): Promise<string> {
  if (!aiEnabled()) throw new Error("AI is not configured.");
  return provider() === "openai" ? openaiText(opts) : anthropicText(opts);
}

/* -------------------------------------------------------------------------- */
/* OpenAI-compatible providers (Gemini, Groq, OpenRouter, Mistral, Ollama…)   */
/* -------------------------------------------------------------------------- */

export class AiLimitError extends Error {}

function endpoint() {
  const base = (process.env.AI_PROVIDER_URL ?? "").trim();
  return base.replace(/\/+$/, "") + "/chat/completions";
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
type ChatResponse = {
  choices?: { message?: { content?: string | null; tool_calls?: { function?: { name?: string; arguments?: string } }[] } }[];
  error?: { message?: string } | { message?: string }[];
};

/** POST to the provider with retries on rate limits and server errors. */
async function chat(body: Record<string, unknown>): Promise<ChatResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.AI_API_KEY) headers.Authorization = `Bearer ${process.env.AI_API_KEY}`;
  // OpenRouter asks apps to identify themselves; other providers ignore these headers.
  if (process.env.NEXT_PUBLIC_APP_URL) headers["HTTP-Referer"] = process.env.NEXT_PUBLIC_APP_URL;
  headers["X-Title"] = process.env.NEXT_PUBLIC_APP_NAME ?? "Internships4all";

  let lastError = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    let res: Response;
    try {
      res = await fetch(endpoint(), { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
    } catch (e) {
      lastError = e instanceof Error ? e.message : "network error";
      await sleep(1000 * (attempt + 1));
      continue;
    }
    if (res.ok) return (await res.json()) as ChatResponse;

    const text = await res.text().catch(() => "");
    lastError = `${res.status} ${text.slice(0, 300)}`;
    if (res.status === 429 || res.status >= 500) {
      // Respect Retry-After when the provider sends it (free tiers often do), capped at 10s.
      const wait = Math.min(10_000, Number(res.headers.get("retry-after") ?? 0) * 1000 || 1500 * (attempt + 1));
      if (attempt < 2) {
        await sleep(wait);
        continue;
      }
      if (res.status === 429) throw new AiLimitError("The AI service's free limit was reached. Try again later.");
    }
    break; // 4xx other than 429: retrying won't help
  }
  throw new Error(`AI request failed: ${lastError}`);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Pull the first JSON object out of a text reply (handles ```json fences and surrounding prose). */
function parseJsonLoose(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = (fenced ?? text).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(candidate.slice(start, end + 1));
    throw new Error("The AI reply wasn't valid JSON.");
  }
}

async function openaiJson<T>(opts: JsonOpts): Promise<T> {
  const parameters = { type: "object", ...opts.schema };
  const messages: ChatMessage[] = [
    { role: "system", content: opts.system },
    { role: "user", content: opts.prompt },
  ];

  // 1st choice: forced function call — the most reliable way to get structured output.
  try {
    const res = await chat({
      model: model(),
      max_tokens: opts.maxTokens ?? 4000,
      temperature: 0.2,
      messages,
      tools: [{ type: "function", function: { name: opts.toolName, description: opts.description, parameters } }],
      tool_choice: { type: "function", function: { name: opts.toolName } },
    });
    const msg = res.choices?.[0]?.message;
    const args = msg?.tool_calls?.find((c) => !c.function?.name || c.function.name === opts.toolName)?.function?.arguments;
    if (args) return (typeof args === "string" ? JSON.parse(args) : args) as T;
    if (msg?.content) return parseJsonLoose(msg.content) as T;
  } catch (e) {
    if (e instanceof AiLimitError) throw e;
    console.warn("[ai] tool call not supported or failed, retrying with JSON mode:", e instanceof Error ? e.message : e);
  }

  // 2nd choice: plain JSON reply (for models/providers without function calling).
  const res = await chat({
    model: model(),
    max_tokens: opts.maxTokens ?? 4000,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: `${opts.system}\n\nReply with ONLY a JSON object (no prose, no code fences) that matches this JSON Schema:\n${JSON.stringify(parameters)}` },
      { role: "user", content: opts.prompt },
    ],
  });
  const content = res.choices?.[0]?.message?.content;
  if (!content) throw new Error("The AI reply was empty.");
  return parseJsonLoose(content) as T;
}

async function openaiText(opts: TextOpts): Promise<string> {
  const res = await chat({
    model: model(),
    max_tokens: opts.maxTokens ?? 1200,
    temperature: 0.6,
    messages: [
      { role: "system", content: opts.system },
      { role: "user", content: opts.prompt },
    ],
  });
  return (res.choices?.[0]?.message?.content ?? "").trim();
}

/* -------------------------------------------------------------------------- */
/* Anthropic Claude                                                            */
/* -------------------------------------------------------------------------- */

let anthropic: Anthropic | null = null;
function claude() {
  anthropic ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 60_000 });
  return anthropic;
}

async function anthropicJson<T>(opts: JsonOpts): Promise<T> {
  const res = await claude().messages.create({
    model: model(),
    max_tokens: opts.maxTokens ?? 4000,
    system: opts.system,
    tools: [{ name: opts.toolName, description: opts.description, input_schema: { type: "object", ...opts.schema } as Anthropic.Tool["input_schema"] }],
    tool_choice: { type: "tool", name: opts.toolName },
    messages: [{ role: "user", content: opts.prompt }],
  });
  const block = res.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("The AI reply had no structured result.");
  return block.input as T;
}

async function anthropicText(opts: TextOpts): Promise<string> {
  const res = await claude().messages.create({
    model: model(),
    max_tokens: opts.maxTokens ?? 1200,
    system: opts.system,
    messages: [{ role: "user", content: opts.prompt }],
  });
  return res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
}