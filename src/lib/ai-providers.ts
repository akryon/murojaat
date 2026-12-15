import Anthropic from "@anthropic-ai/sdk";

export type ProviderKind = "anthropic" | "gemini" | "groq" | "openrouter" | "rules";

export type ModelSpec = {
  raw: string;
  provider: ProviderKind;
  model: string;
};

// Order = priority. Claude first; Gemini is the backup if Claude's balance runs out or it is down;
// the keyword rules are used only when every configured model has failed.
export const DEFAULT_AI_MODELS = [
  "anthropic/claude-haiku-4-5-20251001",
  "gemini/gemini-3.5-flash",
  "groq/llama-3.3-70b-versatile",
  "openrouter/meta-llama/llama-3.3-70b-instruct:free",
  "rules/local",
] as const;

const VALID_PROVIDERS = new Set<ProviderKind>(["anthropic", "gemini", "groq", "openrouter", "rules"]);

function parseSingleModel(entry: string): ModelSpec | null {
  const trimmed = entry.trim();
  if (!trimmed) return null;
  if (trimmed === "rules" || trimmed === "rules/local") {
    return { raw: "rules/local", provider: "rules", model: "local" };
  }
  const slash = trimmed.indexOf("/");
  if (slash <= 0 || slash === trimmed.length - 1) return null;
  const provider = trimmed.slice(0, slash).toLowerCase() as ProviderKind;
  const model = trimmed.slice(slash + 1).trim();
  if (!VALID_PROVIDERS.has(provider) || !model) return null;
  return { raw: `${provider}/${model}`, provider, model };
}

export function parseModelList(envValue?: string): ModelSpec[] {
  const raw = (envValue ?? "").trim();
  let items: string[] = [];

  if (raw) {
    if (raw.startsWith("[")) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          items = parsed.filter((x): x is string => typeof x === "string");
        }
      } catch {
        items = [];
      }
    } else {
      items = raw.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }

  const specs: ModelSpec[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const spec = parseSingleModel(item);
    if (spec && !seen.has(spec.raw)) {
      seen.add(spec.raw);
      specs.push(spec);
    }
  }

  if (specs.length === 0) {
    return DEFAULT_AI_MODELS.map((m) => parseSingleModel(m)!);
  }
  return specs;
}

export function isProviderConfigured(provider: ProviderKind): boolean {
  switch (provider) {
    case "rules":
      return true;
    case "anthropic":
      return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
    case "gemini":
      return Boolean(process.env.GEMINI_API_KEY?.trim());
    case "groq":
      return Boolean(process.env.GROQ_API_KEY?.trim());
    case "openrouter":
      return Boolean(process.env.OPENROUTER_API_KEY?.trim());
    default:
      return false;
  }
}

export function configuredProviders(): ProviderKind[] {
  const all: ProviderKind[] = ["anthropic", "gemini", "groq", "openrouter", "rules"];
  return all.filter((p) => isProviderConfigured(p));
}

// ---------- Per-Model Circuit Breaker ----------

export type CircuitState = "closed" | "open" | "half_open";

export type CircuitSnapshotEntry = {
  state: CircuitState;
  failures: number;
  openUntil: number | null;
};

type CircuitRecord = {
  failures: number;
  openUntil: number | null;
};

export class CircuitBreaker {
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly records = new Map<string, CircuitRecord>();

  constructor(opts?: { failureThreshold?: number; cooldownMs?: number }) {
    this.failureThreshold = opts?.failureThreshold ?? 2;
    this.cooldownMs = opts?.cooldownMs ?? 120_000;
  }

  isOpen(key: string, now = Date.now()): boolean {
    const rec = this.records.get(key);
    if (!rec || rec.openUntil === null) return false;
    return now < rec.openUntil;
  }

  recordSuccess(key: string): void {
    this.records.set(key, { failures: 0, openUntil: null });
  }

