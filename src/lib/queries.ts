import { getSql, markPgFailed, ready, trackingCode } from "./db";
import { analyzeReport, findDuplicate, type Analysis, type Candidate } from "./ai";
import {
  CATEGORIES,
  CATEGORY_IDS,
  DISTRICTS,
  OPEN_STATUSES,
  canTransition,
  haversineMeters,
  nearestDistrict,
  parseLang,
  placeLabel,
  slaHours,
  type Category,
  type Channel,
  type Lang,
  type Priority,
  type Status,
} from "./domain";
import { toClassicUzbekLatin } from "./uz-script";
import { dispatchEscalation, listOutbox, type OutboxEntry } from "./escalation";
import {
  jsonCreateReport,
  jsonFindAndMarkOverdue,
  jsonFindNearbyOpenCandidates,
  jsonGetAiUsage,
  jsonIncrementAiUsage,
  jsonRateReport,
  jsonReassignIssue,
  jsonSetStatus,
  jsonSetVerification,
  jsonSupportIssue,
  mirrorAppendEvents,
  mirrorReplaceAll,
  mirrorSetAiUsage,
  mirrorUpsertIssue,
  mirrorUpsertReport,
  readMirror,
  resetMirrorDemo,
  type StoredEvent,
  type StoredIssue,
  type StoredReport,
} from "./json-store";
import { MediaValidationError, saveMedia } from "./media";
import { seedDemo } from "./seed";

export { listOutbox, type OutboxEntry };

export type Issue = {
  id: number;
  category: string;
  district: string;
  lat: number;
  lng: number;
  title_uz: string;
  title_ru: string;
  summary: string;
  priority: Priority;
  status: Status;
  report_count: number;
  created_at: Date;
  updated_at: Date;
  due_at: Date;
  resolved_at: Date | null;
  is_demo: boolean;
  supporters: number;
  after_photo: string | null;
  after_media_id: string | null;
  escalated_at: Date | null;
  needs_review: boolean;
  ai_model: string | null;
  channel: Channel;
  secondary_category: Category | null;
  verification_status: "verified" | "suspicious" | "unverified" | null;
  verification_note: string | null;
};

export type Report = {
  id: number;
  code: string;
  issue_id: number;
  text: string;
  lang: string;
  photo: string | null;
  media_id: string | null;
  lat: number;
  lng: number;
  address: string | null;
  contact: string | null;
  ai_source: string;
  ai_model: string | null;
  ai_confidence: number | null;
  channel: Channel;
  rating: number | null;
  rating_comment: string | null;
  created_at: Date;
  is_demo: boolean;
  verified_oneid: boolean;
  oneid_hash: string | null;
};

export type Event = {
  id: number;
  issue_id: number;
  status: Status | null;
  note: string | null;
  actor: string;
  created_at: Date;
};

export type DistrictRow = {
  district: string;
  total: number;
  open: number;
  resolved: number;
  overdue: number;
  reports: number;
  avg_hours: number | null;
  avg_rating: number | null;
};

export type FeedItem = {
  id: number;
  issue_id: number;
  kind: "new" | "resolved" | "escalated" | "support";
  created_at: Date;
  title_uz: string;
  title_ru: string;
  district: string;
  category: string;
};

// ---------- row mappers ----------

function toIssue(r: StoredIssue): Issue {
  return {
    ...r,
    secondary_category: r.secondary_category ?? null,
    verification_status: r.verification_status ?? null,
    verification_note: r.verification_note ?? null,
    created_at: new Date(r.created_at),
    updated_at: new Date(r.updated_at),
    due_at: new Date(r.due_at),
    resolved_at: r.resolved_at ? new Date(r.resolved_at) : null,
    escalated_at: r.escalated_at ? new Date(r.escalated_at) : null,
  };
}

function toStoredIssue(r: Issue): StoredIssue {
  return {
    id: r.id,
    category: r.category as Category,
    district: r.district,
    lat: r.lat,
    lng: r.lng,
    title_uz: r.title_uz,
    title_ru: r.title_ru,
    summary: r.summary,
    priority: r.priority,
    status: r.status,
    report_count: r.report_count,
    created_at: r.created_at.toISOString(),
    updated_at: r.updated_at.toISOString(),
    due_at: r.due_at.toISOString(),
    resolved_at: r.resolved_at ? r.resolved_at.toISOString() : null,
    is_demo: r.is_demo,
    supporters: r.supporters,
    after_photo: r.after_photo,
    after_media_id: r.after_media_id,
    escalated_at: r.escalated_at ? r.escalated_at.toISOString() : null,
    needs_review: r.needs_review,
    ai_model: r.ai_model,
    channel: r.channel,
    secondary_category: r.secondary_category ?? null,
    verification_status: r.verification_status ?? null,
    verification_note: r.verification_note ?? null,
  };
}

function toReport(r: StoredReport): Report {
  return {
    ...r,
    verified_oneid: Boolean(r.verified_oneid),
    oneid_hash: r.oneid_hash ?? null,
    created_at: new Date(r.created_at),
  };
}

function toStoredReport(r: Report): StoredReport {
  return {
    id: r.id,
    code: r.code,
    issue_id: r.issue_id,
    text: r.text,
    lang: parseLang(r.lang),
    photo: r.photo,
    media_id: r.media_id,
    lat: r.lat,
    lng: r.lng,
    address: r.address,
    contact: r.contact,
    ai_source: r.ai_source,
    ai_model: r.ai_model,
    ai_confidence: r.ai_confidence,
    channel: r.channel,
    rating: r.rating,
    rating_comment: r.rating_comment,
    created_at: r.created_at.toISOString(),
    is_demo: r.is_demo,
    verified_oneid: Boolean(r.verified_oneid),
    oneid_hash: r.oneid_hash ?? null,
  };
}

function toEvent(r: StoredEvent): Event {
  return {
    ...r,
    created_at: new Date(r.created_at),
  };
}

function toStoredEvent(r: Event): StoredEvent {
  return {
    id: r.id,
    issue_id: r.issue_id,
    status: r.status,
    note: r.note,
    actor: r.actor,
    created_at: r.created_at.toISOString(),
  };
}

