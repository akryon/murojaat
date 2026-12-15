export { mapIssues, totals, districtStats, getIssue } from "./queries";
import { getSql, markPgFailed, ready } from "./db";
import { OPEN_STATUSES, type Status } from "./domain";
import { readMirror } from "./json-store";

export async function sql_topIssue(): Promise<number | null> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [r] = await client<{ id: number }[]>`
          select i.id from issues i
          where i.status in ('new','assigned','in_progress')
          order by (select count(distinct r.text) from reports r where r.issue_id = i.id) >= 3 desc, i.report_count desc
          limit 1`;
        return r?.id ?? null;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const distinctTexts = new Map<number, Set<string>>();
  for (const r of state.reports) {
    let s = distinctTexts.get(r.issue_id);
    if (!s) {
      s = new Set();
      distinctTexts.set(r.issue_id, s);
    }
    s.add(r.text);
  }

  const openIssues = state.issues.filter((i) => OPEN_STATUSES.includes(i.status));
  if (openIssues.length === 0) return null;
  openIssues.sort((a, b) => {
    const aRich = (distinctTexts.get(a.id)?.size ?? 0) >= 3 ? 1 : 0;
    const bRich = (distinctTexts.get(b.id)?.size ?? 0) >= 3 ? 1 : 0;
    if (bRich !== aRich) return bRich - aRich;
    return b.report_count - a.report_count;
  });
  return openIssues[0].id;
}

export type SampleCode = {
  code: string;
  status: Status;
  title_uz: string;
  title_ru: string;
};

export async function sampleCodes(): Promise<SampleCode[]> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const rows = await client<SampleCode[]>`
          (select r.code, i.status, i.title_uz, i.title_ru
           from reports r join issues i on i.id = r.issue_id
           where i.status = 'in_progress'
           order by i.report_count desc, r.id asc limit 1)
          union all
          (select r.code, i.status, i.title_uz, i.title_ru
           from reports r join issues i on i.id = r.issue_id
           where i.status = 'resolved'
           order by r.rating is null desc, i.report_count desc, r.id asc limit 1)`;
        if (rows.length > 0) return rows;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  const issueMap = new Map(state.issues.map((i) => [i.id, i]));
  const pickFor = (status: Status): SampleCode | null => {
    const candidates = state.reports
      .map((r) => ({ r, i: issueMap.get(r.issue_id) }))
      .filter((x): x is { r: (typeof state.reports)[number]; i: (typeof state.issues)[number] } =>
        Boolean(x.i && x.i.status === status),
      )
      .sort((a, b) => {
        if (status === "resolved") {
          const aUnrated = a.r.rating == null ? 1 : 0;
          const bUnrated = b.r.rating == null ? 1 : 0;
          if (bUnrated !== aUnrated) return bUnrated - aUnrated;
        }
        return b.i.report_count - a.i.report_count || a.r.id - b.r.id;
      });
    const best = candidates[0];
    if (!best) return null;
    return {
      code: best.r.code,
      status: best.i.status,
      title_uz: best.i.title_uz,
      title_ru: best.i.title_ru,
    };
  };

  return [pickFor("in_progress"), pickFor("resolved")].filter((x): x is SampleCode => x !== null);
}
