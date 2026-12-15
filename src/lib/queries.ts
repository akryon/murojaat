import { sql, ready, trackingCode } from "./db";
import { analyzeReport, findDuplicate, type Analysis, type Candidate } from "./ai";
import { CATEGORIES, placeLabel, nearestDistrict, slaHours, type Category, type Priority, type Status, OPEN_STATUSES } from "./domain";
import { AGENCY_STATUSES } from "./roles";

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
  escalated_at: Date | null;
};

export type Report = {
  id: number;
  code: string;
  issue_id: number;
  text: string;
  lang: string;
  photo: string | null;
  lat: number;
  lng: number;
  address: string | null;
  contact: string | null;
  ai_source: string;
  ai_confidence: number | null;
  rating: number | null;
  rating_comment: string | null;
  created_at: Date;
  is_demo: boolean;
};

export type Event = { id: number; issue_id: number; status: Status | null; note: string | null; actor: string; created_at: Date };

const DIST = (lat: number, lng: number) => sql`
  6371000 * 2 * asin(sqrt(
    power(sin(radians(lat - ${lat}) / 2), 2) +
    cos(radians(${lat})) * cos(radians(lat)) * power(sin(radians(lng - ${lng}) / 2), 2)
  ))`;

// Overdue issues are escalated to the regional hokimiyat automatically, once.
// Runs at most once a minute per server instance, piggybacking on reads.
let lastEscalation = 0;
export async function escalateOverdue() {
  if (Date.now() - lastEscalation < 60_000) return;
  lastEscalation = Date.now();
  await sql`
    with e as (
      update issues set escalated_at = due_at
      where status in ${sql(OPEN_STATUSES)} and due_at < now() and escalated_at is null
      returning id, due_at
    )
    insert into events (issue_id, note, actor, created_at)
    select id, 'Срок сорван — проблема автоматически передана в хокимият области', 'system', due_at from e`;
}

export async function supportIssue(id: number) {
  await ready();
  const [row] = await sql<{ report_count: number; supporters: number; priority: Priority; category: string; created_at: Date; status: string }[]>`
    update issues set supporters = supporters + 1, updated_at = now()
    where id = ${id} and status in ${sql(OPEN_STATUSES)}
    returning report_count, supporters, priority, category, created_at, status`;
  if (!row) return null;
  const weight = row.report_count + row.supporters;
  await sql`insert into events (issue_id, note, actor) values (${id},
    ${`Ещё один житель подтвердил проблему (всего ${weight})`}, 'citizen')`;
  if (row.priority === "normal" && weight >= 5) {
    const due = new Date(row.created_at.getTime() + slaHours(row.category as never, "high") * 3600_000);
    await sql`update issues set priority = 'high', due_at = least(due_at, ${due}) where id = ${id}`;
    await sql`insert into events (issue_id, note, actor) values (${id},
      ${`Приоритет повышен до «высокий»: проблему подтвердили ${weight} жителей`}, 'ai')`;
  }
  return weight;
}