function normalizePgIssue(r: Issue): Issue {
  return {
    ...r,
    needs_review: Boolean(r.needs_review),
    ai_model: r.ai_model ?? null,
    channel: (r.channel || "web") as Channel,
    after_media_id: r.after_media_id ?? null,
    supporters: Number(r.supporters ?? 0),
    report_count: Number(r.report_count ?? 1),
    secondary_category: (r.secondary_category as Category | null) ?? null,
    verification_status: r.verification_status ?? null,
    verification_note: r.verification_note ?? null,
  };
}

function normalizePgReport(r: Report): Report {
  return {
    ...r,
    channel: (r.channel || "web") as Channel,
    media_id: r.media_id ?? null,
    ai_model: r.ai_model ?? null,
    verified_oneid: Boolean(r.verified_oneid),
    oneid_hash: r.oneid_hash ?? null,
  };
}

// ---------- AI daily usage quota ----------

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailyAiLimit(): number {
  const n = Number(process.env.AI_DAILY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 500;
}

export async function getDailyAiUsage(): Promise<number> {
  const day = todayKey();
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [row] = await client<{ count: number }[]>`select count from ai_usage where day = ${day}`;
        return row?.count ?? 0;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }
  return jsonGetAiUsage(day);
}

export async function isOverDailyAiLimit(): Promise<boolean> {
  const count = await getDailyAiUsage();
  return count >= getDailyAiLimit();
}

export async function recordAiUsage(): Promise<number> {
  const day = todayKey();
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [row] = await client<{ count: number }[]>`
          insert into ai_usage (day, count, updated_at)
          values (${day}, 1, now())
          on conflict (day) do update set count = ai_usage.count + 1, updated_at = now()
          returning count`;
        const next = row?.count ?? 1;
        mirrorSetAiUsage(day, next);
        return next;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }
  return jsonIncrementAiUsage(day);
}

// ---------- SLA Escalation ----------

let lastEscalation = 0;

export async function escalateOverdue(force = false): Promise<number> {
  if (!force && Date.now() - lastEscalation < 60_000) return 0;
  lastEscalation = Date.now();

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const escalated = await client<Issue[]>`
          update issues set escalated_at = due_at
          where status in ${client(OPEN_STATUSES)} and due_at < now() and escalated_at is null
          returning *`;
        if (escalated.length > 0) {
          const evs = await client<Event[]>`
            insert into events (issue_id, note, actor, created_at)
            select id, 'Срок сорван — проблема автоматически передана в хокимият области', 'system', due_at
            from issues where id in ${client(escalated.map((e) => e.id))}
            returning *`;
          for (const issue of escalated) mirrorUpsertIssue(toStoredIssue(normalizePgIssue(issue)));
          mirrorAppendEvents(evs.map(toStoredEvent));
          for (const issue of escalated.slice(0, 10)) {
            await dispatchEscalation(issue);
          }
        }
        return escalated.length;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const newly = jsonFindAndMarkOverdue();
  for (const issue of newly.slice(0, 10)) {
    await dispatchEscalation(issue);
  }
  return newly.length;
}

// ---------- Support ("У меня тоже") ----------

export async function supportIssue(id: number): Promise<number | null> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [row] = await client<Issue[]>`
          update issues set supporters = supporters + 1, updated_at = now()
          where id = ${id} and status in ${client(OPEN_STATUSES)}
          returning *`;
        if (!row) return null;
        let current = normalizePgIssue(row);
        const weight = current.report_count + current.supporters;
        const insertedEvents: Event[] = [];
        const [ev1] = await client<Event[]>`
          insert into events (issue_id, note, actor) values (${id},
            ${`Ещё один житель подтвердил проблему (всего ${weight})`}, 'citizen')
          returning *`;
        if (ev1) insertedEvents.push(ev1);

        if (current.priority === "normal" && weight >= 5) {
          const due = new Date(current.created_at.getTime() + slaHours(current.category as Category, "high") * 3_600_000);
          const [updated] = await client<Issue[]>`
            update issues set priority = 'high', due_at = least(due_at, ${due})
            where id = ${id} returning *`;
          if (updated) current = normalizePgIssue(updated);
          const [ev2] = await client<Event[]>`
            insert into events (issue_id, note, actor) values (${id},
              ${`Приоритет повышен до «высокий»: проблему подтвердили ${weight} жителей`}, 'ai')
            returning *`;
          if (ev2) insertedEvents.push(ev2);
        }
        mirrorUpsertIssue(toStoredIssue(current));
        mirrorAppendEvents(insertedEvents.map(toStoredEvent));
        return weight;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  return jsonSupportIssue(id);
}

// ---------- Create Report ----------

