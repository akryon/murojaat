import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { SCHEMA_SQL } from "./schema";
import { seedDemo } from "./seed";
import { DEMO_PURGED_NOTE, isDemoSeedEnabled } from "./demo";
import { getStorageDir, mirrorReplaceAll, type StoredDigest, type StoredEvent, type StoredIssue, type StoredOutbox, type StoredReport } from "./json-store";
import { parseLang, type Category, type Channel, type Lang, type Priority, type Status } from "./domain";

declare global {
  // eslint-disable-next-line no-var
  var __mjSql: postgres.Sql | undefined;
  // eslint-disable-next-line no-var
  var __mjSqlUrl: string | undefined;
  // eslint-disable-next-line no-var
  var __mjReady: Promise<boolean> | undefined;
  // eslint-disable-next-line no-var
  var __mjPgDownUntil: number | undefined;
  // eslint-disable-next-line no-var
  var __mjPgLastError: string | null | undefined;
  // eslint-disable-next-line no-var
  var __mjPgHydrated: boolean | undefined;
}

const PG_COOLDOWN_MS = 30_000;

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function isPgHealthy(): boolean {
  if (!isDbConfigured()) return false;
  return Date.now() >= (globalThis.__mjPgDownUntil ?? 0);
}

export function markPgFailed(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  globalThis.__mjPgDownUntil = Date.now() + PG_COOLDOWN_MS;
  globalThis.__mjPgLastError = msg;
  globalThis.__mjReady = undefined;
  console.warn(`[db] Postgres unavailable, falling back to local JSON mirror for 30s: ${msg}`);
}

export function resetPgStateForTests(): void {
  globalThis.__mjPgDownUntil = 0;
  globalThis.__mjPgLastError = null;
  globalThis.__mjReady = undefined;
  globalThis.__mjPgHydrated = false;
}

export function getSql(): postgres.Sql | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (globalThis.__mjSql && globalThis.__mjSqlUrl === url) {
    return globalThis.__mjSql;
  }
  const local = /localhost|127\.0\.0\.1/.test(url);
  const client = postgres(url, {
    max: 5,
    ssl: local ? false : "require",
    idle_timeout: 20,
    connect_timeout: 5,
    // Pooled serverless Postgres (Neon/Supabase pooler) does not support prepared statements.
    prepare: false,
    onnotice: () => {},
  });
  globalThis.__mjSql = client;
  globalThis.__mjSqlUrl = url;
  return client;
}

async function hydrateMirrorFromPg(client: postgres.Sql): Promise<void> {
  if (globalThis.__mjPgHydrated) return;
  const [issues, reports, events, outbox, usageRows, digestRows] = await Promise.all([
    client<Record<string, unknown>[]>`select * from issues order by id asc`,
    client<Record<string, unknown>[]>`select * from reports order by id asc`,
    client<Record<string, unknown>[]>`select * from events order by id asc`,
    client<Record<string, unknown>[]>`select * from escalation_outbox order by id asc`,
    client<{ day: string; count: number }[]>`select day, count from ai_usage`,
    client<{ lang: string; lines: string[]; source: string; model: string; generated_at: Date }[]>`select * from digest_cache`,
  ]);

  const toIso = (v: unknown) => (v instanceof Date ? v.toISOString() : v ? String(v) : null);

  const mappedIssues: StoredIssue[] = issues.map((r) => ({
    id: Number(r.id),
    category: String(r.category) as Category,
    district: String(r.district),
    lat: Number(r.lat),
    lng: Number(r.lng),
    title_uz: String(r.title_uz),
    title_ru: String(r.title_ru),
    summary: String(r.summary ?? ""),
    priority: String(r.priority) as Priority,
    status: String(r.status) as Status,
    report_count: Number(r.report_count ?? 1),
    created_at: toIso(r.created_at) ?? new Date().toISOString(),
    updated_at: toIso(r.updated_at) ?? new Date().toISOString(),
    due_at: toIso(r.due_at) ?? new Date().toISOString(),
    resolved_at: toIso(r.resolved_at),
    is_demo: Boolean(r.is_demo),
    supporters: Number(r.supporters ?? 0),
    after_photo: r.after_photo ? String(r.after_photo) : null,
    after_media_id: r.after_media_id ? String(r.after_media_id) : null,
    escalated_at: toIso(r.escalated_at),
    needs_review: Boolean(r.needs_review),
    ai_model: r.ai_model ? String(r.ai_model) : null,
    channel: (r.channel ? String(r.channel) : "web") as Channel,
  }));

  const mappedReports: StoredReport[] = reports.map((r) => ({
    id: Number(r.id),
    code: String(r.code),
    issue_id: Number(r.issue_id),
    text: String(r.text),
    lang: parseLang(r.lang),
    photo: r.photo ? String(r.photo) : null,
    media_id: r.media_id ? String(r.media_id) : null,
    lat: Number(r.lat),
    lng: Number(r.lng),
    address: r.address ? String(r.address) : null,
    contact: r.contact ? String(r.contact) : null,
    ai_source: String(r.ai_source ?? "rules"),
    ai_model: r.ai_model ? String(r.ai_model) : null,
    ai_confidence: r.ai_confidence != null ? Number(r.ai_confidence) : null,
    channel: (r.channel ? String(r.channel) : "web") as Channel,
    rating: r.rating != null ? Number(r.rating) : null,
    rating_comment: r.rating_comment ? String(r.rating_comment) : null,
    created_at: toIso(r.created_at) ?? new Date().toISOString(),
    is_demo: Boolean(r.is_demo),
  }));

  const mappedEvents: StoredEvent[] = events.map((r) => ({
    id: Number(r.id),
    issue_id: Number(r.issue_id),
    status: r.status ? (String(r.status) as Status) : null,
    note: r.note ? String(r.note) : null,
    actor: String(r.actor ?? "system"),
    created_at: toIso(r.created_at) ?? new Date().toISOString(),
  }));

  const mappedOutbox: StoredOutbox[] = outbox.map((r) => ({
    id: Number(r.id),
    issue_id: Number(r.issue_id),
    channel: String(r.channel ?? "telegram"),
    status: String(r.status),
    payload: (r.payload && typeof r.payload === "object" ? r.payload : {}) as Record<string, unknown>,
    error: r.error ? String(r.error) : null,
    created_at: toIso(r.created_at) ?? new Date().toISOString(),
    sent_at: toIso(r.sent_at),
  }));

  const aiUsage: Record<string, number> = {};
  for (const u of usageRows) aiUsage[u.day] = Number(u.count);

  const digestCache: Record<string, StoredDigest> = {};
  for (const d of digestRows) {
    const lang: Lang = d.lang === "ru" ? "ru" : "uz";
    digestCache[lang] = {
      lang,
      lines: Array.isArray(d.lines) ? d.lines.map(String) : [],
      source: d.source === "ai" || d.source === "claude" ? "ai" : "rules",
      model: String(d.model ?? "rules/local"),
      generated_at: toIso(d.generated_at) ?? new Date().toISOString(),
    };
  }

  mirrorReplaceAll({
    issues: mappedIssues,
    reports: mappedReports,
    events: mappedEvents,
    outbox: mappedOutbox,
    aiUsage,
    digestCache,
  });
  globalThis.__mjPgHydrated = true;
}

