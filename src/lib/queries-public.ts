export { mapIssues, totals, districtStats, getIssue } from "./queries";
import { sql, ready } from "./db";

export async function sql_topIssue() {
  await ready();
  const [r] = await sql<{ id: number }[]>`
    select id from issues where status in ('new','assigned','in_progress') order by report_count desc limit 1`;
  return r?.id ?? null;
}
