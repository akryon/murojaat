import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isFerganaDistrict } from "@/lib/domain";
import { getMirrorFilePath, jsonCreateReport, readMirror } from "@/lib/json-store";
import {
  MAX_MEDIA_BYTES,
  MediaValidationError,
  readMedia,
  saveMedia,
  validateImageBuffer,
} from "@/lib/media";
import {
  createReport,
  getByCode,
  getIssue,
  listIssues,
  rateReport,
  reassignIssue,
  resetDemoData,
  setStatus,
  totals,
} from "@/lib/queries";
import { dailyDigest } from "@/lib/digest";
import { checkRateLimit, resetRateLimits } from "@/lib/rate-limit";

// Minimal valid magic-byte payloads for JPEG, PNG, and WebP
const VALID_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const VALID_WEBP = Buffer.from([
  0x52, 0x49, 0x46, 0x46, // RIFF
  0x14, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, // WEBP
  0x56, 0x50, 0x38, 0x20,
]);

const VALID_JPEG_DATA_URL = `data:image/jpeg;base64,${VALID_JPEG.toString("base64")}`;
const FAKE_JPEG_DATA_URL = `data:image/jpeg;base64,${Buffer.from("this is plain text pretending to be jpg").toString("base64")}`;

const ENV_KEYS = [
  "STORAGE_DIR",
  "DATABASE_URL",
  "ANTHROPIC_API_KEY",
  "GEMINI_API_KEY",
  "GROQ_API_KEY",
  "OPENROUTER_API_KEY",
  "BLOB_READ_WRITE_TOKEN",
] as const;

let tmpDir = "";
let savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  savedEnv = {};
  for (const k of ENV_KEYS) {
    savedEnv[k] = process.env[k];
    delete process.env[k];
  }
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "murojaat-test-"));
  process.env.STORAGE_DIR = tmpDir;
  resetRateLimits();
});

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  resetRateLimits();
  if (tmpDir && fs.existsSync(tmpDir)) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

describe("storage-integrity: JSON mirror persistence & atomic dedup", () => {
  it("persists created reports to the JSON mirror on disk across reload", async () => {
    const created = await createReport({
      text: "Нет электричества в доме 7 по улице Навои",
      lang: "ru",
      lat: 39.6542,
      lng: 66.9597, // Samarkand
      address: "ул. Навои, д. 7",
    });

    expect(created.code).toMatch(/^MJ-[A-Z0-9]{6}$/);
    expect(created.merged).toBe(false);
    expect(created.reportCount).toBe(1);

    // Verify mirror file exists on disk and contains the created record
    const mirrorPath = getMirrorFilePath();
    expect(fs.existsSync(mirrorPath)).toBe(true);
    const diskJson = JSON.parse(fs.readFileSync(mirrorPath, "utf8"));
    expect(diskJson.reports.some((r: { code: string }) => r.code === created.code)).toBe(true);
    expect(diskJson.issues.some((i: { id: number; district: string }) => i.id === created.issueId && i.district === "samarqand")).toBe(true);

    // Reload via query layer
    const fetched = await getByCode(created.code);
    expect(fetched).not.toBeNull();
    expect(fetched!.issue.id).toBe(created.issueId);
    expect(fetched!.issue.district).toBe("samarqand");
    expect(fetched!.issue.category).toBe("electricity");
    expect(fetched!.report.code).toBe(created.code);
  });

  it("merges duplicate open issues nearby, and NEVER merges into resolved or rejected issues", async () => {
    // Use isolated Zarafshan coordinates (far from Fergana demo seed)
    const lat = 41.5764;
    const lng = 64.2056;

    const first = await createReport({
      text: "Нет питьевой воды, прорвало водопроводную трубу",
      lang: "ru",
      lat,
      lng,
    });
    expect(first.merged).toBe(false);
    expect(first.reportCount).toBe(1);

    // Second report ~30m away in same category -> merges into open issue
    const second = await createReport({
      text: "Водопровод не работает, нет воды в кране",
      lang: "ru",
      lat: lat + 0.0002,
      lng: lng + 0.0002,
    });
    expect(second.merged).toBe(true);
    expect(second.issueId).toBe(first.issueId);
    expect(second.reportCount).toBe(2);

    // Transition issue to resolved
    expect(await setStatus(first.issueId, "in_progress", "Бригада выехала")).toEqual({ ok: true });
    expect(await setStatus(first.issueId, "resolved", "Труба заменена", VALID_JPEG_DATA_URL)).toEqual({ ok: true });

    // Third report at exact same coordinates -> MUST NOT merge into resolved issue
    const third = await createReport({
      text: "Снова отключили питьевую воду на улице",
      lang: "ru",
      lat,
      lng,
    });
    expect(third.merged).toBe(false);
    expect(third.issueId).not.toBe(first.issueId);
    expect(third.reportCount).toBe(1);

    // Even direct low-level jsonCreateReport with dupId pointing to resolved issue must refuse to merge
    const direct = jsonCreateReport({
      codeGenerator: () => "MJ-TEST99",
      dupId: first.issueId,
      district: "navoiy",
      lat,
      lng,
      text: "Прямой тест атомарного слияния",
      lang: "ru",
      photo: null,
      mediaId: null,
      address: null,
      contact: null,
      channel: "web",
      analysis: first.analysis,
      needsReview: true,
    });
    expect(direct.merged).toBe(false);
    expect(direct.issueId).not.toBe(first.issueId);
  });
});

