import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeReport, findDuplicate, writeDigest } from "@/lib/ai";
import {
  CircuitBreaker,
  aiCircuitBreaker,
  extractJsonObject,
  parseModelList,
} from "@/lib/ai-providers";

const ENV_KEYS = [
  "AI_MODELS",
  "ANTHROPIC_API_KEY",
  "GEMINI_API_KEY",
  "GROQ_API_KEY",
  "OPENROUTER_API_KEY",
] as const;

let savedEnv: Record<string, string | undefined> = {};

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const VALID_PAYLOAD = {
  category: "water",
  priority: "high",
  title_uz: "Ichimlik suvi uzilgan",
  title_ru: "Отключена питьевая вода",
  summary: "Нет воды в домах по улице Навои уже неделю.",
  confidence: 0.92,
  reason: "Указана проблема с водоснабжением длительностью более недели.",
};

beforeEach(() => {
  savedEnv = {};
  for (const k of ENV_KEYS) {
    savedEnv[k] = process.env[k];
    delete process.env[k];
  }
  aiCircuitBreaker.reset();
});

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  aiCircuitBreaker.reset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ai-providers: CircuitBreaker & helpers", () => {
  it("handles closed -> open -> half_open -> closed lifecycle", () => {
    const cb = new CircuitBreaker({ failureThreshold: 2, cooldownMs: 60_000 });
    const t0 = 1_000_000;

    expect(cb.isOpen("gemini/gemini-2.5-flash", t0)).toBe(false);

    // 1st non-fatal failure keeps circuit closed
    cb.recordFailure("gemini/gemini-2.5-flash", false, t0);
    expect(cb.isOpen("gemini/gemini-2.5-flash", t0 + 1)).toBe(false);
    expect(cb.snapshot(t0 + 1)["gemini/gemini-2.5-flash"].state).toBe("closed");

    // 2nd failure trips circuit open for 60s
    cb.recordFailure("gemini/gemini-2.5-flash", false, t0 + 10);
    expect(cb.isOpen("gemini/gemini-2.5-flash", t0 + 5_000)).toBe(true);
    expect(cb.snapshot(t0 + 5_000)["gemini/gemini-2.5-flash"].state).toBe("open");

    // After cooldown expires -> half_open (allows probe)
    expect(cb.isOpen("gemini/gemini-2.5-flash", t0 + 60_010)).toBe(false);
    expect(cb.snapshot(t0 + 60_010)["gemini/gemini-2.5-flash"].state).toBe("half_open");

    // Success closes and resets failures
    cb.recordSuccess("gemini/gemini-2.5-flash");
    expect(cb.isOpen("gemini/gemini-2.5-flash", t0 + 60_020)).toBe(false);
    expect(cb.snapshot(t0 + 60_020)["gemini/gemini-2.5-flash"]).toEqual({
      state: "closed",
      failures: 0,
      openUntil: null,
    });
  });

  it("opens immediately on a fatal error (e.g., HTTP 401/403/404)", () => {
    const cb = new CircuitBreaker({ failureThreshold: 3, cooldownMs: 120_000 });
    const t0 = 5_000_000;

    cb.recordFailure("groq/llama-3.3-70b-versatile", true, t0);
    expect(cb.isOpen("groq/llama-3.3-70b-versatile", t0 + 100)).toBe(true);
    expect(cb.snapshot(t0 + 100)["groq/llama-3.3-70b-versatile"].failures).toBe(1);
    expect(cb.snapshot(t0 + 100)["groq/llama-3.3-70b-versatile"].state).toBe("open");
  });

  it("parses JSON-array and CSV AI_MODELS and extracts fenced JSON objects", () => {
    const csv = parseModelList("gemini/gemini-2.5-flash, groq/llama-3.3-70b-versatile, rules/local");
    expect(csv.map((s) => s.raw)).toEqual([
      "gemini/gemini-2.5-flash",
      "groq/llama-3.3-70b-versatile",
      "rules/local",
    ]);

    const arr = parseModelList(JSON.stringify(["anthropic/claude-sonnet-4-5", "rules/local"]));
    expect(arr.map((s) => s.raw)).toEqual(["anthropic/claude-sonnet-4-5", "rules/local"]);

    expect(extractJsonObject("```json\n{\"ok\": true}\n```")).toEqual({ ok: true });
    expect(() => extractJsonObject("not json at all")).toThrow();
  });
});