async function initPg(): Promise<boolean> {
  const client = getSql();
  if (!client) return false;
  try {
    await client.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(424242)`;
      await tx.unsafe(SCHEMA_SQL);
      if (isDemoSeedEnabled()) {
        const [{ n }] = await tx<{ n: number }[]>`select count(*)::int as n from issues`;
        if (n === 0) await seedDemo(tx);
      } else {
        await purgeDemoPg(tx);
      }
    });
    await hydrateMirrorFromPg(client);
    globalThis.__mjPgLastError = null;
    return true;
  } catch (err) {
    markPgFailed(err);
    return false;
  }
}

export async function ready(): Promise<boolean> {
  if (!isPgHealthy()) return false;
  if (!globalThis.__mjReady) {
    globalThis.__mjReady = initPg();
  }
  const ok = await globalThis.__mjReady;
  if (!ok) globalThis.__mjReady = undefined;
  return ok;
}

export function getStorageStatus(): {
  mode: "postgres+json" | "json-fallback";
  configured: boolean;
  pgHealthy: boolean;
  storageDir: string;
  lastError: string | null;
} {
  const configured = isDbConfigured();
  const healthy = isPgHealthy();
  return {
    mode: configured && healthy ? "postgres+json" : "json-fallback",
    configured,
    pgHealthy: healthy,
    storageDir: getStorageDir(),
    lastError: globalThis.__mjPgLastError ?? null,
  };
}

// Cryptographically random tracking code with zero modulo bias (32-char alphabet).
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function trackingCode(): string {
  const buf = randomBytes(6);
  let s = "";
  for (let i = 0; i < 6; i++) {
    s += CODE_ALPHABET[buf[i] & 31];
  }
  return `MJ-${s}`;
}

// Removes generated demo data, keeping every real complaint. A demo issue that
// real people also reported stays (as a real one) with only their reports,
// flagged for the dispatcher to re-check. Idempotent: does nothing once clean.
async function purgeDemoPg(tx: postgres.TransactionSql): Promise<void> {
  const [{ n }] = await tx<{ n: number }[]>`select count(*)::int as n from issues where is_demo`;
  if (n === 0) return;
  const mixed = await tx<{ id: number }[]>`
    select distinct i.id from issues i join reports r on r.issue_id = i.id
    where i.is_demo and not r.is_demo`;
  for (const { id } of mixed) {
    await tx`
      delete from events e where e.issue_id = ${id}
        and e.created_at < (select min(created_at) from reports where issue_id = ${id} and not is_demo)`;
    await tx`delete from reports where issue_id = ${id} and is_demo`;
    await tx`
      update issues set is_demo = false, needs_review = true, supporters = 0,
        status = 'new', resolved_at = null, after_photo = null, after_media_id = null, escalated_at = null,
        report_count = (select count(*)::int from reports where issue_id = ${id}),
        updated_at = now()
      where id = ${id}`;
    await tx`insert into events (issue_id, note, actor) values (${id}, ${DEMO_PURGED_NOTE}, 'system')`;
  }
  await tx`delete from issues where is_demo`;
  await tx`delete from digest_cache`;
}