export async function createReport(input: {
  text: string;
  lang: string;
  lat: number;
  lng: number;
  photo?: string | null;
  mediaId?: string | null;
  photoForAi?: string | null;
  address?: string | null;
  contact?: string | null;
  channel?: Channel;
  verifiedOneId?: boolean;
  oneIdHash?: string | null;
}): Promise<{ code: string; issueId: number; analysis: Analysis; merged: boolean; reportCount: number }> {
  const district = nearestDistrict(input.lat, input.lng);
  const place = placeLabel(district, "ru");
  const channel: Channel = input.channel ?? "web";
  const lang: Lang = parseLang(input.lang);

  // Persist raw base64 photo to MediaStorage if caller passed data URL directly
  let storedPhotoUrl = input.photo ?? null;
  let storedMediaId = input.mediaId ?? null;
  let photoForAi = input.photoForAi ?? null;
  if (storedPhotoUrl && storedPhotoUrl.startsWith("data:image/")) {
    photoForAi = photoForAi ?? storedPhotoUrl;
    const saved = await saveMedia(storedPhotoUrl);
    storedPhotoUrl = saved.url;
    storedMediaId = saved.id;
  }

  const overDailyLimit = await isOverDailyAiLimit();
  const analysis = await analyzeReport({
    text: input.text,
    photo: photoForAi,
    address: input.address,
    place,
    overDailyLimit,
  });
  if (analysis.source === "ai") {
    await recordAiUsage();
  }
  const needsReview = analysis.source === "rules" || analysis.confidence < 0.7;

  // Find nearby open candidate issues
  let candidates: Candidate[] = [];
  const pgUp = await ready();
  if (pgUp) {
    const client = getSql();
    if (client) {
      try {
        const rows = await client<{ id: number; category: string; title_ru: string; summary: string; lat: number; lng: number }[]>`
          select id, category, title_ru, summary, lat, lng
          from issues
          where status in ${client(OPEN_STATUSES)}
            and category = ${analysis.category}
            and abs(lat - ${input.lat}) < 0.01 and abs(lng - ${input.lng}) < 0.013`;
        candidates = rows
          .map((c) => ({
            id: c.id,
            category: c.category,
            title_ru: c.title_ru,
            summary: c.summary,
            distance_m: haversineMeters(input.lat, input.lng, c.lat, c.lng),
          }))
          .filter((c) => c.distance_m < 600)
          .sort((a, b) => a.distance_m - b.distance_m)
          .slice(0, 6);
      } catch (err) {
        markPgFailed(err);
      }
    }
  } else {
    candidates = jsonFindNearbyOpenCandidates(input.lat, input.lng, 600, analysis.category);
  }

  // Only a problem of the same category can be a duplicate: a complaint about the
  // internet or buses must never merge into a nearby garbage issue. "Other" is too
  // broad to merge on location alone, so the model decides only among same-category ones.
  candidates = candidates.filter((c) => c.category === analysis.category);

  const dupId =
    candidates.length > 0
      ? await findDuplicate(input.text, analysis, candidates, { overDailyLimit })
      : null;

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const now = new Date();
        let lastErr: unknown;
        for (let attempt = 0; attempt < 5; attempt++) {
          const code = trackingCode();
          try {
            const txResult = await client.begin(async (tx) => {
              let issueRow: Issue | undefined;
              let merged = false;
              const evs: Event[] = [];

              if (dupId) {
                // Atomic dedup check: only merge if issue is STILL open inside transaction
                const [updated] = await tx<Issue[]>`
                  update issues set report_count = report_count + 1, updated_at = now()
                  where id = ${dupId} and status in ${tx(OPEN_STATUSES)} and category = ${analysis.category}
                  returning *`;
                if (updated) {
                  merged = true;
                  issueRow = normalizePgIssue(updated);
                  const rank = { normal: 0, high: 1, urgent: 2 } as const;
                  let nextPriority: Priority =
                    rank[analysis.priority] > rank[issueRow.priority] ? analysis.priority : issueRow.priority;
                  if (nextPriority === "normal" && issueRow.report_count >= 5) nextPriority = "high";

                  if (nextPriority !== issueRow.priority) {
                    const due = new Date(
                      issueRow.created_at.getTime() +
                        slaHours(issueRow.category as Category, nextPriority) * 3_600_000,
                    );
                    const [upgraded] = await tx<Issue[]>`
                      update issues set priority = ${nextPriority}, due_at = least(due_at, ${due})
                      where id = ${issueRow.id} returning *`;
                    if (upgraded) issueRow = normalizePgIssue(upgraded);
                    const [ev] = await tx<Event[]>`
                      insert into events (issue_id, note, actor) values (${issueRow.id},
                        ${`Приоритет повышен до «${nextPriority === "urgent" ? "срочно" : "высокий"}»: ${issueRow.report_count} обращений по одной проблеме`}, 'ai')
                      returning *`;
                    if (ev) evs.push(ev);
                  } else {
                    const [ev] = await tx<Event[]>`
                      insert into events (issue_id, note, actor) values (${issueRow.id},
                        ${`Новое обращение объединено с этой проблемой (всего ${issueRow.report_count})`}, 'ai')
                      returning *`;
                    if (ev) evs.push(ev);
                  }
                }
              }

              if (!issueRow) {
                const due = new Date(now.getTime() + slaHours(analysis.category, analysis.priority) * 3_600_000);
                const [created] = await tx<Issue[]>`
                  insert into issues (
                    category, secondary_category, district, lat, lng, title_uz, title_ru, summary,
                    priority, status, due_at, needs_review, ai_model, channel
                  )
                  values (
                    ${analysis.category}, ${analysis.secondary_category ?? null}, ${district}, ${input.lat}, ${input.lng},
                    ${analysis.title_uz}, ${analysis.title_ru}, ${analysis.summary},
                    ${analysis.priority}, 'new', ${due}, ${needsReview}, ${analysis.model}, ${channel}
                  )
                  returning *`;
                issueRow = normalizePgIssue(created);
                const [ev] = await tx<Event[]>`
                  insert into events (issue_id, status, note, actor) values (
                    ${issueRow.id}, 'new',
                    ${`ИИ определил категорию и исполнителя. ${analysis.reason}`}, 'ai'
                  )
                  returning *`;
                if (ev) evs.push(ev);
              }

              const [rep] = await tx<Report[]>`
                insert into reports (
                  code, issue_id, text, lang, photo, media_id, lat, lng, address, contact,
                  ai_source, ai_model, ai_confidence, channel, verified_oneid, oneid_hash
                )
                values (
                  ${code}, ${issueRow.id}, ${input.text}, ${lang}, ${storedPhotoUrl}, ${storedMediaId},
                  ${input.lat}, ${input.lng}, ${input.address ?? null}, ${input.contact ?? null},
                  ${analysis.source}, ${analysis.model}, ${analysis.confidence}, ${channel},
                  ${Boolean(input.verifiedOneId)}, ${input.oneIdHash ?? null}
                )
                returning *`;

              return {
                code,
                issue: issueRow,
                report: normalizePgReport(rep),
                events: evs,
                merged,
              };
            });

            // Write-through mirror to JSON store
            mirrorUpsertIssue(toStoredIssue(txResult.issue));
            mirrorUpsertReport(toStoredReport(txResult.report));
            mirrorAppendEvents(txResult.events.map(toStoredEvent));

            return {
              code: txResult.code,
              issueId: txResult.issue.id,
              analysis,
              merged: txResult.merged,
              reportCount: txResult.issue.report_count,
            };
          } catch (err) {
            const pgCode = (err as { code?: string })?.code;
            if (pgCode === "23505" && attempt < 4) {
              lastErr = err;
              continue;
            }
            throw err;
          }
        }
        throw lastErr;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const res = jsonCreateReport({
    codeGenerator: trackingCode,
    dupId,
    district,
    lat: input.lat,
    lng: input.lng,
    text: input.text,
    lang,
    photo: storedPhotoUrl,
    mediaId: storedMediaId,
    address: input.address ?? null,
    contact: input.contact ?? null,
    channel,
    analysis,
    needsReview,
    verifiedOneId: Boolean(input.verifiedOneId),
    oneIdHash: input.oneIdHash ?? null,
  });

  return {
    code: res.code,
    issueId: res.issueId,
    analysis,
    merged: res.merged,
    reportCount: res.reportCount,
  };
}