describe("storage-integrity: setStatus, rateReport & reassignIssue", () => {
  it("enforces state transitions and requires valid photo on resolved", async () => {
    const created = await createReport({
      text: "Не горят уличные фонари во дворе",
      lang: "ru",
      lat: 40.386,
      lng: 71.786,
    });

    // Cannot resolve without photo
    expect(await setStatus(created.issueId, "resolved", "Готово", null)).toEqual({
      ok: false,
      error: "photo_required",
    });

    // Cannot jump directly from new -> resolved even with valid photo
    expect(await setStatus(created.issueId, "resolved", "Готово", VALID_JPEG_DATA_URL)).toEqual({
      ok: false,
      error: "invalid_transition",
    });

    // Valid transition new -> in_progress
    expect(await setStatus(created.issueId, "in_progress", "Взято в работу")).toEqual({ ok: true });

    // Rejects fake non-image photo on resolved
    expect(await setStatus(created.issueId, "resolved", "Готово", FAKE_JPEG_DATA_URL)).toEqual({
      ok: false,
      error: "invalid_photo",
    });

    // Valid transition in_progress -> resolved with real photo
    expect(await setStatus(created.issueId, "resolved", "Фонари заменены", VALID_JPEG_DATA_URL, "dispatcher")).toEqual({
      ok: true,
    });

    const updated = await getIssue(created.issueId);
    expect(updated?.issue.status).toBe("resolved");
    expect(updated?.issue.after_photo).toMatch(/^\/api\/media\/[a-f0-9]+\.jpg$/);
    expect(updated?.issue.after_media_id).toMatch(/^[a-f0-9]+\.jpg$/);

    // Invalid transition resolved -> rejected
    expect(await setStatus(created.issueId, "rejected", "Нельзя")).toEqual({
      ok: false,
      error: "invalid_transition",
    });
  });

  it("enforces single-use rating strictly on resolved issues and reopens on rating <= 2", async () => {
    const created = await createReport({
      text: "Большая яма на дороге мешает машинам",
      lang: "ru",
      lat: 39.7747,
      lng: 64.4286, // Bukhara
    });

    // Open issue cannot be rated
    expect(await rateReport(created.code, 5, "Хорошо")).toEqual({
      ok: false,
      error: "not_resolved",
    });

    // Resolve issue
    expect(await setStatus(created.issueId, "in_progress", "В работе")).toEqual({ ok: true });
    expect(await setStatus(created.issueId, "resolved", "Заасфальтировано", VALID_JPEG_DATA_URL)).toEqual({ ok: true });

    // First rating succeeds (5/5 -> stays resolved)
    expect(await rateReport(created.code, 5, "Спасибо, всё сделали")).toEqual({
      ok: true,
      reopened: false,
    });

    // Second rating is strictly rejected
    expect(await rateReport(created.code, 1, "Попытка повторной оценки")).toEqual({
      ok: false,
      error: "already_rated",
    });

    // Low rating (<= 2) on a resolved issue reopens it to in_progress
    const lowIssue = await createReport({
      text: "Контейнеры для мусора переполнены",
      lang: "ru",
      lat: 41.3783,
      lng: 60.3639, // Khiva
    });
    await setStatus(lowIssue.issueId, "in_progress", "Выехали");
    await setStatus(lowIssue.issueId, "resolved", "Убрали", VALID_JPEG_DATA_URL);

    expect(await rateReport(lowIssue.code, 2, "Мусор остался")).toEqual({
      ok: true,
      reopened: true,
    });
    const reopened = await getIssue(lowIssue.issueId);
    expect(reopened?.issue.status).toBe("in_progress");
  });

  it("clears needs_review and writes an audit event on reassignIssue", async () => {
    const created = await createReport({
      text: "Нужна проверка на нашей улице",
      lang: "ru",
      lat: 40.386,
      lng: 71.786,
    });

    const before = await getIssue(created.issueId);
    expect(before?.issue.needs_review).toBe(true);
    const eventsBefore = before?.events.length ?? 0;

    const res = await reassignIssue(
      created.issueId,
      { category: "roads", priority: "high", district: "margilon-sh", note: "Уточнено по звонку" },
      "dispatcher",
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.issue.needs_review).toBe(false);
    expect(res.issue.category).toBe("roads");
    expect(res.issue.priority).toBe("high");
    expect(res.issue.district).toBe("margilon-sh");

    const after = await getIssue(created.issueId);
    expect(after?.issue.needs_review).toBe(false);
    expect(after?.events.length).toBe(eventsBefore + 1);
    const lastEvent = after!.events[after!.events.length - 1];
    expect(lastEvent.actor).toBe("dispatcher");
    expect(lastEvent.note).toContain("Уточнено по звонку");
  });
});

