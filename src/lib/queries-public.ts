export { mapIssues, totals, districtStats, getIssue } from "./queries";
import { sql, ready } from "./db";

export async function sql_topIssue() {
  await ready();
  const [r] = await sql<{ id: number }[]>`
    select i.id from issues i
    where i.status in ('new','assigned','in_progress')
    order by (select count(distinct r.text) from reports r where r.issue_id = i.id) >= 3 desc, i.report_count desc
    limit 1`;
  return r?.id ?? null;
}