  recordFailure(key: string, fatal = false, now = Date.now()): void {
    const prev = this.records.get(key) ?? { failures: 0, openUntil: null };
    const failures = prev.failures + 1;
    const shouldOpen = fatal || failures >= this.failureThreshold;
    this.records.set(key, {
      failures,
      openUntil: shouldOpen ? now + this.cooldownMs : prev.openUntil,
    });
  }

  snapshot(now = Date.now()): Record<string, CircuitSnapshotEntry> {
    const out: Record<string, CircuitSnapshotEntry> = {};
    for (const [key, rec] of this.records.entries()) {
      let state: CircuitState = "closed";
      if (rec.openUntil !== null) {
        state = now < rec.openUntil ? "open" : "half_open";
      }
      out[key] = {
        state,
        failures: rec.failures,
        openUntil: rec.openUntil,
      };
    }
    return out;
  }

  reset(): void {
    this.records.clear();
  }
}

export const aiCircuitBreaker = new CircuitBreaker();

// ---------- Provider HTTP / JSON Helpers ----------

export class ProviderError extends Error {
  readonly status?: number;
  readonly fatal: boolean;

  constructor(message: string, status?: number, fatal = false) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
    this.fatal = fatal || isFatalHttpStatus(status);
  }
}

export function isFatalHttpStatus(status?: number): boolean {
  return status === 401 || status === 403 || status === 404;
}

export function extractErrorInfo(err: unknown): { message: string; status?: number; fatal: boolean } {
  if (err instanceof ProviderError) {
    return { message: err.message, status: err.status, fatal: err.fatal };
  }
  if (typeof err === "object" && err !== null) {
    const status =
      "status" in err && typeof (err as { status?: unknown }).status === "number"
        ? (err as { status: number }).status
        : undefined;
    const message =
      "message" in err && typeof (err as { message?: unknown }).message === "string"
        ? (err as { message: string }).message
        : String(err);
    return { message, status, fatal: isFatalHttpStatus(status) };
  }
  return { message: String(err), fatal: false };
}

/**
 * Safely strips markdown code fences (```json ... ```) and extracts a JSON object.
 * Throws if the content is not a valid JSON object.
 */
export function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ProviderError("Empty JSON response");
  }

  // Strip optional markdown code fences
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const tryParse = (s: string): unknown | undefined => {
    try {
      const parsed: unknown = JSON.parse(s);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        return parsed;
      }
      return undefined;
    } catch {
      return undefined;
    }
  };

  const direct = tryParse(candidate);
  if (direct !== undefined) return direct;

  // Fallback: locate the outermost {...} object inside prose
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const sliced = tryParse(candidate.slice(firstBrace, lastBrace + 1));
    if (sliced !== undefined) return sliced;
  }

  throw new ProviderError("Model output is not a valid JSON object");
}

function parseImageDataUrl(
  dataUrl?: string | null,
): { mimeType: "image/jpeg" | "image/png" | "image/webp"; data: string } | null {
  if (!dataUrl) return null;
  const m = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) return null;
  return {
    mimeType: m[1] as "image/jpeg" | "image/png" | "image/webp",
    data: m[2].replace(/\s+/g, ""),
  };
}

export type CallModelOptions = {
  spec: ModelSpec;
  system: string;
  userText: string;
  imageDataUrl?: string | null;
  timeoutMs: number;
  maxTokens: number;
};