export async function createReport(input: {
  text: string;
  lang: string;
  lat: number;
  lng: number;
  photo?: string | null;
  address?: string | null;
  contact?: string | null;
}): Promise<{ code: string; issueId: number; analysis: Analysis; merged: boolean; reportCount: number }> {
  await ready();
  const place = placeLabel(nearestDistrict(input.lat, input.lng), "ru");
  const analysis = await analyzeReport({ text: input.text, photo: input.photo, address: input.address, place });

  const candidates = (await sql<Candidate[]>`
    select id, category, title_ru, summary, ${DIST(input.lat, input.lng)} as distance_m
    from issues
    where status in ${sql(OPEN_STATUSES)}
      and abs(lat - ${input.lat}) < 0.01 and abs(lng - ${input.lng}) < 0.013
    order by distance_m asc
    limit 6`).filter((c) => c.distance_m < 600);

  const dupId = await findDuplicate(input.text, analysis, candidates);
  const code = trackingCode();
  const now = new Date();

  return sql.begin(async (tx) => {
    let issueId: number;
    let reportCount = 1;
    if (dupId) {
      const [row] = await tx<{ id: number; report_count: number; priority: Priority; category: string; created_at: Date }[]>`
        update issues set report_count = report_count + 1, updated_at = now()
        where id = ${dupId} returning id, report_count, priority, category, created_at`;
      issueId = row.id;
      reportCount = row.report_count;
      // Many people reporting the same thing raises priority automatically.
      const rank = { normal: 0, high: 1, urgent: 2 } as const;
      let next: Priority = rank[analysis.priority] > rank[row.priority] ? analysis.priority : row.priority;
      if (next === "normal" && reportCount >= 5) next = "high";
      if (next !== row.priority) {
        const due = new Date(row.created_at.getTime() + slaHours(row.category as never, next) * 3600_000);
        await tx`update issues set priority = ${next}, due_at = least(due_at, ${due}) where id = ${issueId}`;
        await tx`insert into events (issue_id, note, actor) values (${issueId},
          ${`Приоритет повышен до «${next === "urgent" ? "срочно" : "высокий"}»: ${reportCount} обращений по одной проблеме`}, 'ai')`;
      } else {
        await tx`insert into events (issue_id, note, actor) values (${issueId},
          ${`Новое обращение объединено с этой проблемой (всего ${reportCount})`}, 'ai')`;
      }
    } else {
      const due = new Date(now.getTime() + slaHours(analysis.category, analysis.priority) * 3600_000);
      const [row] = await tx<{ id: number }[]>`
        insert into issues (category, district, lat, lng, title_uz, title_ru, summary, priority, status, due_at)
        values (${analysis.category}, ${nearestDistrict(input.lat, input.lng)}, ${input.lat}, ${input.lng},
          ${analysis.title_uz}, ${analysis.title_ru}, ${analysis.summary}, ${analysis.priority}, 'new', ${due})
        returning id`;
      issueId = row.id;
      await tx`insert into events (issue_id, status, note, actor) values (${issueId}, 'new',
        ${`ИИ определил категорию и исполнителя. ${analysis.reason}`}, 'ai')`;
    }
    await tx`
      insert into reports (code, issue_id, text, lang, photo, lat, lng, address, contact, ai_source, ai_confidence)
      values (${code}, ${issueId}, ${input.text}, ${input.lang}, ${input.photo ?? null}, ${input.lat}, ${input.lng},
        ${input.address ?? null}, ${input.contact ?? null}, ${analysis.source}, ${analysis.confidence})`;
    return { code, issueId, analysis, merged: Boolean(dupId), reportCount };
  });
}

export async function getByCode(code: string) {
  await ready();
  await escalateOverdue();
  const [report] = await sql<Report[]>`select * from reports where code = ${code.trim().toUpperCase()}`;
  if (!report) return null;
  const [issue] = await sql<Issue[]>`select * from issues where id = ${report.issue_id}`;
  const events = await sql<Event[]>`select * from events where issue_id = ${issue.id} order by created_at asc, id asc`;
  return { report, issue, events };
}

export async function rateReport(code: string, rating: number, comment: string | null) {
  await ready();
  const [r] = await sql<{ issue_id: number }[]>`
    update reports set rating = ${rating}, rating_comment = ${comment}
    where code = ${code} returning issue_id`;
  if (r) {
    await sql`insert into events (issue_id, note, actor) values (${r.issue_id},
      ${`Заявитель оценил решение: ${rating}/5${comment ? ` — «${comment}»` : ""}`}, 'citizen')`;
    if (rating <= 2) {
      await sql`update issues set status = 'in_progress', resolved_at = null, updated_at = now()
        where id = ${r.issue_id} and status = 'resolved'`;
      await sql`insert into events (issue_id, status, note, actor) values (${r.issue_id}, 'in_progress',
        'Заявитель не подтвердил решение — проблема переоткрыта', 'system')`;
    }
  }
}

