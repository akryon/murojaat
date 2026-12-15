import { redirect } from "next/navigation";
import { getRole } from "@/lib/auth";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { fmtDuration } from "@/lib/i18n";
import { agencyDiscipline, categoryStats, dailyVolume, districtStats } from "@/lib/queries";
import { CATEGORIES, type Category } from "@/lib/domain";
import { VolumeChart } from "@/components/VolumeChart";
import { DistrictTable } from "@/components/DistrictTable";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tahlil — Murojaat" };

export default async function Analytics() {
  if ((await getRole())?.kind !== "hokimiyat") redirect("/admin/queue");
  const lang = await getLang();
  const t = ta(lang);
  const [volume, cats, districts, agencies] = await Promise.all([dailyVolume(30), categoryStats(), districtStats(), agencyDiscipline()]);
  const maxReports = Math.max(...cats.map((c) => c.reports), 1);
  const agencyRows = agencies
    .map((a) => ({ ...a, pct: a.closed ? a.ontime / a.closed : 0 }))
    .sort((a, b) => a.pct - b.pct);

  return (
    <div className="space-y-6">
      <section className="rounded-[20px] border border-line bg-card p-6">
        <h2 className="text-[16px] font-semibold">{t("a_volume")}</h2>
        <div className="mt-4">
          <VolumeChart data={volume} labels={{ reports: t("a_reports"), resolved: t("a_resolved") }} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[20px] border border-line bg-card p-6">
          <h2 className="text-[16px] font-semibold">{t("a_categories")}</h2>
          <ul className="mt-5 space-y-4">
            {cats.map((c) => {
              const d = c.last7 - c.prev7;
              const Icon = d > 0 ? ArrowUpRight : d < 0 ? ArrowDownRight : Minus;
              return (
                <li key={c.category}>
                  <div className="flex items-baseline justify-between gap-3 text-[14px]">
                    <span className="font-medium">{CATEGORIES[c.category as Category].name[lang]}</span>
                    <span className="flex items-center gap-3 tnum">
                      <span className="text-muted">{c.reports} {t("a_reports").toLowerCase()}</span>
                      <span className={`flex items-center gap-0.5 font-medium ${d > 0 ? "text-pom" : d < 0 ? "text-tile" : "text-muted"}`} title={t("a_vs")}>
                        <Icon className="h-3.5 w-3.5" /> {c.last7}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#edf0f4]">
                    <div className="h-full rounded-full bg-cobalt" style={{ width: `${(c.reports / maxReports) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-5 text-[12.5px] text-muted">
            ↗ {t("a_week")} {t("a_vs")}
          </p>
        </section>

        <section className="rounded-[20px] border border-line bg-card p-6">
          <h2 className="text-[16px] font-semibold">{t("a_agencies")}</h2>
          <table className="mt-4 w-full text-left text-[14px]">
            <thead className="text-[12.5px] text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-normal">{t("a_agency_col")}</th>
                <th className="py-2 text-right font-normal">{t("a_ontime")}</th>
                <th className="py-2 text-right font-normal">{t("k_overdue")}</th>
                <th className="py-2 text-right font-normal">{t("k_time")}</th>
              </tr>
            </thead>
            <tbody className="tnum">
              {agencyRows.map((a) => {
                const pct = Math.round(a.pct * 100);
                return (
                  <tr key={a.category} className="border-b border-line/70 last:border-0">
                    <td className="py-2.5 pr-3 leading-snug">{CATEGORIES[a.category as Category].agency[lang]}</td>
                    <td className={`py-2.5 text-right font-medium ${a.closed === 0 ? "text-muted" : pct < 60 ? "text-pom" : "text-tile"}`}>
                      {a.closed ? `${pct}%` : "—"}
                    </td>
                    <td className={`py-2.5 text-right ${a.open_late ? "text-pom" : "text-muted"}`}>{a.open_late}</td>
                    <td className="py-2.5 text-right text-ink-2">{a.avg_hours ? fmtDuration(a.avg_hours, lang) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>

      <section>
        <h2 className="mb-4 text-[16px] font-semibold">{t("a_districts")}</h2>
        <DistrictTable rows={districts} lang={lang} />
      </section>
    </div>
  );
}
