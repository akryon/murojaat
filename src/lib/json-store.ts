import fs from "node:fs";
import path from "node:path";
import {
  CATEGORIES,
  OPEN_STATUSES,
  canTransition,
  haversineMeters,
  slaHours,
  type Category,
  type Channel,
  type Lang,
  type Priority,
  type Status,
} from "./domain";
import {
  buildDemoDataset,
  type SeedEvent,
  type SeedIssue,
  type SeedOutbox,
  type SeedReport,
} from "./seed";
import { DEMO_PURGED_NOTE, isDemoSeedEnabled } from "./demo";

export type StoredIssue = SeedIssue;
export type StoredReport = SeedReport;
export type StoredEvent = SeedEvent;
export type StoredOutbox = SeedOutbox;

export type StoredDigest = {
  lang: Lang;
  lines: string[];
  source: "ai" | "rules";
  model: string;
  generated_at: string;
};

export type MirrorState = {
  version: 1;
  updatedAt: string;
  nextIds: {
    issue: number;
    report: number;
    event: number;
    outbox: number;
  };
  issues: StoredIssue[];
  reports: StoredReport[];
  events: StoredEvent[];
  outbox: StoredOutbox[];
  aiUsage: Record<string, number>;
  digestCache: Record<string, StoredDigest>;
};

export function getStorageDir(): string {
  const override = process.env.STORAGE_DIR?.trim();
  if (override) return path.resolve(override);
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") {
    return "/tmp/murojaat-data";
  }
  return path.join(process.cwd(), ".data");
}

export function getMirrorFilePath(): string {
  return path.join(getStorageDir(), "murojaat-mirror.json");
}