describe("ai cascade: ordered providers, validation & daily limit", () => {
  it("cascades in strict order: anthropic -> gemini -> groq -> openrouter -> rules/local", async () => {
    process.env.AI_MODELS = [
      "anthropic/claude-sonnet-4-5",
      "gemini/gemini-2.5-flash",
      "groq/llama-3.3-70b-versatile",
      "openrouter/meta-llama/llama-3.3-70b-instruct:free",
      "rules/local",
    ].join(",");
    process.env.ANTHROPIC_API_KEY = "sk-ant-test";
    process.env.GEMINI_API_KEY = "gem-test";
    process.env.GROQ_API_KEY = "groq-test";
    process.env.OPENROUTER_API_KEY = "or-test";

    const calledUrls: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      calledUrls.push(url);

      if (url.includes("anthropic.com")) {
        return makeJsonResponse({ error: { type: "server_error", message: "boom" } }, 500);
      }
      if (url.includes("generativelanguage.googleapis.com")) {
        return makeJsonResponse({ error: "rate limit" }, 429);
      }
      if (url.includes("api.groq.com")) {
        return makeJsonResponse({ error: "unavailable" }, 503);
      }
      if (url.includes("openrouter.ai")) {
        return makeJsonResponse({
          choices: [{ message: { content: JSON.stringify(VALID_PAYLOAD) } }],
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await analyzeReport({
      text: "Уже неделю нет питьевой воды",
      place: "г. Фергана, Ферганская область",
    });

    expect(calledUrls).toHaveLength(4);
    expect(calledUrls[0]).toContain("anthropic.com");
    expect(calledUrls[1]).toContain("generativelanguage.googleapis.com");
    expect(calledUrls[2]).toContain("api.groq.com");
    expect(calledUrls[3]).toContain("openrouter.ai");

    expect(res.source).toBe("ai");
    expect(res.model).toBe("openrouter/meta-llama/llama-3.3-70b-instruct:free");
    expect(res.category).toBe("water");
    expect(res.priority).toBe("high");
  });

  it("falls back to rules/local when all configured external providers fail", async () => {
    process.env.AI_MODELS = "gemini/gemini-2.5-flash,groq/llama-3.3-70b-versatile,rules/local";
    process.env.GEMINI_API_KEY = "gem-test";
    process.env.GROQ_API_KEY = "groq-test";

    const fetchMock = vi.fn(async () => makeJsonResponse({ error: "down" }, 503));
    vi.stubGlobal("fetch", fetchMock);

    const res = await analyzeReport({
      text: "Запах газа в подъезде дома 12",
      place: "г. Коканд, Ферганская область",
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.source).toBe("rules");
    expect(res.model).toBe("rules/local");
    expect(res.category).toBe("gas");
    expect(res.priority).toBe("urgent");
  });

  it("rejects invalid JSON and hallucinated categories and cascades to the next provider", async () => {
    process.env.AI_MODELS =
      "gemini/gemini-2.5-flash,groq/llama-3.3-70b-versatile,openrouter/meta-llama/llama-3.3-70b-instruct:free,rules/local";
    process.env.GEMINI_API_KEY = "gem-test";
    process.env.GROQ_API_KEY = "groq-test";
    process.env.OPENROUTER_API_KEY = "or-test";

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("generativelanguage.googleapis.com")) {
        // Invalid JSON prose
        return makeJsonResponse({
          candidates: [{ content: { parts: [{ text: "Sorry, I cannot classify this." }] } }],
        });
      }
      if (url.includes("api.groq.com")) {
        // Hallucinated category not in CATEGORY_IDS
        return makeJsonResponse({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  ...VALID_PAYLOAD,
                  category: "alien_invasion",
                }),
              },
            },
          ],
        });
      }
      if (url.includes("openrouter.ai")) {
        return makeJsonResponse({
          choices: [{ message: { content: JSON.stringify(VALID_PAYLOAD) } }],
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await analyzeReport({ text: "Нет воды на улице Навои неделю" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(res.source).toBe("ai");
    expect(res.model).toBe("openrouter/meta-llama/llama-3.3-70b-instruct:free");
    expect(res.category).toBe("water");
    // Both Gemini & Groq should have 1 recorded failure
    const snap = aiCircuitBreaker.snapshot();
    expect(snap["gemini/gemini-2.5-flash"].failures).toBe(1);
    expect(snap["groq/llama-3.3-70b-versatile"].failures).toBe(1);
  });

  it("immediately trips circuit on HTTP 401 and skips that provider on the next call", async () => {
    process.env.AI_MODELS = "gemini/gemini-2.5-flash,groq/llama-3.3-70b-versatile,rules/local";
    process.env.GEMINI_API_KEY = "bad-key";
    process.env.GROQ_API_KEY = "good-key";

    let geminiCalls = 0;
    let groqCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("generativelanguage.googleapis.com")) {
        geminiCalls++;
        return makeJsonResponse({ error: "unauthorized" }, 401);
      }
      groqCalls++;
      return makeJsonResponse({
        choices: [{ message: { content: JSON.stringify(VALID_PAYLOAD) } }],
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    await analyzeReport({ text: "Нет воды неделю" });
    await analyzeReport({ text: "Снова нет воды неделю" });

    expect(geminiCalls).toBe(1);
    expect(groqCalls).toBe(2);
    expect(aiCircuitBreaker.isOpen("gemini/gemini-2.5-flash")).toBe(true);
  });

  it("uses rules/local immediately with zero fetch calls when overDailyLimit is true", async () => {
    process.env.AI_MODELS = "gemini/gemini-2.5-flash,groq/llama-3.3-70b-versatile,rules/local";
    process.env.GEMINI_API_KEY = "gem-test";
    process.env.GROQ_API_KEY = "groq-test";

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const analysis = await analyzeReport({
      text: "Нет электричества в доме",
      place: "Самаркандская обл.",
      overDailyLimit: true,
    });
    expect(analysis.source).toBe("rules");
    expect(analysis.model).toBe("rules/local");
    expect(analysis.category).toBe("electricity");

    const dup = await findDuplicate(
      "Нет света",
      analysis,
      [{ id: 7, category: "electricity", title_ru: "Свет", summary: "Нет света", distance_m: 100 }],
      { overDailyLimit: true },
    );
    expect(dup).toBe(7);

    const digest = await writeDigest("facts", { overDailyLimit: true });
    expect(digest).toEqual({ text: "", source: "rules", model: "rules/local" });

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("ai cascade: Claude out of balance -> Gemini backup, rules only as last resort", () => {
  it("uses Gemini when Claude refuses (no credit), not the keyword rules", async () => {
    delete process.env.AI_MODELS; // the default order
    process.env.ANTHROPIC_API_KEY = "sk-ant-test";
    process.env.GEMINI_API_KEY = "gem-test";
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("anthropic.com")) {
        return makeJsonResponse(
          { type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low" } },
          400,
        );
      }
      if (url.includes("generativelanguage.googleapis.com")) {
        expect(url).toContain("gemini-3.5-flash");
        return makeJsonResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify(VALID_PAYLOAD) }] } }] });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await analyzeReport({ text: "Уже неделю нет питьевой воды" });
    expect(res.source).toBe("ai");
    expect(res.model).toBe("gemini/gemini-3.5-flash");
    expect(res.category).toBe("water");
  });

  it("falls back to the keyword rules only when both Claude and Gemini fail", async () => {
    delete process.env.AI_MODELS;
    process.env.ANTHROPIC_API_KEY = "sk-ant-test";
    process.env.GEMINI_API_KEY = "gem-test";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => makeJsonResponse({ error: "down" }, 503)),
    );
    const res = await analyzeReport({ text: "Уже неделю нет питьевой воды" });
    expect(res.source).toBe("rules");
  });
});
