import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ArrowDownRight, ArrowUpRight, Minus, Send } from "lucide-react";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { fmtDate, fmtDuration } from "@/lib/i18n";
import {
  agencyDiscipline,
  categoryStats,
  dailyVolume,
  districtStats,
  listOutbox,
  type OutboxEntry,
} from "@/lib/queries";
import { CATEGORIES, pickLang, type Category } from "@/lib/domain";
import { VolumeChart } from "@/components/VolumeChart";
import { DistrictTable } from "@/components/DistrictTable";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tahlil — Murojaat" };

function outboxSummary(entry: OutboxEntry): string {
  const p = entry.payload ?? {};
  const parts: string[] = [];
  if (typeof p.title_ru === "string" && p.title_ru) parts.push(p.title_ru);
  else if (typeof p.title === "string" && p.title) parts.push(p.title);
  if (typeof p.place === "string" && p.place) parts.push(p.place);
  if (entry.error) parts.push(`(${entry.error})`);
  return parts.join(" · ") || `#${entry.issue_id}`;
}

export default async function Analytics() {
  if ((await getSession())?.role === "agency") redirect("/admin/queue");
  const lang = await getLang();
  const t = ta(lang);
  const [volume, cats, districts, agencies, outbox] = await Promise.all([
    dailyVolume(30),
    categoryStats(),
    districtStats(),
    agencyDiscipline(),
    listOutbox(20),
  ]);

  const maxReports = Math.max(...cats.map((c) => c.reports), 1);
  const agencyRows = agencies
    .map((a) => ({ ...a, pct: a.closed ? a.ontime / a.closed : 0 }))
    .sort((a, b) => a.pct - b.pct);

  const outboxBadge = (status: string) => {
    if (status === "sent") return { cls: "bg-accent-soft text-accent", label: t("outbox_sent") };
    if (status === "failed") return { cls: "bg-crimson-soft text-crimson", label: t("outbox_failed") };
    return { cls: "bg-amber-soft text-amber", label: t("outbox_logged") };
  };

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-[15.5px] font-semibold text-ink">{t("a_volume")}</h2>
        <div className="mt-4">
          <VolumeChart
            data={volume}
            labels={{ reports: t("a_reports"), resolved: t("a_resolved") }}
          />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-[15.5px] font-semibold text-ink">{t("a_categories")}</h2>
          <ul className="mt-4 space-y-3.5">
            {cats.map((c) => {
              const d = c.last7 - c.prev7;
              const Icon = d > 0 ? ArrowUpRight : d < 0 ? ArrowDownRight : Minus;
              const catInfo = CATEGORIES[c.category as Category];
              return (
                <li key={c.category}>
                  <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                    <span className="font-medium text-ink">
                      {catInfo ? pickLang(catInfo.name, lang) : c.category}
                    </span>
                    <span className="flex items-center gap-3 font-mono text-[12.5px] tnum">
                      <span className="text-muted">
                        {c.reports} {t("a_reports").toLowerCase()}
                      </span>
                      <span
                        className={`inline-flex items-center gap-0.5 font-semibold ${
                          d > 0 ? "text-crimson" : d < 0 ? "text-accent" : "text-muted"
                        }`}
                        title={t("a_vs")}
                      >
                        <Icon className="h-3.5 w-3.5" /> {c.last7}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${(c.reports / maxReports) * 100}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[12px] text-muted">
            ↗ {t("a_week")} {t("a_vs")}
          </p>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-[15.5px] font-semibold text-ink">{t("a_agencies")}</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-[13.5px]">
              <thead className="border-b border-line text-[11.5px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">{t("a_agency_col")}</th>
                  <th className="whitespace-nowrap py-2 pl-4 text-right font-medium">{t("a_ontime")}</th>
                  <th className="whitespace-nowrap py-2 pl-4 text-right font-medium">{t("k_overdue")}</th>
                  <th className="whitespace-nowrap py-2 pl-4 text-right font-medium">{t("k_time")}</th>
                </tr>
              </thead>
              <tbody className="tnum">
                {agencyRows.map((a) => {
                  const pct = Math.round(a.pct * 100);
                  const catInfo = CATEGORIES[a.category as Category];
                  return (
                    <tr key={a.category} className="border-b border-line/70 last:border-0">
                      <td className="py-2.5 pr-3 leading-snug text-ink">
                        {catInfo ? pickLang(catInfo.agency, lang) : a.category}
                      </td>
                      <td
                        className={`whitespace-nowrap py-2.5 pl-4 text-right font-mono text-[13px] font-semibold ${
                          a.closed === 0
                            ? "text-muted"
                            : pct < 60
                              ? "text-crimson"
                              : "text-accent"
                        }`}
                      >
                        {a.closed ? `${pct}%` : "—"}
                      </td>
                      <td
                        className={`whitespace-nowrap py-2.5 pl-4 text-right font-mono text-[13px] ${
                          a.open_late ? "font-semibold text-crimson" : "text-muted"
                        }`}
                      >
                        {a.open_late}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono text-[13px] text-ink-2">
                        {a.avg_hours ? fmtDuration(a.avg_hours, lang) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section>
        <h2 className="mb-3 text-[15.5px] font-semibold text-ink">{t("a_districts")}</h2>
        <DistrictTable rows={districts} lang={lang} />
      </section>

      <section className="rounded-xl border border-line bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="flex items-center gap-2 text-[15.5px] font-semibold text-ink">
            <Send className="h-4 w-4 text-accent" />
            {t("outbox_title")}
          </h2>
          <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[12px] text-muted tnum">
            {outbox.length}
          </span>
        </div>

        {outbox.length === 0 ? (
          <p className="px-5 py-10 text-center text-[14px] text-muted">{t("outbox_empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="border-b border-line bg-surface-2/60 text-[11.5px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="py-2.5 pl-5 font-medium">{t("outbox_issue")}</th>
                  <th className="py-2.5 font-medium">{t("outbox_channel")}</th>
                  <th className="py-2.5 font-medium">{t("outbox_status")}</th>
                  <th className="py-2.5 font-medium">{t("outbox_message")}</th>
                  <th className="py-2.5 pr-5 text-right font-medium">{t("outbox_time")}</th>
                </tr>
              </thead>
              <tbody>
                {outbox.map((entry) => {
                  const badge = outboxBadge(entry.status);
                  return (
                    <tr
                      key={entry.id}
                      className="border-b border-line/70 last:border-0 hover:bg-surface-2/60"
                    >
                      <td className="py-2.5 pl-5 font-mono text-[12.5px]">
                        <Link
                          href={`/admin/issues/${entry.issue_id}`}
                          className="font-semibold text-accent hover:underline"
                        >
                          #{entry.issue_id}
                        </Link>
                      </td>
                      <td className="py-2.5">
                        <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-2">
                          {entry.channel}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="max-w-[380px] truncate py-2.5 pr-4 text-ink-2">
                        {outboxSummary(entry)}
                      </td>
                      <td className="py-2.5 pr-5 text-right font-mono text-[12px] text-muted tnum">
                        {fmtDate(entry.created_at, lang)}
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