function emptyStateFromDemo(nowMs = Date.now(), withDemo = isDemoSeedEnabled()): MirrorState {
  // Without SEED_DEMO=true the store starts empty: only real complaints are shown.
  const ds = withDemo
    ? buildDemoDataset(nowMs)
    : { issues: [] as StoredIssue[], reports: [] as StoredReport[], events: [] as StoredEvent[], outbox: [] as StoredOutbox[] };
  return {
    version: 1,
    updatedAt: new Date(nowMs).toISOString(),
    nextIds: {
      issue: (ds.issues.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
      report: (ds.reports.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
      event: (ds.events.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
      outbox: (ds.outbox.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
    },
    issues: ds.issues,
    reports: ds.reports,
    events: ds.events,
    outbox: ds.outbox,
    aiUsage: {},
    digestCache: {},
  };
}

function atomicWriteJson(filePath: string, data: MirrorState): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(
    dir,
    `murojaat-mirror.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`,
  );
  const payload = JSON.stringify(data);
  fs.writeFileSync(tmp, payload, "utf8");
  try {
    fs.renameSync(tmp, filePath);
  } catch {
    // Windows fallback when target is briefly locked by another reader/indexer.
    try {
      fs.copyFileSync(tmp, filePath);
    } finally {
      try {
        fs.unlinkSync(tmp);
      } catch {
        // ignore cleanup failure
      }
    }
  }
}

export function readMirror(autoSeed = true): MirrorState {
  const filePath = getMirrorFilePath();
  if (fs.existsSync(filePath)) {
    try {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<MirrorState>;
      if (parsed && Array.isArray(parsed.issues) && Array.isArray(parsed.reports) && Array.isArray(parsed.events)) {
        const state: MirrorState = {
          version: 1,
          updatedAt: parsed.updatedAt ?? new Date().toISOString(),
          nextIds: {
            issue:
              parsed.nextIds?.issue ??
              (parsed.issues.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
            report:
              parsed.nextIds?.report ??
              (parsed.reports.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
            event:
              parsed.nextIds?.event ??
              (parsed.events.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
            outbox:
              parsed.nextIds?.outbox ??
              ((parsed.outbox ?? []).reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
          },
          issues: parsed.issues,
          reports: parsed.reports,
          events: parsed.events,
          outbox: Array.isArray(parsed.outbox) ? parsed.outbox : [],
          aiUsage: parsed.aiUsage && typeof parsed.aiUsage === "object" ? parsed.aiUsage : {},
          digestCache: parsed.digestCache && typeof parsed.digestCache === "object" ? parsed.digestCache : {},
        };
        if (!isDemoSeedEnabled() && purgeDemoState(state)) atomicWriteJson(filePath, state);
        if (state.issues.length > 0 || !autoSeed || !isDemoSeedEnabled()) return state;
      }
    } catch (err) {
      console.error("[json-store] failed to parse mirror, regenerating:", err);
    }
  }
  const seeded = emptyStateFromDemo();
  if (autoSeed) {
    atomicWriteJson(filePath, seeded);
  }
  return seeded;
}

// Same rule as the Postgres purge: drop demo data, keep real complaints (a demo
// issue that also has real reports stays, flagged for review). Returns true if anything changed.
function purgeDemoState(state: MirrorState): boolean {
  if (!state.issues.some((i) => i.is_demo)) return false;
  const realByIssue = new Map<number, StoredReport[]>();
  for (const r of state.reports) {
    if (!r.is_demo) realByIssue.set(r.issue_id, [...(realByIssue.get(r.issue_id) ?? []), r]);
  }
  const keep = new Set<number>();
  for (const i of state.issues) {
    if (!i.is_demo) keep.add(i.id);
    else if (realByIssue.has(i.id)) {
      const real = realByIssue.get(i.id)!;
      const firstReal = Math.min(...real.map((r) => new Date(r.created_at).getTime()));
      i.is_demo = false;
      i.needs_review = true;
      i.supporters = 0;
      // Its demo history (hand-over, work, closing) was fake: back to the hokimiyat's queue.
      i.status = "new";
      i.resolved_at = null;
      i.after_photo = null;
      i.escalated_at = null;
      i.report_count = real.length;
      i.updated_at = new Date().toISOString();
      state.events = state.events.filter((e) => e.issue_id !== i.id || new Date(e.created_at).getTime() >= firstReal);
      state.events.push({
        id: state.nextIds.event++,
        issue_id: i.id,
        status: null,
        note: DEMO_PURGED_NOTE,
        actor: "system",
        created_at: new Date().toISOString(),
      } as StoredEvent);
      keep.add(i.id);
    }
  }
  state.issues = state.issues.filter((i) => keep.has(i.id));
  state.reports = state.reports.filter((r) => keep.has(r.issue_id) && !(r.is_demo && realByIssue.has(r.issue_id)));
  state.events = state.events.filter((e) => keep.has(e.issue_id));
  state.outbox = state.outbox.filter((o) => keep.has(o.issue_id));
  state.digestCache = {};
  return true;
}

export function writeMirror(state: MirrorState): void {
  state.updatedAt = new Date().toISOString();
  atomicWriteJson(getMirrorFilePath(), state);
}

export function resetMirrorDemo(nowMs = Date.now()): MirrorState {
  const fresh = emptyStateFromDemo(nowMs, true);
  writeMirror(fresh);
  return fresh;
}

// ---------- Write-through mirror sync helpers (called after Postgres writes) ----------

export function mirrorReplaceAll(partial: {
  issues: StoredIssue[];
  reports: StoredReport[];
  events: StoredEvent[];
  outbox: StoredOutbox[];
  aiUsage?: Record<string, number>;
  digestCache?: Record<string, StoredDigest>;
}): void {
  try {
    const state: MirrorState = {
      version: 1,
      updatedAt: new Date().toISOString(),
      nextIds: {
        issue: (partial.issues.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
        report: (partial.reports.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
        event: (partial.events.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
        outbox: (partial.outbox.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1,
      },
      issues: partial.issues,
      reports: partial.reports,
      events: partial.events,
      outbox: partial.outbox,
      aiUsage: partial.aiUsage ?? {},
      digestCache: partial.digestCache ?? {},
    };
    writeMirror(state);
  } catch (err) {
    console.error("[json-store] mirrorReplaceAll failed:", err);
  }
}

export function mirrorUpsertIssue(issue: StoredIssue): void {
  try {
    const state = readMirror(false);
    const idx = state.issues.findIndex((x) => x.id === issue.id);
    if (idx >= 0) state.issues[idx] = issue;
    else state.issues.push(issue);
    if (issue.id >= state.nextIds.issue) state.nextIds.issue = issue.id + 1;
    writeMirror(state);
  } catch (err) {
    console.error("[json-store] mirrorUpsertIssue failed:", err);
  }
}

export function mirrorUpsertReport(report: StoredReport): void {
  try {
    const state = readMirror(false);
    const idx = state.reports.findIndex((x) => x.id === report.id || x.code === report.code);
    if (idx >= 0) state.reports[idx] = report;
    else state.reports.push(report);
    if (report.id >= state.nextIds.report) state.nextIds.report = report.id + 1;
    writeMirror(state);
  } catch (err) {
    console.error("[json-store] mirrorUpsertReport failed:", err);
  }
}

export function mirrorAppendEvents(newEvents: StoredEvent[]): void {
  if (newEvents.length === 0) return;
  try {
    const state = readMirror(false);
    for (const ev of newEvents) {
      const idx = state.events.findIndex((x) => x.id === ev.id);
      if (idx >= 0) state.events[idx] = ev;
      else state.events.push(ev);
      if (ev.id >= state.nextIds.event) state.nextIds.event = ev.id + 1;
    }
    writeMirror(state);
  } catch (err) {
    console.error("[json-store] mirrorAppendEvents failed:", err);
  }
}

export function mirrorUpsertOutbox(entry: StoredOutbox): void {
  try {
    const state = readMirror(false);
    const idx = state.outbox.findIndex((x) => x.id === entry.id);
    if (idx >= 0) state.outbox[idx] = entry;
    else state.outbox.push(entry);
    if (entry.id >= state.nextIds.outbox) state.nextIds.outbox = entry.id + 1;
    writeMirror(state);
  } catch (err) {
    console.error("[json-store] mirrorUpsertOutbox failed:", err);
  }
}

export function mirrorSetAiUsage(day: string, count: number): void {
  try {
    const state = readMirror(false);
    state.aiUsage[day] = count;
    writeMirror(state);
  } catch (err) {
    console.error("[json-store] mirrorSetAiUsage failed:", err);
  }
}

export function mirrorSetDigest(entry: StoredDigest): void {
  try {
    const state = readMirror(false);
    state.digestCache[entry.lang] = entry;
    writeMirror(state);
  } catch (err) {
    console.error("[json-store] mirrorSetDigest failed:", err);
  }
}

// ---------- Direct JSON Store operations (used when Postgres is unavailable) ----------

export function jsonFindNearbyOpenCandidates(lat: number, lng: number, radiusM = 600, category?: Category) {
  const state = readMirror();
  return state.issues
    .filter(
      (i) =>
        OPEN_STATUSES.includes(i.status) &&
        (!category || i.category === category) &&
        Math.abs(i.lat - lat) < 0.01 &&
        Math.abs(i.lng - lng) < 0.013,
    )
    .map((i) => ({
      id: i.id,
      category: i.category,
      title_ru: i.title_ru,
      summary: i.summary,
      distance_m: haversineMeters(lat, lng, i.lat, i.lng),
    }))
    .filter((c) => c.distance_m < radiusM)
    .sort((a, b) => a.distance_m - b.distance_m)
    .slice(0, 6);
}

export function jsonCreateReport(input: {
  codeGenerator: () => string;
  dupId: number | null;
  district: string;
  lat: number;
  lng: number;
  text: string;
  lang: Lang;
  photo: string | null;
  mediaId: string | null;
  address: string | null;
  contact: string | null;
  channel: Channel;
  analysis: {
    category: Category;
    secondary_category?: Category | null;
    priority: Priority;
    title_uz: string;
    title_ru: string;
    summary: string;
    confidence: number;
    source: string;
    model: string;
    reason: string;
  };
  needsReview: boolean;
  verifiedOneId?: boolean;
  oneIdHash?: string | null;
}): { code: string; issueId: number; merged: boolean; reportCount: number } {
  const state = readMirror();
  const now = new Date();
  const nowIso = now.toISOString();

  // Collision-safe tracking code
  let code = input.codeGenerator();
  for (let tries = 0; tries < 8; tries++) {
    if (!state.reports.some((r) => r.code === code)) break;
    code = input.codeGenerator();
  }

  // Atomic check: only merge if target issue still exists AND is still OPEN
  const targetIssue =
    input.dupId != null
      ? state.issues.find(
          (x) => x.id === input.dupId && OPEN_STATUSES.includes(x.status) && x.category === input.analysis.category,
        )
      : undefined;

  let issueId: number;
  let reportCount = 1;
  let merged = false;

  if (targetIssue) {
    merged = true;
    targetIssue.report_count += 1;
    targetIssue.updated_at = nowIso;
    issueId = targetIssue.id;
    reportCount = targetIssue.report_count;

    const rank = { normal: 0, high: 1, urgent: 2 } as const;
    let nextPriority: Priority =
      rank[input.analysis.priority] > rank[targetIssue.priority]
        ? input.analysis.priority
        : targetIssue.priority;
    if (nextPriority === "normal" && reportCount >= 5) nextPriority = "high";

    if (nextPriority !== targetIssue.priority) {
      targetIssue.priority = nextPriority;
      const newDueMs =
        new Date(targetIssue.created_at).getTime() +
        slaHours(targetIssue.category as Category, nextPriority) * 3_600_000;
      const curDueMs = new Date(targetIssue.due_at).getTime();
      targetIssue.due_at = new Date(Math.min(curDueMs, newDueMs)).toISOString();
      state.events.push({
        id: state.nextIds.event++,
        issue_id: issueId,
        status: null,
        note: `Приоритет повышен до «${nextPriority === "urgent" ? "срочно" : "высокий"}»: ${reportCount} обращений по одной проблеме`,
        actor: "ai",
        created_at: nowIso,
      });
    } else {
      state.events.push({
        id: state.nextIds.event++,
        issue_id: issueId,
        status: null,
        note: `Новое обращение объединено с этой проблемой (всего ${reportCount})`,
        actor: "ai",
        created_at: nowIso,
      });
    }
  } else {
    issueId = state.nextIds.issue++;
    const dueIso = new Date(
      now.getTime() + slaHours(input.analysis.category, input.analysis.priority) * 3_600_000,
    ).toISOString();
    state.issues.push({
      id: issueId,
      category: input.analysis.category,
      district: input.district,
      lat: input.lat,
      lng: input.lng,
      title_uz: input.analysis.title_uz,
      title_ru: input.analysis.title_ru,
      summary: input.analysis.summary,
      priority: input.analysis.priority,
      status: "new",
      report_count: 1,
      created_at: nowIso,
      updated_at: nowIso,
      due_at: dueIso,
      resolved_at: null,
      is_demo: false,
      supporters: 0,
      after_photo: null,
      after_media_id: null,
      escalated_at: null,
      needs_review: input.needsReview,
      ai_model: input.analysis.model,
      channel: input.channel,
      secondary_category: input.analysis.secondary_category ?? null,
      verification_status: null,
      verification_note: null,
    });
    state.events.push({
      id: state.nextIds.event++,
      issue_id: issueId,
      status: "new",
      note: `ИИ определил категорию и исполнителя. ${input.analysis.reason}`,
      actor: "ai",
      created_at: nowIso,
    });
  }

  state.reports.push({
    id: state.nextIds.report++,
    code,
    issue_id: issueId,
    text: input.text,
    lang: input.lang,
    photo: input.photo,
    media_id: input.mediaId,
    lat: input.lat,
    lng: input.lng,
    address: input.address,
    contact: input.contact,
    ai_source: input.analysis.source,
    ai_model: input.analysis.model,
    ai_confidence: input.analysis.confidence,
    channel: input.channel,
    rating: null,
    rating_comment: null,
    created_at: nowIso,
    is_demo: false,
    verified_oneid: Boolean(input.verifiedOneId),
    oneid_hash: input.oneIdHash ?? null,
  });

  writeMirror(state);
  return { code, issueId, merged, reportCount };
}

export function jsonSupportIssue(id: number): number | null {
  const state = readMirror();
  const issue = state.issues.find((x) => x.id === id && OPEN_STATUSES.includes(x.status));
  if (!issue) return null;
  const nowIso = new Date().toISOString();
  issue.supporters += 1;
  issue.updated_at = nowIso;
  const weight = issue.report_count + issue.supporters;
  state.events.push({
    id: state.nextIds.event++,
    issue_id: id,
    status: null,
    note: `Ещё один житель подтвердил проблему (всего ${weight})`,
    actor: "citizen",
    created_at: nowIso,
  });
  if (issue.priority === "normal" && weight >= 5) {
    issue.priority = "high";
    const newDueMs =
      new Date(issue.created_at).getTime() +
      slaHours(issue.category as Category, "high") * 3_600_000;
    issue.due_at = new Date(Math.min(new Date(issue.due_at).getTime(), newDueMs)).toISOString();
    state.events.push({
      id: state.nextIds.event++,
      issue_id: id,
      status: null,
      note: `Приоритет повышен до «высокий»: проблему подтвердили ${weight} жителей`,
      actor: "ai",
      created_at: nowIso,
    });
  }
  writeMirror(state);
  return weight;
}

export function jsonRateReport(
  code: string,
  rating: number,
  comment: string | null,
): { ok: true; reopened: boolean } | { ok: false; error: "not_found" | "not_resolved" | "already_rated" } {
  const state = readMirror();
  const normCode = code.trim().toUpperCase();
  const report = state.reports.find((r) => r.code === normCode);
  if (!report) return { ok: false, error: "not_found" };
  const issue = state.issues.find((i) => i.id === report.issue_id);
  if (!issue) return { ok: false, error: "not_found" };
  if (issue.status !== "resolved") return { ok: false, error: "not_resolved" };
  if (report.rating !== null) return { ok: false, error: "already_rated" };

  const nowIso = new Date().toISOString();
  report.rating = rating;
  report.rating_comment = comment;
  state.events.push({
    id: state.nextIds.event++,
    issue_id: issue.id,
    status: null,
    note: `Заявитель оценил решение: ${rating}/5${comment ? ` — «${comment}»` : ""}`,
    actor: "citizen",
    created_at: nowIso,
  });

  let reopened = false;
  if (rating <= 2) {
    issue.status = "in_progress";
    issue.resolved_at = null;
    issue.updated_at = nowIso;
    reopened = true;
    state.events.push({
      id: state.nextIds.event++,
      issue_id: issue.id,
      status: "in_progress",
      note: "Заявитель не подтвердил решение — проблема переоткрыта",
      actor: "system",
      created_at: nowIso,
    });
  }

  writeMirror(state);
  return { ok: true, reopened };
}

export function jsonSetStatus(
  id: number,
  status: Status,
  note: string | null,
  afterPhoto: string | null,
  afterMediaId: string | null,
  actor = "operator",
): { ok: true } | { ok: false; error: "not_found" | "invalid_transition" | "photo_required" } {
  const state = readMirror();
  const issue = state.issues.find((i) => i.id === id);
  if (!issue) return { ok: false, error: "not_found" };
  if (!canTransition(issue.status, status)) return { ok: false, error: "invalid_transition" };
  if (status === "resolved" && !afterPhoto && !afterMediaId) {
    return { ok: false, error: "photo_required" };
  }

  const nowIso = new Date().toISOString();
  const closing = status === "resolved" || status === "rejected";
  issue.status = status;
  issue.updated_at = nowIso;
  issue.resolved_at = closing ? nowIso : null;
  if (status === "resolved") {
    issue.after_photo = afterPhoto ?? (afterMediaId ? `/api/media/${afterMediaId}` : issue.after_photo);
    issue.after_media_id = afterMediaId ?? issue.after_media_id;
  }
  state.events.push({
    id: state.nextIds.event++,
    issue_id: id,
    status,
    note: note ?? (status === "assigned" ? `Передано: ${CATEGORIES[issue.category as Category]?.agency.ru ?? issue.category}` : null),
    actor,
    created_at: nowIso,
  });

  writeMirror(state);
  return { ok: true };
}

export function jsonReassignIssue(
  id: number,
  patch: { category?: Category; priority?: Priority; district?: string; note?: string | null },
  actor = "dispatcher",
): { ok: true; issue: StoredIssue } | { ok: false; error: "not_found" } {
  const state = readMirror();
  const issue = state.issues.find((i) => i.id === id);
  if (!issue) return { ok: false, error: "not_found" };

  const changes: string[] = [];
  if (patch.category && patch.category !== issue.category) {
    issue.category = patch.category;
    changes.push(`категория: ${patch.category}`);
  }
  if (patch.priority && patch.priority !== issue.priority) {
    issue.priority = patch.priority;
    changes.push(`приоритет: ${patch.priority}`);
  }
  if (patch.district && patch.district !== issue.district) {
    issue.district = patch.district;
    changes.push(`район: ${patch.district}`);
  }

  // Recompute due_at if category or priority changed while open
  if (OPEN_STATUSES.includes(issue.status) && (patch.category || patch.priority)) {
    const newDue =
      new Date(issue.created_at).getTime() +
      slaHours(issue.category as Category, issue.priority) * 3_600_000;
    issue.due_at = new Date(newDue).toISOString();
  }

  issue.needs_review = false;
  const nowIso = new Date().toISOString();
  issue.updated_at = nowIso;

  const extra = patch.note?.trim() ? `: ${patch.note.trim()}` : "";
  const note =
    changes.length > 0
      ? `Диспетчер проверил и уточнил карточку (${changes.join(", ")})${extra}`
      : `Диспетчер подтвердил классификацию ИИ${extra}`;

  state.events.push({
    id: state.nextIds.event++,
    issue_id: id,
    status: null,
    note,
    actor,
    created_at: nowIso,
  });

  writeMirror(state);
  return { ok: true, issue };
}

export function jsonFindAndMarkOverdue(): StoredIssue[] {
  const state = readMirror();
  const nowMs = Date.now();
  const newlyOverdue: StoredIssue[] = [];
  for (const issue of state.issues) {
    if (
      OPEN_STATUSES.includes(issue.status) &&
      !issue.escalated_at &&
      new Date(issue.due_at).getTime() < nowMs
    ) {
      issue.escalated_at = issue.due_at;
      state.events.push({
        id: state.nextIds.event++,
        issue_id: issue.id,
        status: null,
        note: "Срок сорван — проблема автоматически передана в хокимият области",
        actor: "system",
        created_at: issue.due_at,
      });
      newlyOverdue.push({ ...issue });
    }
  }
  if (newlyOverdue.length > 0) writeMirror(state);
  return newlyOverdue;
}

export function jsonAddOutbox(entry: Omit<StoredOutbox, "id">): StoredOutbox {
  const state = readMirror();
  const full: StoredOutbox = { id: state.nextIds.outbox++, ...entry };
  state.outbox.push(full);
  writeMirror(state);
  return full;
}

export function jsonGetAiUsage(day: string): number {
  const state = readMirror();
  return state.aiUsage[day] ?? 0;
}

export function jsonIncrementAiUsage(day: string): number {
  const state = readMirror();
  const next = (state.aiUsage[day] ?? 0) + 1;
  state.aiUsage[day] = next;
  writeMirror(state);
  return next;
}

export function jsonGetDigest(lang: Lang): StoredDigest | null {
  const state = readMirror();
  return state.digestCache[lang] ?? null;
}

export function jsonSetDigest(entry: StoredDigest): void {
  const state = readMirror();
  state.digestCache[entry.lang] = entry;
  writeMirror(state);
}

export function jsonSetVerification(
  id: number,
  verdict: "verified" | "suspicious" | "unverified",
  note: string | null,
  flagNeedsReview: boolean,
): StoredIssue | null {
  const state = readMirror();
  const issue = state.issues.find((x) => x.id === id);
  if (!issue) return null;
  const nowIso = new Date().toISOString();
  issue.verification_status = verdict;
  issue.verification_note = note;
  if (flagNeedsReview) issue.needs_review = true;
  issue.updated_at = nowIso;
  state.events.push({
    id: state.nextIds.event++,
    issue_id: id,
    status: null,
    note:
      verdict === "verified"
        ? `ИИ-проверка фото «до/после»: подтверждено${note ? ` — ${note}` : ""}`
        : verdict === "suspicious"
          ? `ИИ-проверка фото «до/после»: требуется проверка${note ? ` — ${note}` : ""}`
          : `Автопроверка фото пропущена${note ? ` (${note})` : ""}`,
    actor: "ai",
    created_at: nowIso,
  });
  writeMirror(state);
  return issue;
}
