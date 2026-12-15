import Link from "next/link";
import { Activity, AlertTriangle, Navigation, Search, Users, Wrench, X } from "lucide-react";
import { getSession } from "@/lib/auth";
import { isDemoSeedEnabled } from "@/lib/demo";
import { buildDispatchRoute } from "@/lib/intelligence";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { fmtDuration } from "@/lib/i18n";
import { listIssues, totals, type Issue } from "@/lib/queries";
import { dailyDigest } from "@/lib/digest";
import {
  CATEGORIES,
  CATEGORY_IDS,
  DISTRICTS,
  STATUSES,
  districtName,
  formatIssueTitle,
  pickLang,
  type Category,
  type Channel,
} from "@/lib/domain";
import { tone, TONE_CLASS } from "@/lib/status";
import { AutoSelect } from "@/components/admin/AutoSelect";
import { ResetDemoButton } from "@/components/admin/ResetDemoButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Navbat — Murojaat" };

type SP = {
  status?: string;
  category?: string;
  district?: string;
  sort?: string;
  q?: string;
  needs_review?: string;
};

export default async function Queue({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const reviewOnly = sp.needs_review === "1" || sp.needs_review === "true";
  const status = sp.status ?? (reviewOnly ? "all" : "open");
  const q = sp.q?.trim() ?? "";

  const [session, lang] = await Promise.all([getSession(), getLang()]);
  const t = ta(lang);
  const agency = session?.role === "agency" ? session.agency : undefined;

  const [issues, allTot, digest, mine] = await Promise.all([
    listIssues({
      status: status === "all" ? undefined : status,
      category: agency ? undefined : sp.category,
      district: sp.district,
      sort: sp.sort,
      q: q || undefined,
      needs_review: reviewOnly && !agency ? "1" : undefined,
      agency,
    }),
    totals(),
    agency ? Promise.resolve(null) : dailyDigest(lang),
    agency ? listIssues({ agency }) : Promise.resolve(null),
  ]);

  // A service's numbers cover only the problems handed over to it.
  const tot = mine ? agencyTotals(mine) : allTot;

  const mergedPct = tot.reports ? Math.round((tot.merged / tot.reports) * 100) : 0;

  const href = (patch: Partial<SP>) => {
    const qs = new URLSearchParams();
    const next: SP = {
      status,
      category: sp.category,
      district: sp.district,
      sort: sp.sort,
      q: q || undefined,
      needs_review: reviewOnly ? "1" : undefined,
      ...patch,
    };
    for (const [k, v] of Object.entries(next)) {
      if (v) qs.set(k, v);
    }
    const str = qs.toString();
    return str ? `/admin/queue?${str}` : "/admin/queue";
  };

  const channelLabel = (ch: Channel) =>
    ch === "telegram" ? t("ch_telegram") : ch === "voice" ? t("ch_voice") : t("ch_web");

  const tabs: { key: string; label: string; link: string; active: boolean; count?: number }[] = [
    {
      key: "open",
      label: t("f_open"),
      link: href({ status: "open", needs_review: undefined }),
      active: !reviewOnly && status === "open",
    },
    {
      key: "overdue",
      label: t("f_overdue"),
      link: href({ status: "overdue", needs_review: undefined }),
      active: !reviewOnly && status === "overdue",
      count: tot.overdue > 0 ? tot.overdue : undefined,
    },
    ...(agency
      ? []
      : [
          {
            key: "needs_review",
            label: t("f_needs_review"),
            link: href({ status: "all", needs_review: "1" }),
            active: reviewOnly,
            count: tot.needs_review > 0 ? tot.needs_review : undefined,
          },
        ]),
    agency
      ? {
          key: "assigned",
          label: t("f_tasks"),
          link: href({ status: "assigned", needs_review: undefined }),
          active: !reviewOnly && status === "assigned",
        }
      : {
          key: "new",
          label: t("f_new"),
          link: href({ status: "new", needs_review: undefined }),
          active: !reviewOnly && status === "new",
        },
    {
      key: "resolved",
      label: t("f_resolved"),
      link: href({ status: "resolved", needs_review: undefined }),
      active: !reviewOnly && status === "resolved",
    },
    {
      key: "all",
      label: t("f_all"),
      link: href({ status: "all", needs_review: undefined }),
      active: !reviewOnly && status === "all",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Kpi label={t("k_open")} value={tot.open} />
          <Kpi
            label={t("k_overdue")}
            value={tot.overdue}
            tone="crimson"
            href={href({ status: "overdue", needs_review: undefined })}
          />
          <Kpi label={t("k_urgent")} value={tot.urgent} tone="crimson" />
          <Kpi label={t("k_time")} value={tot.avg_hours ? fmtDuration(tot.avg_hours, lang) : "—"} />
          <Kpi label={t("k_rating")} value={tot.avg_rating ? `${tot.avg_rating.toFixed(1)} / 5` : "—"} />
          <Kpi
            label={t("k_merged")}
            value={tot.merged}
            tone="accent"
            sub={t("k_merged_sub", { p: mergedPct })}
          />
        </section>

        {!digest ? (
          <section className="flex flex-col rounded-xl border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
              <Wrench className="h-4 w-4 text-amber" />
              {t("my_agency")}
            </h2>
            <p className="mt-2.5 text-[18px] font-semibold leading-snug text-ink">
              {agency ? pickLang(CATEGORIES[agency].agency, lang) : ""}
            </p>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-2">{t("my_agency_d")}</p>
          </section>
        ) : (
        <section className="flex flex-col rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
              <Activity className="h-4 w-4 text-accent" />
              {t("digest")}
            </h2>
            <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-muted">
              {digest.model}
            </span>
          </div>
          <ul className="mt-3.5 space-y-2.5 text-[13.5px] leading-snug text-ink-2">
            {digest.lines.map((line, idx) => (
              <li key={idx} className="flex gap-2.5">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <p className="mt-auto pt-3.5 font-mono text-[11.5px] text-muted">
            {t("digest_source")}: {digest.model}
          </p>
        </section>
        )}
      </div>

      <section className="rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <nav className="flex flex-wrap items-center gap-1.5" aria-label="status">
            {tabs.map((tab) => (
              <Link
                key={tab.key}
                href={tab.link}
                aria-current={tab.active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  tab.active
                    ? "bg-ink text-surface"
                    : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count != null && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tnum ${
                      tab.active
                        ? "bg-surface/20 text-surface"
                        : tab.key === "overdue"
                          ? "bg-crimson-soft text-crimson"
                          : "bg-amber-soft text-amber"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {(() => {
              const route = buildDispatchRoute(issues, {
                category: agency ?? sp.category,
                district: sp.district,
              });
              if (!route.googleMapsUrl || route.stops.length === 0) return null;
              return (
                <a
                  href={route.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent-soft px-3 py-1.5 text-[12.5px] font-medium text-accent transition-colors hover:bg-accent hover:text-white"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  <span>
                    {t("dispatch_route")} ({route.stops.length})
                    {route.savedPct > 0 ? ` · -${route.savedPct}% ${t("dispatch_saved")}` : ""}
                  </span>
                </a>
              );
            })()}
            {session?.role === "admin" && isDemoSeedEnabled() && (
              <ResetDemoButton
                L={{
                  button: t("reset_demo"),
                  confirm: t("reset_demo_confirm"),
                  yes: t("reset_demo_yes"),
                  cancel: t("reset_demo_cancel"),
                  busy: t("reset_demo_busy"),
                  done: t("reset_demo_done"),
                  err: t("reset_demo_err"),
                }}
              />
            )}
          </div>
        </div>

        <form
          action="/admin/queue"
          className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-3 sm:px-5"
        >
          <input type="hidden" name="status" value={status} />
          {reviewOnly && <input type="hidden" name="needs_review" value="1" />}

          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder={t("search_ph")}
              aria-label={t("search_ph")}
              className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-8 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {q && (
              <Link
                href={href({ q: undefined })}
                aria-label={t("search_clear")}
                title={t("search_clear")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <button
            type="submit"
            className="h-9 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            {t("search_btn")}
          </button>

          {!agency && (
            <AutoSelect
              name="category"
              value={sp.category}
              all={t("f_any_cat")}
              options={CATEGORY_IDS.map((c) => [c, pickLang(CATEGORIES[c].name, lang)] as [string, string])}
            />
          )}
          <AutoSelect
            name="district"
            value={sp.district}
            all={t("f_any_district")}
            options={DISTRICTS.map((d) => [d.id, pickLang(d.name, lang)] as [string, string])}
          />
          <AutoSelect
            name="sort"
            value={sp.sort}
            options={[
              ["", t("sort_priority")],
              ["new", t("sort_new")],
              ["reports", t("sort_reports")],
            ]}
          />
        </form>

        {issues.length === 0 ? (
          <p className="px-5 py-14 text-center text-[14.5px] text-muted">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-[13.5px]">
              <thead className="border-b border-line bg-surface-2/60 text-[11.5px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="w-2 p-0" />
                  <th className="py-2.5 pl-4 font-medium">{t("c_problem")}</th>
                  <th className="py-2.5 font-medium">{t("c_district")}</th>
                  <th className="py-2.5 text-right font-medium">{t("c_reports")}</th>
                  <th className="py-2.5 pl-6 font-medium">{t("c_status")}</th>
                  <th className="py-2.5 pr-5 text-right font-medium">{t("c_due")}</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((i) => {
                  const tn = tone(i.status, i.due_at);
                  const h = (i.due_at.getTime() - Date.now()) / 3_600_000;
                  const closed = i.status === "resolved" || i.status === "rejected";
                  return (
                    <tr
                      key={i.id}
                      className="group border-b border-line/70 last:border-0 hover:bg-surface-2/60"
                    >
                      <td className="p-0">
                        <span
                          className={`block h-14 w-1 ${
                            i.priority === "urgent" && !closed
                              ? "bg-crimson"
                              : i.priority === "high" && !closed
                                ? "bg-amber"
                                : "bg-transparent"
                          }`}
                          title={i.priority}
                        />
                      </td>
                      <td className="max-w-[440px] py-2.5 pl-4 pr-3">
                        <Link
                          href={`/admin/issues/${i.id}`}
                          className="block font-medium text-ink transition-colors group-hover:text-accent"
                        >
                          {formatIssueTitle(i, lang)}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
                          <span className="truncate">
                            {CATEGORIES[i.category as Category]
                              ? pickLang(CATEGORIES[i.category as Category].agency, lang)
                              : i.category}
                          </span>
                          <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-2">
                            {channelLabel(i.channel)}
                          </span>
                          {i.needs_review && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-soft px-1.5 py-0.5 text-[11px] font-semibold text-amber">
                              <AlertTriangle className="h-3 w-3" />
                              {t("needs_review_badge")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 text-ink-2">{districtName(i.district, lang)}</td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-[13px] tnum ${
                            i.report_count + i.supporters >= 5
                              ? "font-semibold text-accent"
                              : "text-ink-2"
                          }`}
                        >
                          <Users className="h-3.5 w-3.5 opacity-60" />
                          {i.report_count + i.supporters}
                        </span>
                      </td>
                      <td className="py-2.5 pl-6">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[12px] font-medium ${TONE_CLASS[tn]}`}
                          >
                            {pickLang(STATUSES[i.status], lang)}
                          </span>
                          {i.escalated_at && !closed && (
                            <span
                              className="rounded-md bg-crimson px-2 py-0.5 text-[11px] font-semibold text-white"
                              title={t("escalated_long")}
                            >
                              {t("escalated")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td
                        className={`py-2.5 pr-5 text-right font-mono text-[12.5px] tnum ${
                          tn === "overdue" ? "font-semibold text-crimson" : "text-ink-2"
                        }`}
                      >
                        {closed ? (
                          <span className="text-muted">{t("closed")}</span>
                        ) : h < 0 ? (
                          <>
                            {fmtDuration(h, lang)} {t("late")}
                          </>
                        ) : (
                          <>
                            {fmtDuration(h, lang)} {t("left")}
                          </>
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

function Kpi({
  label,
  value,
  tone,
  sub,
  href,
}: {
  label: string;
  value: string | number;
  tone?: "crimson" | "accent";
  sub?: string;
  href?: string;
}) {
  const color =
    tone === "crimson" ? "text-crimson" : tone === "accent" ? "text-accent" : "text-ink";
  const body = (
    <>
      <div className="text-[12.5px] font-medium text-muted">{label}</div>
      <div className={`mt-2 font-mono text-[24px] font-semibold leading-none tnum ${color}`}>
        {value}
      </div>
      {sub && <div className="mt-2 text-[11.5px] leading-snug text-muted">{sub}</div>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-accent"
      >
        {body}
      </Link>
    );
  }
  return <div className="rounded-xl border border-line bg-surface p-4">{body}</div>;
}

// KPIs for one service, computed from its own queue.
function agencyTotals(list: Issue[]) {
  const now = Date.now();
  const open = list.filter((i) => i.status === "assigned" || i.status === "in_progress");
  const done = list.filter((i) => i.status === "resolved" && i.resolved_at);
  const hours = done.map((i) => (new Date(i.resolved_at!).getTime() - new Date(i.created_at).getTime()) / 3_600_000);
  const reports = list.reduce((n, i) => n + i.report_count, 0);
  return {
    open: open.length,
    overdue: open.filter((i) => new Date(i.due_at).getTime() < now).length,
    urgent: open.filter((i) => i.priority === "urgent").length,
    needs_review: 0,
    avg_hours: hours.length ? hours.reduce((a, b) => a + b, 0) / hours.length : null,
    avg_rating: null as number | null,
    merged: Math.max(0, reports - list.length),
    reports,
  };
}