describe("storage-integrity: rate limiter, media magic bytes & demo reset", () => {
  it("enforces sliding window rate limits and resets after window passes", () => {
    const t0 = 10_000_000;
    expect(checkRateLimit("report", "1.2.3.4", 2, 60_000, t0)).toEqual({
      ok: true,
      remaining: 1,
      retryAfterSec: 0,
    });
    expect(checkRateLimit("report", "1.2.3.4", 2, 60_000, t0 + 1_000)).toEqual({
      ok: true,
      remaining: 0,
      retryAfterSec: 0,
    });

    const blocked = checkRateLimit("report", "1.2.3.4", 2, 60_000, t0 + 2_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(58);

    // Different IP is unaffected
    expect(checkRateLimit("report", "5.6.7.8", 2, 60_000, t0 + 2_000).ok).toBe(true);

    // Window expires -> allowed again
    expect(checkRateLimit("report", "1.2.3.4", 2, 60_000, t0 + 61_000).ok).toBe(true);
  });

  it("validates image magic bytes and round-trips JPEG/PNG/WebP on disk", async () => {
    // Rejects fake text disguised as image, empty, and oversized buffers
    expect(validateImageBuffer(Buffer.alloc(0))).toEqual({ ok: false, error: "empty" });
    expect(validateImageBuffer(Buffer.from("plain text not a jpeg"))).toEqual({
      ok: false,
      error: "invalid_magic",
    });
    expect(validateImageBuffer(Buffer.alloc(MAX_MEDIA_BYTES + 1, 0xff))).toEqual({
      ok: false,
      error: "too_large",
    });
    await expect(saveMedia(FAKE_JPEG_DATA_URL)).rejects.toThrow(MediaValidationError);

    // Accepts real JPEG, PNG, WebP and round-trips via saveMedia -> readMedia
    for (const [buf, expectedMime] of [
      [VALID_JPEG, "image/jpeg"],
      [VALID_PNG, "image/png"],
      [VALID_WEBP, "image/webp"],
    ] as const) {
      const saved = await saveMedia(buf);
      expect(saved.mime).toBe(expectedMime);
      expect(saved.url).toBe(`/api/media/${saved.id}`);

      const loaded = await readMedia(saved.id);
      expect(loaded).not.toBeNull();
      expect(loaded!.mime).toBe(expectedMime);
      expect(loaded!.buffer.equals(buf)).toBe(true);
    }

    // Blocks path traversal attempts
    expect(await readMedia("../murojaat-mirror.json")).toBeNull();
  });

  it("resetDemoData generates fresh non-all-overdue ratios strictly in Fergana districts", async () => {
    process.env.SEED_DEMO = "true";
    const res = await resetDemoData();
    expect(res.issues).toBe(80);
    expect(res.reports).toBeGreaterThan(80);
    expect(res.events).toBeGreaterThan(80);

    const state = readMirror(false);
    expect(state.issues).toHaveLength(80);
    for (const issue of state.issues) {
      expect(isFerganaDistrict(issue.district), `expected Fergana district, got ${issue.district}`).toBe(true);
    }

    const t = await totals();
    expect(t.issues).toBe(80);
    expect(t.resolved).toBeGreaterThanOrEqual(35);
    expect(t.resolved).toBeLessThanOrEqual(58);
    expect(t.open).toBeGreaterThan(15);
    expect(t.overdue).toBeGreaterThan(0);
    expect(t.overdue).toBeLessThan(t.open); // MUST NOT be all overdue!
  });

  it("supports cross-script uz_new search in listIssues and transliterated dailyDigest('uz_new')", async () => {
    await resetDemoData();

    // Create a classic Uzbek Latin issue with Fargʻona and chiqindi in title/summary/address
    const created = await createReport({
      text: "Chiqindi olib ketilmayapti, konteyner toʻlib ketgan",
      lang: "uz",
      lat: 40.386,
      lng: 71.786,
      address: "Fargʻona shahri, Navoiy koʻchasi",
    });

    const byFergana = await listIssues({ status: "all", q: "Farğona" });
    expect(byFergana.some((i) => i.id === created.issueId)).toBe(true);

    const byChiqindi = await listIssues({ status: "all", q: "çiqindi" });
    expect(byChiqindi.some((i) => i.id === created.issueId)).toBe(true);

    const digest = await dailyDigest("uz_new");
    expect(digest.lines.length).toBeGreaterThan(0);
    expect(digest.source).toBe("rules");
    expect(digest.model).toBe("rules/local");
    // Should not contain classic Oʻ/Gʻ digraphs and should contain new Uzbek Latin letters
    const joined = digest.lines.join(" ");
    expect(joined).not.toMatch(/[OoGg]ʻ/);
    expect(joined).toMatch(/[ÖöĞğŞşÇç]/);
  });
});