// ---------- Tracking & Rating ----------

export async function getByCode(code: string) {
  await escalateOverdue();
  const norm = code.trim().toUpperCase();

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [report] = await client<Report[]>`select * from reports where code = ${norm}`;
        if (!report) return null;
        const [issue] = await client<Issue[]>`select * from issues where id = ${report.issue_id}`;
        if (!issue) return null;
        const events = await client<Event[]>`
          select * from events where issue_id = ${issue.id} order by created_at asc, id asc`;
        return { report: normalizePgReport(report), issue: normalizePgIssue(issue), events };
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const report = state.reports.find((r) => r.code === norm);
  if (!report) return null;
  const issue = state.issues.find((i) => i.id === report.issue_id);
  if (!issue) return null;
  const events = state.events
    .filter((e) => e.issue_id === issue.id)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime() || a.id - b.id);
  return { report: toReport(report), issue: toIssue(issue), events: events.map(toEvent) };
}

export async function rateReport(
  code: string,
  rating: number,
  comment: string | null,
): Promise<{ ok: true; reopened: boolean } | { ok: false; error: "not_found" | "not_resolved" | "already_rated" }> {
  const norm = code.trim().toUpperCase();

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const result = await client.begin(async (tx) => {
          const [rep] = await tx<Report[]>`select * from reports where code = ${norm} for update`;
          if (!rep) return { ok: false as const, error: "not_found" as const };
          const [issue] = await tx<Issue[]>`select * from issues where id = ${rep.issue_id} for update`;
          if (!issue) return { ok: false as const, error: "not_found" as const };
          if (issue.status !== "resolved") return { ok: false as const, error: "not_resolved" as const };
          if (rep.rating !== null) return { ok: false as const, error: "already_rated" as const };

          const [updatedRep] = await tx<Report[]>`
            update reports set rating = ${rating}, rating_comment = ${comment}
            where id = ${rep.id} and rating is null
            returning *`;
          if (!updatedRep) return { ok: false as const, error: "already_rated" as const };

          const evs: Event[] = [];
          const [ev1] = await tx<Event[]>`
            insert into events (issue_id, note, actor) values (
              ${issue.id},
              ${`Заявитель оценил решение: ${rating}/5${comment ? ` — «${comment}»` : ""}`},
              'citizen'
            ) returning *`;
          if (ev1) evs.push(ev1);

          let finalIssue = normalizePgIssue(issue);
          let reopened = false;
          if (rating <= 2) {
            const [reopenedIssue] = await tx<Issue[]>`
              update issues set status = 'in_progress', resolved_at = null, updated_at = now()
              where id = ${issue.id} and status = 'resolved'
              returning *`;
            if (reopenedIssue) {
              finalIssue = normalizePgIssue(reopenedIssue);
              reopened = true;
              const [ev2] = await tx<Event[]>`
                insert into events (issue_id, status, note, actor) values (
                  ${issue.id}, 'in_progress',
                  'Заявитель не подтвердил решение — проблема переоткрыта', 'system'
                ) returning *`;
              if (ev2) evs.push(ev2);
            }
          }

          return {
            ok: true as const,
            reopened,
            report: normalizePgReport(updatedRep),
            issue: finalIssue,
            events: evs,
          };
        });

        if (result.ok) {
          mirrorUpsertReport(toStoredReport(result.report));
          mirrorUpsertIssue(toStoredIssue(result.issue));
          mirrorAppendEvents(result.events.map(toStoredEvent));
          return { ok: true, reopened: result.reopened };
        }
        return result;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  return jsonRateReport(norm, rating, comment);
}

// ---------- Public stats ----------

export async function mapIssues() {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        return await client<
          Pick<
            Issue,
            | "id"
            | "category"
            | "district"
            | "lat"
            | "lng"
            | "title_uz"
            | "title_ru"
            | "status"
            | "priority"
            | "report_count"
            | "created_at"
            | "due_at"
            | "supporters"
            | "channel"
          >[]
        >`
          select id, category, district, lat, lng, title_uz, title_ru, status, priority,
            report_count, created_at, due_at, supporters, channel
          from issues order by created_at desc`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  return [...state.issues]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((i) => ({
      id: i.id,
      category: i.category,
      district: i.district,
      lat: i.lat,
      lng: i.lng,
      title_uz: i.title_uz,
      title_ru: i.title_ru,
      status: i.status,
      priority: i.priority,
      report_count: i.report_count,
      created_at: new Date(i.created_at),
      due_at: new Date(i.due_at),
      supporters: i.supporters,
      channel: i.channel,
    }));
}

export async function districtStats(): Promise<DistrictRow[]> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        return await client<DistrictRow[]>`
          select i.district,
            count(*)::int as total,
            count(*) filter (where status in ${client(OPEN_STATUSES)})::int as open,
            count(*) filter (where status = 'resolved')::int as resolved,
            count(*) filter (where status in ${client(OPEN_STATUSES)} and due_at < now())::int as overdue,
            sum(report_count)::int as reports,
            avg(extract(epoch from (resolved_at - created_at)) / 3600) filter (where status = 'resolved')::float as avg_hours,
            (select avg(rating)::float from reports r join issues j on j.id = r.issue_id where j.district = i.district and r.rating is not null) as avg_rating
          from issues i group by i.district`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const nowMs = Date.now();
  const byDistrict = new Map<
    string,
    {
      total: number;
      open: number;
      resolved: number;
      overdue: number;
      reports: number;
      hoursSum: number;
      hoursCount: number;
      ratingSum: number;
      ratingCount: number;
    }
  >();

  const issueDistrict = new Map<number, string>();
  for (const i of state.issues) {
    issueDistrict.set(i.id, i.district);
    let agg = byDistrict.get(i.district);
    if (!agg) {
      agg = { total: 0, open: 0, resolved: 0, overdue: 0, reports: 0, hoursSum: 0, hoursCount: 0, ratingSum: 0, ratingCount: 0 };
      byDistrict.set(i.district, agg);
    }
    agg.total += 1;
    agg.reports += i.report_count;
    const isOpen = OPEN_STATUSES.includes(i.status);
    if (isOpen) {
      agg.open += 1;
      if (new Date(i.due_at).getTime() < nowMs) agg.overdue += 1;
    }
    if (i.status === "resolved") {
      agg.resolved += 1;
      if (i.resolved_at) {
        const hrs = (new Date(i.resolved_at).getTime() - new Date(i.created_at).getTime()) / 3_600_000;
        if (Number.isFinite(hrs) && hrs >= 0) {
          agg.hoursSum += hrs;
          agg.hoursCount += 1;
        }
      }
    }
  }

  for (const r of state.reports) {
    if (r.rating != null) {
      const dist = issueDistrict.get(r.issue_id);
      const agg = dist ? byDistrict.get(dist) : undefined;
      if (agg) {
        agg.ratingSum += r.rating;
        agg.ratingCount += 1;
      }
    }
  }

  return Array.from(byDistrict.entries()).map(([district, a]) => ({
    district,
    total: a.total,
    open: a.open,
    resolved: a.resolved,
    overdue: a.overdue,
    reports: a.reports,
    avg_hours: a.hoursCount > 0 ? a.hoursSum / a.hoursCount : null,
    avg_rating: a.ratingCount > 0 ? a.ratingSum / a.ratingCount : null,
  }));
}