// ---------- public stats ----------

export async function mapIssues() {
  await ready();
  return sql<Pick<Issue, "id" | "category" | "district" | "lat" | "lng" | "title_uz" | "title_ru" | "status" | "priority" | "report_count" | "created_at" | "due_at" | "supporters">[]>`
    select id, category, district, lat, lng, title_uz, title_ru, status, priority, report_count, created_at, due_at, supporters
    from issues order by created_at desc`;
}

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

export async function districtStats() {
  await ready();
  return sql<DistrictRow[]>`
    select i.district,
      count(*)::int as total,
      count(*) filter (where status in ${sql(OPEN_STATUSES)})::int as open,
      count(*) filter (where status = 'resolved')::int as resolved,
      count(*) filter (where status in ${sql(OPEN_STATUSES)} and due_at < now())::int as overdue,
      sum(report_count)::int as reports,
      avg(extract(epoch from (resolved_at - created_at)) / 3600) filter (where status = 'resolved')::float as avg_hours,
      (select avg(rating)::float from reports r join issues j on j.id = r.issue_id where j.district = i.district and r.rating is not null) as avg_rating
    from issues i group by i.district`;
}

// With an agency given, counts only the problems handed over to that agency.
export async function totals(agency?: Category) {
  await ready();
  const mine = agency ? sql`category = ${agency} and status in ${sql(AGENCY_STATUSES)}` : sql`true`;
  const [t] = await sql<{ issues: number; reports: number; resolved: number; open: number; overdue: number; merged: number; avg_hours: number | null; avg_rating: number | null; demo: number }[]>`
    select
      (select count(*)::int from issues where ${mine}) as issues,
      (select count(*)::int from reports r join issues i on i.id = r.issue_id where ${mine}) as reports,
      (select count(*)::int from issues where ${mine} and status = 'resolved') as resolved,
      (select count(*)::int from issues where ${mine} and status in ${sql(OPEN_STATUSES)}) as open,
      (select count(*)::int from issues where ${mine} and status in ${sql(OPEN_STATUSES)} and due_at < now()) as overdue,
      (select (count(*) - count(distinct issue_id))::int from reports r join issues i on i.id = r.issue_id where ${mine}) as merged,
      (select avg(extract(epoch from (resolved_at - created_at)) / 3600)::float from issues where ${mine} and status = 'resolved') as avg_hours,
      (select avg(rating)::float from reports r join issues i on i.id = r.issue_id where ${mine} and rating is not null) as avg_rating,
      (select count(*)::int from issues where ${mine} and is_demo) as demo`;
  return t;
}

// ---------- agency dashboard ----------

export async function listIssues(f: { status?: string; category?: string; district?: string; sort?: string; agency?: Category }) {
  await ready();
  await escalateOverdue();
  const conds = [sql`true`];
  // An agency sees only what the hokimiyat has handed over to it.
  if (f.agency) conds.push(sql`category = ${f.agency} and status in ${sql(AGENCY_STATUSES)}`);
  if (f.status === "open") conds.push(sql`status in ${sql(OPEN_STATUSES)}`);
  else if (f.status === "overdue") conds.push(sql`status in ${sql(OPEN_STATUSES)} and due_at < now()`);
  else if (f.status) conds.push(sql`status = ${f.status}`);
  if (f.category) conds.push(sql`category = ${f.category}`);
  if (f.district) conds.push(sql`district = ${f.district}`);
  const where = conds.reduce((a, b) => sql`${a} and ${b}`);
  const order =
    f.sort === "new" ? sql`created_at desc` :
    f.sort === "reports" ? sql`report_count desc, created_at desc` :
    sql`case when status in ('resolved','rejected') then 1 else 0 end,
        case priority when 'urgent' then 0 when 'high' then 1 else 2 end,
        due_at asc`;
  return sql<Issue[]>`select * from issues where ${where} order by ${order} limit 200`;
}