async function invokeProvider(opts: CallModelOptions, jsonMode: boolean): Promise<{ text?: string; json?: unknown }> {
  const { spec, system, userText, imageDataUrl, timeoutMs, maxTokens } = opts;
  const img = parseImageDataUrl(imageDataUrl);

  if (spec.provider === "anthropic") {
    const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
    if (!apiKey) throw new ProviderError("ANTHROPIC_API_KEY is not set", 401, true);

    const client = new Anthropic({
      apiKey,
      timeout: timeoutMs,
      maxRetries: 0,
      fetch: (...args) => globalThis.fetch(...args),
    });

    const content: Anthropic.ContentBlockParam[] = [];
    if (img) {
      content.push({
        type: "image",
        source: { type: "base64", media_type: img.mimeType, data: img.data },
      });
    }
    content.push({ type: "text", text: userText });

    const sysPrompt = jsonMode
      ? `${system}\n\nВерни ТОЛЬКО валидный JSON-объект без пояснений и без markdown-разметки.`
      : system;

    const res = await client.messages.create(
      {
        model: spec.model,
        max_tokens: maxTokens,
        system: sysPrompt,
        messages: [{ role: "user", content }],
      },
      { signal: AbortSignal.timeout(timeoutMs) },
    );

    if (jsonMode) {
      const toolBlock = res.content.find((b) => b.type === "tool_use");
      if (toolBlock && toolBlock.type === "tool_use") {
        return { json: toolBlock.input };
      }
      const textBlock = res.content.find((b) => b.type === "text");
      if (!textBlock || textBlock.type !== "text") {
        throw new ProviderError("Empty response from Anthropic");
      }
      return { json: extractJsonObject(textBlock.text) };
    }

    const textBlock = res.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text" || !textBlock.text.trim()) {
      throw new ProviderError("Empty text response from Anthropic");
    }
    return { text: textBlock.text.trim() };
  }

  if (spec.provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) throw new ProviderError("GEMINI_API_KEY is not set", 401, true);

    const parts: Array<Record<string, unknown>> = [];
    if (img) {
      parts.push({ inline_data: { mime_type: img.mimeType, data: img.data } });
    }
    parts.push({ text: userText });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${spec.model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await globalThis.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts }],
        generationConfig: {
          ...(jsonMode ? { responseMimeType: "application/json" } : {}),
          temperature: jsonMode ? 0.1 : 0.2,
          maxOutputTokens: maxTokens,
        },
      }),
    });

    if (!res.ok) {
      throw new ProviderError(`Gemini HTTP ${res.status}`, res.status, isFatalHttpStatus(res.status));
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = (data.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("")
      .trim();

    if (!text) throw new ProviderError("Empty response from Gemini");
    return jsonMode ? { json: extractJsonObject(text) } : { text };
  }

  if (spec.provider === "groq") {
    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) throw new ProviderError("GROQ_API_KEY is not set", 401, true);

    const sysPrompt = jsonMode
      ? `${system}\n\nОтветь строго валидным JSON-объектом.`
      : system;

    const res = await globalThis.fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model: spec.model,
        temperature: jsonMode ? 0.1 : 0.2,
        max_tokens: maxTokens,
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: sysPrompt },
          { role: "user", content: userText },
        ],
      }),
    });

    if (!res.ok) {
      throw new ProviderError(`Groq HTTP ${res.status}`, res.status, isFatalHttpStatus(res.status));
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) throw new ProviderError("Empty response from Groq");
    return jsonMode ? { json: extractJsonObject(text) } : { text };
  }

  if (spec.provider === "openrouter") {
    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) throw new ProviderError("OPENROUTER_API_KEY is not set", 401, true);

    const sysPrompt = jsonMode
      ? `${system}\n\nВерни ТОЛЬКО валидный JSON-объект без пояснений и без markdown.`
      : system;

    const res = await globalThis.fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://murojaat.uz",
        "X-Title": "Murojaat",
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model: spec.model,
        temperature: jsonMode ? 0.1 : 0.2,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: sysPrompt },
          { role: "user", content: userText },
        ],
      }),
    });

    if (!res.ok) {
      throw new ProviderError(`OpenRouter HTTP ${res.status}`, res.status, isFatalHttpStatus(res.status));
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) throw new ProviderError("Empty response from OpenRouter");
    return jsonMode ? { json: extractJsonObject(text) } : { text };
  }

  throw new ProviderError(`Unsupported provider: ${spec.provider}`, 400, true);
}

export async function callModelJson(opts: CallModelOptions): Promise<unknown> {
  const res = await invokeProvider(opts, true);
  return res.json;
}

export async function callModelText(opts: CallModelOptions): Promise<string> {
  const res = await invokeProvider(opts, false);
  return res.text ?? "";
}