export async function totals() {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [t] = await client<{
          issues: number;
          reports: number;
          resolved: number;
          open: number;
          overdue: number;
          urgent: number;
          needs_review: number;
          merged: number;
          avg_hours: number | null;
          avg_rating: number | null;
          demo: number;
        }[]>`
          select
            (select count(*)::int from issues) as issues,
            (select count(*)::int from reports) as reports,
            (select count(*)::int from issues where status = 'resolved') as resolved,
            (select count(*)::int from issues where status in ${client(OPEN_STATUSES)}) as open,
            (select count(*)::int from issues where status in ${client(OPEN_STATUSES)} and due_at < now()) as overdue,
            (select count(*)::int from issues where status in ${client(OPEN_STATUSES)} and priority = 'urgent') as urgent,
            (select count(*)::int from issues where needs_review and status in ${client(OPEN_STATUSES)}) as needs_review,
            (select (count(*) - count(distinct issue_id))::int from reports) as merged,
            (select avg(extract(epoch from (resolved_at - created_at)) / 3600)::float from issues where status = 'resolved') as avg_hours,
            (select avg(rating)::float from reports where rating is not null) as avg_rating,
            (select count(*)::int from issues where is_demo) as demo`;
        return t;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const nowMs = Date.now();
  let resolved = 0;
  let open = 0;
  let overdue = 0;
  let urgent = 0;
  let needsReview = 0;
  let demo = 0;
  let hoursSum = 0;
  let hoursCount = 0;

  for (const i of state.issues) {
    if (i.is_demo) demo += 1;
    if (i.status === "resolved") {
      resolved += 1;
      if (i.resolved_at) {
        const hrs = (new Date(i.resolved_at).getTime() - new Date(i.created_at).getTime()) / 3_600_000;
        if (Number.isFinite(hrs) && hrs >= 0) {
          hoursSum += hrs;
          hoursCount += 1;
        }
      }
    }
    if (OPEN_STATUSES.includes(i.status)) {
      open += 1;
      if (new Date(i.due_at).getTime() < nowMs) overdue += 1;
      if (i.priority === "urgent") urgent += 1;
      if (i.needs_review) needsReview += 1;
    }
  }

  const distinctIssues = new Set(state.reports.map((r) => r.issue_id)).size;
  const rated = state.reports.filter((r) => r.rating != null);
  const avgRating = rated.length > 0 ? rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length : null;

  return {
    issues: state.issues.length,
    reports: state.reports.length,
    resolved,
    open,
    overdue,
    urgent,
    needs_review: needsReview,
    merged: Math.max(0, state.reports.length - distinctIssues),
    avg_hours: hoursCount > 0 ? hoursSum / hoursCount : null,
    avg_rating: avgRating,
    demo,
  };
}

// ---------- Agency dashboard ----------

export type IssueFilter = {
  status?: string;
  category?: string;
  district?: string;
  sort?: string;
  q?: string;
  needs_review?: boolean | string;
  channel?: string;
  /** A service's queue: only its category, only problems handed over to it. */
  agency?: Category;
};

const AGENCY_QUEUE_STATUSES: Status[] = ["assigned", "in_progress", "resolved"];