export async function getIssue(id: number) {
  await ready();
  await escalateOverdue();
  const [issue] = await sql<Issue[]>`select * from issues where id = ${id}`;
  if (!issue) return null;
  const reports = await sql<Report[]>`select * from reports where issue_id = ${id} order by created_at asc`;
  const events = await sql<Event[]>`select * from events where issue_id = ${id} order by created_at asc, id asc`;
  return { issue, reports, events };
}

export async function setStatus(id: number, status: Status, note: string | null, afterPhoto: string | null = null, actor = "operator") {
  await ready();
  const closing = status === "resolved" || status === "rejected";
  await sql`update issues set status = ${status}, updated_at = now(),
    resolved_at = ${closing ? sql`now()` : null},
    after_photo = ${status === "resolved" ? afterPhoto : sql`after_photo`}
    where id = ${id}`;
  await sql`insert into events (issue_id, status, note, actor) values (${id}, ${status}, ${note}, ${actor})`;
}

// The hokimiyat hands a problem to an agency. It may pick another agency than
// the one the AI chose; the problem's category then follows the choice.
export async function assignIssue(id: number, category: Category, comment: string | null) {
  await ready();
  await sql`update issues set status = 'assigned', category = ${category}, updated_at = now(), resolved_at = null where id = ${id}`;
  await sql`insert into events (issue_id, status, note, actor) values (${id}, 'assigned', ${`Передано: ${CATEGORIES[category].agency.ru}`}, 'hokimiyat')`;
  if (comment) await sql`insert into events (issue_id, note, actor) values (${id}, ${comment}, 'hokimiyat')`;
}

export async function categoryStats() {
  await ready();
  return sql<{ category: string; total: number; open: number; reports: number; last7: number; prev7: number }[]>`
    select category,
      count(*)::int as total,
      count(*) filter (where status in ${sql(OPEN_STATUSES)})::int as open,
      sum(report_count)::int as reports,
      count(*) filter (where created_at > now() - interval '7 days')::int as last7,
      count(*) filter (where created_at between now() - interval '14 days' and now() - interval '7 days')::int as prev7
    from issues group by category order by reports desc`;
}

export async function dailyVolume(days = 30) {
  await ready();
  return sql<{ day: string; reports: number; resolved: number }[]>`
    with d as (select generate_series(current_date - ${days - 1}::int, current_date, '1 day')::date as day)
    select to_char(d.day, 'DD.MM') as day,
      (select count(*)::int from reports r where r.created_at::date = d.day) as reports,
      (select count(*)::int from issues i where i.resolved_at::date = d.day and i.status = 'resolved') as resolved
    from d order by d.day`;
}

export async function recentReports(limit = 8) {
  await ready();
  return sql<(Report & { category: string; title_ru: string; title_uz: string; district: string })[]>`
    select r.*, i.category, i.title_ru, i.title_uz, i.district
    from reports r join issues i on i.id = r.issue_id
    order by r.created_at desc limit ${limit}`;
}

export async function agencyDiscipline() {
  await ready();
  return sql<{ category: string; closed: number; ontime: number; open_late: number; avg_hours: number | null }[]>`
    select category,
      count(*) filter (where status = 'resolved')::int as closed,
      count(*) filter (where status = 'resolved' and resolved_at <= due_at)::int as ontime,
      count(*) filter (where status in ${sql(OPEN_STATUSES)} and due_at < now())::int as open_late,
      avg(extract(epoch from (resolved_at - created_at)) / 3600) filter (where status = 'resolved')::float as avg_hours
    from issues group by category`;
}

export type FeedItem = { id: number; issue_id: number; kind: "new" | "resolved" | "escalated" | "support"; created_at: Date; title_uz: string; title_ru: string; district: string; category: string };

export async function liveFeed(limit = 8) {
  await ready();
  await escalateOverdue();
  return sql<FeedItem[]>`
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
}
