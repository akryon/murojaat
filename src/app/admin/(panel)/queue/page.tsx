import Link from "next/link";
import { Sparkles, Users, Wrench } from "lucide-react";
import { getRole } from "@/lib/auth";
import { roleName } from "@/lib/roles";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { fmtDuration } from "@/lib/i18n";
import { listIssues, totals } from "@/lib/queries";
import { dailyDigest } from "@/lib/digest";
import { CATEGORIES, CATEGORY_IDS, DISTRICTS, STATUSES, districtName, type Category } from "@/lib/domain";
import { tone, TONE_CLASS } from "@/lib/status";
import { sql } from "@/lib/db";
import { AutoSelect } from "@/components/admin/AutoSelect";

export const dynamic = "force-dynamic";
export const metadata = { title: "Navbat — Murojaat" };

type SP = { status?: string; category?: string; district?: string; sort?: string };

export default async function Queue({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const role = await getRole();
  const agency = role?.kind === "agency" ? role.category : undefined;
  const status = sp.status ?? "open";
  const lang = await getLang();
  const t = ta(lang);
  const [issues, tot, digest, [urgent]] = await Promise.all([
    listIssues({ ...sp, category: agency ? undefined : sp.category, agency, status: status === "all" ? undefined : status }),
    totals(agency),
    agency ? Promise.resolve(null) : dailyDigest(lang),
    agency
      ? sql<{ n: number }[]>`select count(*)::int as n from issues where priority = 'urgent' and category = ${agency} and status in ('assigned','in_progress')`
      : sql<{ n: number }[]>`select count(*)::int as n from issues where priority = 'urgent' and status in ('new','assigned','in_progress')`,
  ]);
  const mergedPct = tot.reports ? Math.round((tot.merged / tot.reports) * 100) : 0;

  const href = (patch: Partial<SP>) => {
    const q = new URLSearchParams();
    const next = { ...sp, status, ...patch };
    for (const [k, v] of Object.entries(next)) if (v) q.set(k, v);
    return `/admin/queue?${q}`;
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line sm:grid-cols-3">
          <Kpi label={t("k_open")} value={tot.open} />
          <Kpi label={t("k_overdue")} value={tot.overdue} tone="pom" href={href({ status: "overdue" })} />
          <Kpi label={t("k_urgent")} value={urgent.n} tone="pom" />
          <Kpi label={t("k_time")} value={tot.avg_hours ? fmtDuration(tot.avg_hours, lang) : "—"} />
          <Kpi label={t("k_rating")} value={tot.avg_rating ? `${tot.avg_rating.toFixed(1)} / 5` : "—"} />
          <Kpi label={t("k_merged")} value={tot.merged} tone="cobalt" sub={t("k_merged_sub", { p: mergedPct })} />
        </section>

        {role?.kind === "agency" || !digest ? (
          <section className="rounded-[20px] bg-ink p-6 text-white">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <Wrench className="h-4 w-4 text-[#7fe0e7]" /> {t("my_agency")}
            </h2>
            <p className="mt-3 font-display text-[20px] font-semibold leading-snug">{role ? roleName(role, lang) : ""}</p>
            <p className="mt-3 text-[14px] leading-snug text-white/75">{t("my_agency_d")}</p>
          </section>
        ) : (
        <section className="rounded-[20px] bg-ink p-6 text-white">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            <Sparkles className="h-4 w-4 text-[#7fe0e7]" /> {t("digest")}
          </h2>
          <ul className="mt-4 space-y-3 text-[14px] leading-snug text-white/85">
            {digest.lines.map((l, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#7fe0e7]" />
                <span>{l}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[12px] text-white/45">{digest.source === "claude" ? t("digest_claude") : t("digest_rules")}</p>
        </section>
        )}
      </div>

      <section className="rounded-[20px] border border-line bg-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
          <nav className="flex flex-wrap gap-1" aria-label="status">
            {([
              ["open", t("f_open")],
              ["overdue", t("f_overdue")],
              agency ? (["assigned", t("f_tasks")] as const) : (["new", t("f_new")] as const),
              ["resolved", t("f_resolved")],
              ["all", t("f_all")],
            ] as const).map(([v, l]) => (
              <Link
                key={v}
                href={href({ status: v })}
                aria-current={status === v ? "page" : undefined}
                className={`rounded-full px-3.5 py-1.5 text-[13px] ${status === v ? "bg-ink text-white" : "text-ink-2 hover:bg-paper"}`}
              >
                {l}
              </Link>
            ))}
          </nav>
          <form className="ml-auto flex flex-wrap gap-2" action="/admin/queue">
            <input type="hidden" name="status" value={status} />
            {!agency && (
              <AutoSelect name="category" value={sp.category} all={t("f_any_cat")} options={CATEGORY_IDS.map((c) => [c, CATEGORIES[c].name[lang]] as [string, string])} />
            )}
            <AutoSelect name="district" value={sp.district} all={t("f_any_district")} options={DISTRICTS.map((d) => [d.id, d.name[lang]] as [string, string])} />
            <AutoSelect
              name="sort"
              value={sp.sort}
              options={[["", t("sort_priority")], ["new", t("sort_new")], ["reports", t("sort_reports")]]}
            />
            <noscript>
              <button className="rounded-lg bg-cobalt px-3.5 py-1.5 text-[13px] font-medium text-white">OK</button>
            </noscript>
          </form>
        </div>

        {issues.length === 0 ? (
          <p className="px-5 py-14 text-center text-[15px] text-muted">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-[14px]">
              <thead className="text-[12.5px] text-muted">
                <tr className="border-b border-line">
                  <th className="w-2 p-0" />
                  <th className="py-3 pl-4 font-normal">{t("c_problem")}</th>
                  <th className="py-3 font-normal">{t("c_district")}</th>
                  <th className="py-3 text-right font-normal">{t("c_reports")}</th>
                  <th className="py-3 pl-6 font-normal">{t("c_status")}</th>
                  <th className="py-3 pr-5 text-right font-normal">{t("c_due")}</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((i) => {
                  const tn = tone(i.status, i.due_at);
                  const h = (i.due_at.getTime() - Date.now()) / 3600_000;
                  const closed = i.status === "resolved" || i.status === "rejected";
                  return (
                    <tr key={i.id} className="group border-b border-line/70 last:border-0 hover:bg-paper/70">
                      <td className="p-0">
                        <span
                          className={`block h-14 w-1 ${i.priority === "urgent" && !closed ? "bg-pom" : i.priority === "high" && !closed ? "bg-saffron" : "bg-transparent"}`}
                          title={i.priority}
                        />
                      </td>
                      <td className="max-w-[420px] py-2.5 pl-4">
                        <Link href={`/admin/issues/${i.id}`} className="block font-medium text-ink group-hover:text-cobalt">
                          {lang === "uz" ? i.title_uz : i.title_ru}
                        </Link>
                        <div className="mt-0.5 truncate text-[12.5px] text-muted">
                          {CATEGORIES[i.category as Category].agency[lang]}
                        </div>
                      </td>
                      <td className="py-2.5 text-ink-2">{districtName(i.district, lang)}</td>
                      <td className="py-2.5 text-right">
                        <span className={`inline-flex items-center gap-1 tnum ${i.report_count >= 5 ? "font-semibold text-cobalt-deep" : "text-ink-2"}`}>
                          <Users className="h-3.5 w-3.5 opacity-60" /> {i.report_count + i.supporters}
                        </span>
                      </td>
                      <td className="py-2.5 pl-6">
                        <span className={`rounded-full px-2.5 py-1 text-[12.5px] font-medium ${TONE_CLASS[tn]}`}>
                          {STATUSES[i.status][lang]}
                        </span>
                        {i.escalated_at && !closed && (
                          <span className="ml-1.5 rounded-full bg-pom px-2 py-1 text-[11.5px] font-medium text-white" title={t("escalated_long")}>
                            {t("escalated")}
                          </span>
                        )}
                      </td>
                      <td className={`py-2.5 pr-5 text-right tnum ${tn === "overdue" ? "font-medium text-pom" : "text-ink-2"}`}>
                        {closed ? (
                          <span className="text-muted">{t("closed")}</span>
                        ) : h < 0 ? (
                          <>{fmtDuration(h, lang)} {t("late")}</>
                        ) : (
                          <>{fmtDuration(h, lang)} {t("left")}</>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Kpi({ label, value, tone, sub, href }: { label: string; value: string | number; tone?: "pom" | "cobalt"; sub?: string; href?: string }) {
  const color = tone === "pom" ? "text-pom" : tone === "cobalt" ? "text-cobalt" : "text-ink";
  const body = (
    <>
      <div className="text-[13px] text-muted">{label}</div>
      <div className={`mt-2 font-display text-[26px] font-semibold leading-none tnum ${color}`}>{value}</div>
      {sub && <div className="mt-2 text-[12px] leading-snug text-muted">{sub}</div>}
    </>
  );
  return href ? (
    <Link href={href} className="bg-card p-5 hover:bg-paper">{body}</Link>
  ) : (
    <div className="bg-card p-5">{body}</div>
  );
}