export async function listIssues(f: IssueFilter = {}): Promise<Issue[]> {
  await escalateOverdue();
  const wantReview = f.needs_review === true || f.needs_review === "1" || f.needs_review === "true";
  const q = f.q?.trim() || "";
  const qClassic = q ? toClassicUzbekLatin(q) : "";

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const conds = [client`true`];
        if (f.agency) conds.push(client`i.category = ${f.agency} and i.status in ${client(AGENCY_QUEUE_STATUSES)}`);
        if (f.status === "open") conds.push(client`i.status in ${client(OPEN_STATUSES)}`);
        else if (f.status === "overdue") conds.push(client`i.status in ${client(OPEN_STATUSES)} and i.due_at < now()`);
        else if (f.status && f.status !== "all") conds.push(client`i.status = ${f.status}`);
        if (f.category) conds.push(client`i.category = ${f.category}`);
        if (f.district) conds.push(client`i.district = ${f.district}`);
        if (wantReview) conds.push(client`i.needs_review = true`);
        if (f.channel) conds.push(client`i.channel = ${f.channel}`);
        if (q) {
          const like = `%${q}%`;
          const classicLike = `%${qClassic}%`;
          const numericId = Number(q.replace(/^#/, ""));
          const textMatch =
            qClassic !== q
              ? client`(i.title_ru ilike ${like} or i.title_uz ilike ${like} or i.title_uz ilike ${classicLike} or i.summary ilike ${like} or i.summary ilike ${classicLike} or exists (select 1 from reports r where r.issue_id = i.id and (r.code ilike ${like} or r.address ilike ${like} or r.address ilike ${classicLike})))`
              : client`(i.title_ru ilike ${like} or i.title_uz ilike ${like} or i.summary ilike ${like} or exists (select 1 from reports r where r.issue_id = i.id and (r.code ilike ${like} or r.address ilike ${like})))`;
          if (Number.isInteger(numericId) && numericId > 0) {
            conds.push(client`(i.id = ${numericId} or ${textMatch})`);
          } else {
            conds.push(textMatch);
          }
        }
        const where = conds.reduce((a, b) => client`${a} and ${b}`);
        const order =
          f.sort === "new"
            ? client`i.created_at desc`
            : f.sort === "reports"
              ? client`i.report_count desc, i.created_at desc`
              : client`case when i.status in ('resolved','rejected') then 1 else 0 end,
                  case i.priority when 'urgent' then 0 when 'high' then 1 else 2 end,
                  i.due_at asc`;
        const rows = await client<Issue[]>`select i.* from issues i where ${where} order by ${order} limit 200`;
        return rows.map(normalizePgIssue);
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const nowMs = Date.now();
  const qLower = q.toLowerCase();
  const qClassicLower = qClassic.toLowerCase();
  const qNum = Number(q.replace(/^#/, ""));
  const matchesQ = (value: string | null | undefined) => {
    if (!value) return false;
    const rawLower = value.toLowerCase();
    if (rawLower.includes(qLower) || rawLower.includes(qClassicLower)) return true;
    const normLower = toClassicUzbekLatin(value).toLowerCase();
    return normLower.includes(qClassicLower);
  };
  const matchingIssueIds = qLower
    ? new Set(
        state.reports
          .filter((r) => matchesQ(r.code) || matchesQ(r.address))
          .map((r) => r.issue_id),
      )
    : null;

  const filtered = state.issues.filter((i) => {
    if (f.agency && (i.category !== f.agency || !AGENCY_QUEUE_STATUSES.includes(i.status))) return false;
    if (f.status === "open" && !OPEN_STATUSES.includes(i.status)) return false;
    else if (f.status === "overdue" && !(OPEN_STATUSES.includes(i.status) && new Date(i.due_at).getTime() < nowMs))
      return false;
    else if (f.status && f.status !== "all" && f.status !== "open" && f.status !== "overdue" && i.status !== f.status)
      return false;

    if (f.category && i.category !== f.category) return false;
    if (f.district && i.district !== f.district) return false;
    if (wantReview && !i.needs_review) return false;
    if (f.channel && i.channel !== f.channel) return false;

    if (qLower) {
      const hit =
        (Number.isInteger(qNum) && qNum > 0 && i.id === qNum) ||
        matchesQ(i.title_ru) ||
        matchesQ(i.title_uz) ||
        matchesQ(i.summary) ||
        (matchingIssueIds?.has(i.id) ?? false);
      if (!hit) return false;
    }
    return true;
  });

  const prioRank = { urgent: 0, high: 1, normal: 2 } as const;
  filtered.sort((a, b) => {
    if (f.sort === "new") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (f.sort === "reports") {
      return b.report_count - a.report_count || new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    const aClosed = a.status === "resolved" || a.status === "rejected" ? 1 : 0;
    const bClosed = b.status === "resolved" || b.status === "rejected" ? 1 : 0;
    if (aClosed !== bClosed) return aClosed - bClosed;
    if (prioRank[a.priority] !== prioRank[b.priority]) return prioRank[a.priority] - prioRank[b.priority];
    return new Date(a.due_at).getTime() - new Date(b.due_at).getTime();
  });

  return filtered.slice(0, 200).map(toIssue);
}

export async function getIssue(id: number) {
  await escalateOverdue();

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [issue] = await client<Issue[]>`select * from issues where id = ${id}`;
        if (!issue) return null;
        const reports = await client<Report[]>`select * from reports where issue_id = ${id} order by created_at asc`;
        const events = await client<Event[]>`
          select * from events where issue_id = ${id} order by created_at asc, id asc`;
        return { issue: normalizePgIssue(issue), reports: reports.map(normalizePgReport), events };
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const issue = state.issues.find((i) => i.id === id);
  if (!issue) return null;
  const reports = state.reports
    .filter((r) => r.issue_id === id)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map(toReport);
  const events = state.events
    .filter((e) => e.issue_id === id)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime() || a.id - b.id)
    .map(toEvent);
  return { issue: toIssue(issue), reports, events };
}

export async function setStatus(
  id: number,
  status: Status,
  note: string | null,
  afterPhoto: string | null = null,
  actor = "operator",
): Promise<{ ok: true } | { ok: false; error: "not_found" | "invalid_transition" | "photo_required" | "invalid_photo" }> {
  let finalPhotoUrl: string | null = null;
  let finalMediaId: string | null = null;

  if (status === "resolved") {
    if (!afterPhoto) return { ok: false, error: "photo_required" };
    if (afterPhoto.startsWith("data:image/")) {
      try {
        const saved = await saveMedia(afterPhoto);
        finalPhotoUrl = saved.url;
        finalMediaId = saved.id;
      } catch (err) {
        if (err instanceof MediaValidationError) return { ok: false, error: "invalid_photo" };
        throw err;
      }
    } else if (afterPhoto.startsWith("/api/media/")) {
      finalPhotoUrl = afterPhoto;
      finalMediaId = afterPhoto.replace("/api/media/", "");
    } else {
      return { ok: false, error: "invalid_photo" };
    }
  }

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const res = await client.begin(async (tx) => {
          const [cur] = await tx<Issue[]>`select * from issues where id = ${id} for update`;
          if (!cur) return { ok: false as const, error: "not_found" as const };
          if (!canTransition(cur.status, status)) return { ok: false as const, error: "invalid_transition" as const };

          const closing = status === "resolved" || status === "rejected";
          const [updated] = await tx<Issue[]>`
            update issues set
              status = ${status},
              updated_at = now(),
              resolved_at = ${closing ? tx`now()` : null},
              after_photo = ${status === "resolved" ? finalPhotoUrl : tx`after_photo`},
              after_media_id = ${status === "resolved" ? finalMediaId : tx`after_media_id`}
            where id = ${id}
            returning *`;

          const finalNote =
            note ??
            (status === "assigned"
              ? `Передано: ${CATEGORIES[cur.category as Category]?.agency.ru ?? cur.category}`
              : null);
          const [ev] = await tx<Event[]>`
            insert into events (issue_id, status, note, actor)
            values (${id}, ${status}, ${finalNote}, ${actor})
            returning *`;

          return { ok: true as const, issue: normalizePgIssue(updated), event: ev };
        });

        if (res.ok) {
          mirrorUpsertIssue(toStoredIssue(res.issue));
          if (res.event) mirrorAppendEvents([toStoredEvent(res.event)]);
          return { ok: true };
        }
        return res;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  return jsonSetStatus(id, status, note, finalPhotoUrl, finalMediaId, actor);
}

export async function reassignIssue(
  id: number,
  patch: { category?: Category; priority?: Priority; district?: string; note?: string | null },
  actor = "dispatcher",
): Promise<{ ok: true; issue: Issue } | { ok: false; error: "not_found" | "invalid_input" }> {
  if (patch.category && !CATEGORY_IDS.includes(patch.category)) {
    return { ok: false, error: "invalid_input" };
  }
  if (patch.priority && !(["urgent", "high", "normal"] as Priority[]).includes(patch.priority)) {
    return { ok: false, error: "invalid_input" };
  }
  if (patch.district && !DISTRICTS.some((d) => d.id === patch.district)) {
    return { ok: false, error: "invalid_input" };
  }

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const res = await client.begin(async (tx) => {
          const [cur] = await tx<Issue[]>`select * from issues where id = ${id} for update`;
          if (!cur) return { ok: false as const, error: "not_found" as const };

          const nextCat = (patch.category ?? cur.category) as Category;
          const nextPrio = (patch.priority ?? cur.priority) as Priority;
          const nextDist = patch.district ?? cur.district;
          const changes: string[] = [];
          if (nextCat !== cur.category) changes.push(`категория: ${nextCat}`);
          if (nextPrio !== cur.priority) changes.push(`приоритет: ${nextPrio}`);
          if (nextDist !== cur.district) changes.push(`район: ${nextDist}`);

          let nextDue = cur.due_at;
          if (OPEN_STATUSES.includes(cur.status) && (patch.category || patch.priority)) {
            nextDue = new Date(cur.created_at.getTime() + slaHours(nextCat, nextPrio) * 3_600_000);
          }

          const [updated] = await tx<Issue[]>`
            update issues set
              category = ${nextCat},
              priority = ${nextPrio},
              district = ${nextDist},
              due_at = ${nextDue},
              needs_review = false,
              updated_at = now()
            where id = ${id}
            returning *`;

          const extra = patch.note?.trim() ? `: ${patch.note.trim()}` : "";
          const note =
            changes.length > 0
              ? `Диспетчер проверил и уточнил карточку (${changes.join(", ")})${extra}`
              : `Диспетчер подтвердил классификацию ИИ${extra}`;

          const [ev] = await tx<Event[]>`
            insert into events (issue_id, status, note, actor)
            values (${id}, null, ${note}, ${actor})
            returning *`;

          return { ok: true as const, issue: normalizePgIssue(updated), event: ev };
        });

        if (res.ok) {
          mirrorUpsertIssue(toStoredIssue(res.issue));
          if (res.event) mirrorAppendEvents([toStoredEvent(res.event)]);
          return { ok: true, issue: res.issue };
        }
        return res;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const res = jsonReassignIssue(id, patch, actor);
  if (!res.ok) return res;
  return { ok: true, issue: toIssue(res.issue) };
}

export async function categoryStats() {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        return await client<{ category: string; total: number; open: number; reports: number; last7: number; prev7: number }[]>`
          select category,
            count(*)::int as total,
            count(*) filter (where status in ${client(OPEN_STATUSES)})::int as open,
            sum(report_count)::int as reports,
            count(*) filter (where created_at > now() - interval '7 days')::int as last7,
            count(*) filter (where created_at between now() - interval '14 days' and now() - interval '7 days')::int as prev7
          from issues group by category order by reports desc`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const nowMs = Date.now();
  const d7 = nowMs - 7 * 86_400_000;
  const d14 = nowMs - 14 * 86_400_000;
  const map = new Map<string, { category: string; total: number; open: number; reports: number; last7: number; prev7: number }>();

  for (const i of state.issues) {
    let row = map.get(i.category);
    if (!row) {
      row = { category: i.category, total: 0, open: 0, reports: 0, last7: 0, prev7: 0 };
      map.set(i.category, row);
    }
    row.total += 1;
    if (OPEN_STATUSES.includes(i.status)) row.open += 1;
    row.reports += i.report_count;
    const t = new Date(i.created_at).getTime();
    if (t > d7) row.last7 += 1;
    else if (t >= d14) row.prev7 += 1;
  }

  return Array.from(map.values()).sort((a, b) => b.reports - a.reports);
}

export async function dailyVolume(days = 30) {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        return await client<{ day: string; reports: number; resolved: number }[]>`
          with d as (select generate_series(current_date - ${days - 1}::int, current_date, '1 day')::date as day)
          select to_char(d.day, 'DD.MM') as day,
            (select count(*)::int from reports r where r.created_at::date = d.day) as reports,
            (select count(*)::int from issues i where i.resolved_at::date = d.day and i.status = 'resolved') as resolved
          from d order by d.day`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const out: { day: string; reports: number; resolved: number }[] = [];
  const repByDay = new Map<string, number>();
  const resByDay = new Map<string, number>();

  for (const r of state.reports) {
    const k = r.created_at.slice(0, 10);
    repByDay.set(k, (repByDay.get(k) ?? 0) + 1);
  }
  for (const i of state.issues) {
    if (i.status === "resolved" && i.resolved_at) {
      const k = i.resolved_at.slice(0, 10);
      resByDay.set(k, (resByDay.get(k) ?? 0) + 1);
    }
  }

  const today = new Date();
  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - offset));
    const isoKey = d.toISOString().slice(0, 10);
    const label = `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    out.push({
      day: label,
      reports: repByDay.get(isoKey) ?? 0,
      resolved: resByDay.get(isoKey) ?? 0,
    });
  }
  return out;
}

export async function recentReports(limit = 8) {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        return await client<(Report & { category: string; title_ru: string; title_uz: string; district: string })[]>`
          select r.*, i.category, i.title_ru, i.title_uz, i.district
          from reports r join issues i on i.id = r.issue_id
          order by r.created_at desc limit ${limit}`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const issueMap = new Map(state.issues.map((i) => [i.id, i]));
  return [...state.reports]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit)
    .map((r) => {
      const issue = issueMap.get(r.issue_id);
      return {
        ...toReport(r),
        category: issue?.category ?? "other",
        title_ru: issue?.title_ru ?? "",
        title_uz: issue?.title_uz ?? "",
        district: issue?.district ?? "fargona-sh",
      };
    });
}

export async function agencyDiscipline() {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        return await client<{ category: string; closed: number; ontime: number; open_late: number; avg_hours: number | null }[]>`
          select category,
            count(*) filter (where status = 'resolved')::int as closed,
            count(*) filter (where status = 'resolved' and resolved_at <= due_at)::int as ontime,
            count(*) filter (where status in ${client(OPEN_STATUSES)} and due_at < now())::int as open_late,
            avg(extract(epoch from (resolved_at - created_at)) / 3600) filter (where status = 'resolved')::float as avg_hours
          from issues group by category`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const nowMs = Date.now();
  const map = new Map<
    string,
    { category: string; closed: number; ontime: number; open_late: number; hoursSum: number; hoursCount: number }
  >();

  for (const i of state.issues) {
    let row = map.get(i.category);
    if (!row) {
      row = { category: i.category, closed: 0, ontime: 0, open_late: 0, hoursSum: 0, hoursCount: 0 };
      map.set(i.category, row);
    }
    if (i.status === "resolved") {
      row.closed += 1;
      if (i.resolved_at) {
        const resMs = new Date(i.resolved_at).getTime();
        if (resMs <= new Date(i.due_at).getTime()) row.ontime += 1;
        const hrs = (resMs - new Date(i.created_at).getTime()) / 3_600_000;
        if (Number.isFinite(hrs) && hrs >= 0) {
          row.hoursSum += hrs;
          row.hoursCount += 1;
        }
      }
    } else if (OPEN_STATUSES.includes(i.status) && new Date(i.due_at).getTime() < nowMs) {
      row.open_late += 1;
    }
  }

  return Array.from(map.values()).map((r) => ({
    category: r.category,
    closed: r.closed,
    ontime: r.ontime,
    open_late: r.open_late,
    avg_hours: r.hoursCount > 0 ? r.hoursSum / r.hoursCount : null,
  }));
}

export async function liveFeed(limit = 8): Promise<FeedItem[]> {
  await escalateOverdue();

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        return await client<FeedItem[]>`
          select e.id, e.issue_id, e.created_at, i.title_uz, i.title_ru, i.district, i.category,
            case
              when e.status = 'resolved' then 'resolved'
              when e.status = 'new' then 'new'
              when e.note like 'Срок сорван%' then 'escalated'
              else 'support'
            end as kind
          from events e join issues i on i.id = e.issue_id
          where e.created_at <= now()
            and (e.status in ('new', 'resolved') or e.note like 'Срок сорван%' or e.note like 'Ещё один житель%')
          order by e.created_at desc limit ${limit}`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const nowMs = Date.now();
  const issueMap = new Map(state.issues.map((i) => [i.id, i]));
  const items: FeedItem[] = [];

  for (const e of state.events) {
    const t = new Date(e.created_at).getTime();
    if (t > nowMs) continue;
    let kind: FeedItem["kind"] | null = null;
    if (e.status === "resolved") kind = "resolved";
    else if (e.status === "new") kind = "new";
    else if (e.note?.startsWith("Срок сорван")) kind = "escalated";
    else if (e.note?.startsWith("Ещё один житель")) kind = "support";
    if (!kind) continue;
    const issue = issueMap.get(e.issue_id);
    if (!issue) continue;
    items.push({
      id: e.id,
      issue_id: e.issue_id,
      kind,
      created_at: new Date(e.created_at),
      title_uz: issue.title_uz,
      title_ru: issue.title_ru,
      district: issue.district,
      category: issue.category,
    });
  }

  items.sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
  return items.slice(0, limit);
}

export async function resetDemoData(nowMs: number = Date.now()): Promise<{
  issues: number;
  reports: number;
  events: number;
  outbox: number;
}> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const ds = await client.begin(async (tx) => {
          await tx`truncate table escalation_outbox, events, reports, issues, digest_cache restart identity cascade`;
          return seedDemo(tx, nowMs);
        });
        mirrorReplaceAll({
          issues: ds.issues,
          reports: ds.reports,
          events: ds.events,
          outbox: ds.outbox,
        });
        return {
          issues: ds.issues.length,
          reports: ds.reports.length,
          events: ds.events.length,
          outbox: ds.outbox.length,
        };
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const fresh = resetMirrorDemo(nowMs);
  return {
    issues: fresh.issues.length,
    reports: fresh.reports.length,
    events: fresh.events.length,
    outbox: fresh.outbox.length,
  };
}

export async function setIssueVerification(
  id: number,
  verdict: "verified" | "suspicious" | "unverified",
  note: string | null,
  flagNeedsReview: boolean,
): Promise<void> {
  const eventNote =
    verdict === "verified"
      ? `ИИ-проверка фото «до/после»: подтверждено${note ? ` — ${note}` : ""}`
      : verdict === "suspicious"
        ? `ИИ-проверка фото «до/после»: требуется проверка${note ? ` — ${note}` : ""}`
        : `Автопроверка фото пропущена${note ? ` (${note})` : ""}`;

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const res = await client.begin(async (tx) => {
          const [updated] = await tx<Issue[]>`
            update issues
            set verification_status = ${verdict},
                verification_note = ${note},
                needs_review = ${flagNeedsReview ? true : tx`needs_review`},
                updated_at = now()
            where id = ${id}
            returning *`;
          if (!updated) return null;
          const [ev] = await tx<Event[]>`
            insert into events (issue_id, note, actor)
            values (${id}, ${eventNote}, 'ai')
            returning *`;
          return { issue: normalizePgIssue(updated), event: ev };
        });
        if (res) {
          mirrorUpsertIssue(toStoredIssue(res.issue));
          if (res.event) mirrorAppendEvents([toStoredEvent(res.event)]);
          return;
        }
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  jsonSetVerification(id, verdict, note, flagNeedsReview);
}

export async function listIssuesForIntelligence(): Promise<Issue[]> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const rows = await client<Issue[]>`select * from issues order by created_at desc limit 1000`;
        return rows.map(normalizePgIssue);
      } catch (err) {
        markPgFailed(err);
      }
    }
  }
  return readMirror().issues.map(toIssue);
}
